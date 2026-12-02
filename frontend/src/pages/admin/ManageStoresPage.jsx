import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, PlusCircle, Search, Trash2, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { DataTable } from '../../components/DataTable';
import { ErrorBanner } from '../../components/ErrorBanner';
import { StarDisplay } from '../../components/StarRating';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/apiClient';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { formatDateTime, formatRating } from '../../utils/formatters';

export function ManageStoresPage() {
  const toast = useToast();

  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [minRating, setMinRating] = useState('');
  const [ratingStatus, setRatingStatus] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [detailStore, setDetailStore] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.listStores({
        search: debouncedSearch || undefined,
        minRating: minRating || undefined,
        ratingStatus: ratingStatus || undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setStores(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch stores').message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, minRating, ratingStatus, sortBy, sortOrder, page, limit]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleViewDetails = async (storeId) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailStore(null);
    try {
      const details = await adminService.getStoreDetails(storeId);
      setDetailStore(details);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load store details').message);
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteStore(deleteTarget.id);
      toast.success(`Store "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchStores();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete store').message);
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setMinRating('');
    setRatingStatus('');
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">Owner: {row.ownerName}</p>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      cellClassName: 'whitespace-nowrap text-slate-600',
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      render: (row) => (
        <span className="line-clamp-2 max-w-xs text-slate-600">
          {row.address}
        </span>
      ),
    },
    {
      key: 'averageRating',
      label: 'Average Rating',
      sortable: true,
      render: (row) => (
        <StarDisplay
          value={row.averageRating}
          totalCount={row.totalRatings}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleViewDetails(row.id)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.name}`}
            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  const hasActiveFilters = Boolean(search || minRating || ratingStatus);

  return (
    <DashboardLayout
      title="Manage Stores"
      description="Search, filter, sort, and inspect all registered stores"
      actions={
        <Link
          to="/admin/stores/new"
          className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800"
        >
          <PlusCircle className="h-4 w-4" />
          Add Store
        </Link>
      }
    >
      <div className="space-y-4">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by store name, email, address, or owner..."
              aria-label="Search stores"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by minimum rating"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="">All Ratings</option>
              <option value="4">4.0+ Stars</option>
              <option value="3">3.0+ Stars</option>
              <option value="2">2.0+ Stars</option>
              <option value="1">1.0+ Stars</option>
            </select>

            <select
              value={ratingStatus}
              onChange={(e) => {
                setRatingStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by rating status"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="">All Statuses</option>
              <option value="rated">Has Ratings</option>
              <option value="unrated">No Ratings Yet</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        <ErrorBanner message={error} onRetry={fetchStores} />

        <DataTable
          columns={columns}
          rows={stores}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortChange={(col, dir) => {
            setSortBy(col);
            setSortOrder(dir);
            setPage(1);
          }}
          loading={loading}
          pagination={pagination}
          onPageChange={setPage}
          onLimitChange={(newLimit) => {
            setLimit(newLimit);
            setPage(1);
          }}
          emptyTitle="No stores found"
          emptyDescription="Add a store or adjust your search and filter parameters."
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/admin/stores/new"
                className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                <PlusCircle className="h-4 w-4" />
                Add First Store
              </Link>
            )
          }
        />
      </div>

      {/* Store Details Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={detailStore?.name || 'Store Details'}
        subtitle={detailStore ? `Store ID #${detailStore.id}` : ''}
        maxWidthClass="max-w-2xl"
      >
        {detailLoading ? (
          <LoadingSpinner label="Loading store details..." />
        ) : detailStore ? (
          <div className="space-y-5">
            <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Store Email
                </p>
                <p className="mt-1 text-sm text-slate-900">{detailStore.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Overall Average Rating
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <StarDisplay
                    value={detailStore.averageRating}
                    totalCount={detailStore.totalRatings}
                    size="md"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Address
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {detailStore.address}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Store Owner
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {detailStore.ownerName}
                </p>
                <p className="text-xs text-slate-500">{detailStore.ownerEmail}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Registered On
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {formatDateTime(detailStore.createdAt)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Submitted Ratings ({detailStore.ratings?.length || 0})
              </h3>
              {!detailStore.ratings || detailStore.ratings.length === 0 ? (
                <p className="mt-2 rounded-md border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500">
                  No ratings have been submitted for this store yet.
                </p>
              ) : (
                <div className="mt-2 max-h-60 overflow-y-auto rounded-md border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 font-semibold text-slate-600">
                          User
                        </th>
                        <th className="px-3 py-2 font-semibold text-slate-600">
                          Rating
                        </th>
                        <th className="px-3 py-2 font-semibold text-slate-600">
                          Updated
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {detailStore.ratings.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2">
                            <p className="font-medium text-slate-900">
                              {r.userName}
                            </p>
                            <p className="text-slate-500">{r.userEmail}</p>
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900 tabular-nums">
                            {formatRating(r.rating)} / 5
                          </td>
                          <td className="px-3 py-2 text-slate-500">
                            {formatDateTime(r.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Store"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All ratings associated with this store will also be permanently removed.`}
        confirmLabel="Delete Store"
        loading={deleting}
      />
    </DashboardLayout>
  );
}
