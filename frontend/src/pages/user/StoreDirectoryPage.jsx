import { useCallback, useEffect, useState } from 'react';
import { MapPin, Search, Star, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { DataTable } from '../../components/DataTable';
import { ErrorBanner } from '../../components/ErrorBanner';
import { StarDisplay, StarInput } from '../../components/StarRating';
import { Modal } from '../../components/Modal';
import { storeService } from '../../services/storeService';
import { extractApiError } from '../../services/apiClient';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { validateRating } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';

export function StoreDirectoryPage() {
  const toast = useToast();

  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [nameQuery, setNameQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const debouncedName = useDebounce(nameQuery, 300);
  const debouncedAddress = useDebounce(addressQuery, 300);

  const [minRating, setMinRating] = useState('');
  const [ratedFilter, setRatedFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [ratingModalStore, setRatingModalStore] = useState(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingError, setRatingError] = useState('');
  const [savingRating, setSavingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await storeService.listStores({
        name: debouncedName || undefined,
        address: debouncedAddress || undefined,
        minRating: minRating || undefined,
        ratedFilter: ratedFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setStores(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load store directory').message);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedName,
    debouncedAddress,
    minRating,
    ratedFilter,
    sortBy,
    sortOrder,
    page,
    limit,
  ]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const openRatingModal = (store) => {
    setRatingModalStore(store);
    setSelectedRating(store.userRating || 0);
    setRatingError('');
  };

  const closeRatingModal = () => {
    if (savingRating) return;
    setRatingModalStore(null);
    setSelectedRating(0);
    setRatingError('');
  };

  const handleSaveRating = async (e) => {
    e.preventDefault();
    if (!ratingModalStore) return;

    const validationMsg = validateRating(selectedRating);
    if (validationMsg) {
      setRatingError(validationMsg);
      return;
    }

    setRatingError('');
    setSavingRating(true);

    try {
      const isModify = ratingModalStore.userRating !== null;
      const updatedStore = isModify
        ? await storeService.updateRating(ratingModalStore.id, selectedRating)
        : await storeService.submitRating(ratingModalStore.id, selectedRating);

      setStores((prev) =>
        prev.map((item) => (item.id === updatedStore.id ? updatedStore : item))
      );
      toast.success(
        isModify
          ? `Updated your rating for ${updatedStore.name}`
          : `Submitted rating for ${updatedStore.name}`
      );
      setRatingModalStore(null);
    } catch (err) {
      setRatingError(extractApiError(err, 'Failed to save rating').message);
    } finally {
      setSavingRating(false);
    }
  };

  const resetFilters = () => {
    setNameQuery('');
    setAddressQuery('');
    setMinRating('');
    setRatedFilter('');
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
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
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
      label: 'Overall Rating',
      sortable: true,
      render: (row) => (
        <StarDisplay
          value={row.averageRating}
          totalCount={row.totalRatings}
        />
      ),
    },
    {
      key: 'userRating',
      label: 'Your Rating',
      sortable: true,
      render: (row) =>
        row.userRating !== null ? (
          <div>
            <StarDisplay value={row.userRating} showNumeric />
            <p className="mt-0.5 text-[11px] text-slate-400">
              Rated {formatDate(row.userRatedAt)}
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Not rated yet</span>
        ),
    },
    {
      key: 'actions',
      label: 'Action',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (row) => {
        const hasRated = row.userRating !== null;
        return (
          <button
            type="button"
            onClick={() => openRatingModal(row)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              hasRated
                ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'bg-navy-900 text-white hover:bg-navy-800'
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            {hasRated ? 'Modify Rating' : 'Submit Rating'}
          </button>
        );
      },
    },
  ];

  const hasActiveFilters = Boolean(
    nameQuery || addressQuery || minRating || ratedFilter
  );

  return (
    <DashboardLayout
      title="Store Directory"
      description="Browse registered stores, check overall ratings, and submit or update your review"
    >
      <div className="space-y-4">
        {/* Search & Filter Controls */}
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={nameQuery}
              onChange={(e) => {
                setNameQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by store name..."
              aria-label="Search by store name"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </div>

          <div className="relative md:col-span-4">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={addressQuery}
              onChange={(e) => {
                setAddressQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by address..."
              aria-label="Search by address"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end">
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by minimum overall rating"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="">All Ratings</option>
              <option value="4">4.0+ Stars</option>
              <option value="3">3.0+ Stars</option>
              <option value="2">2.0+ Stars</option>
              <option value="1">1.0+ Stars</option>
            </select>

            <select
              value={ratedFilter}
              onChange={(e) => {
                setRatedFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by your rating status"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="">All Stores</option>
              <option value="rated">Rated by Me</option>
              <option value="unrated">Not Yet Rated</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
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
          emptyTitle="No stores match your criteria"
          emptyDescription="Try broadening your store name or address search."
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Search & Filters
              </button>
            ) : null
          }
        />
      </div>

      {/* Submit / Modify Rating Modal */}
      <Modal
        isOpen={Boolean(ratingModalStore)}
        onClose={closeRatingModal}
        title={
          ratingModalStore?.userRating !== null
            ? 'Modify Your Rating'
            : 'Submit Store Rating'
        }
        subtitle={ratingModalStore?.name || ''}
        maxWidthClass="max-w-md"
      >
        {ratingModalStore && (
          <form onSubmit={handleSaveRating} className="space-y-5">
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                {ratingModalStore.address}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span>Current Overall Rating:</span>
                <StarDisplay
                  value={ratingModalStore.averageRating}
                  totalCount={ratingModalStore.totalRatings}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Your Rating (1 to 5 Stars)
              </label>
              <StarInput
                value={selectedRating}
                onChange={(val) => {
                  setSelectedRating(val);
                  if (ratingError) setRatingError('');
                }}
                disabled={savingRating}
              />
              {ratingError && (
                <p className="mt-2 text-xs font-medium text-red-600" role="alert">
                  {ratingError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                disabled={savingRating}
                onClick={closeRatingModal}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRating}
                className="rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingRating
                  ? 'Saving...'
                  : ratingModalStore.userRating !== null
                    ? 'Update Rating'
                    : 'Submit Rating'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
}
