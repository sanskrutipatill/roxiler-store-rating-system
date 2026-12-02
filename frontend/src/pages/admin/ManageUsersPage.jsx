import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search, Trash2, UserPlus, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { DataTable } from '../../components/DataTable';
import { ErrorBanner } from '../../components/ErrorBanner';
import { RoleBadge } from '../../components/RoleBadge';
import { StarDisplay } from '../../components/StarRating';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/apiClient';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';

export function ManageUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [detailUser, setDetailUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.listUsers({
        search: debouncedSearch || undefined,
        role: roleFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setUsers(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch users').message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleFilter, sortBy, sortOrder, page, limit]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleViewDetails = async (userId) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailUser(null);
    try {
      const details = await adminService.getUserDetails(userId);
      setDetailUser(details);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load user details').message);
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteUser(deleteTarget.id);
      toast.success(`User "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete user').message);
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('');
    setPage(1);
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          {row.role === ROLES.STORE_OWNER && (
            <p className="text-xs text-slate-500">
              Owned stores: {row.ownedStoresCount}
              {row.ownedStoresCount > 0 && row.storeAverageRating !== null
                ? ` · Avg ${Number(row.storeAverageRating).toFixed(2)}`
                : ''}
            </p>
          )}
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
          {row.address || '—'}
        </span>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => <RoleBadge role={row.role} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (row) => {
        const isSelf = Number(row.id) === Number(currentUser?.id);
        return (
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
              disabled={isSelf}
              title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
              onClick={() => setDeleteTarget(row)}
              aria-label={`Delete ${row.name}`}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        );
      },
    },
  ];

  const hasActiveFilters = Boolean(search || roleFilter);

  return (
    <DashboardLayout
      title="Manage Users"
      description="Search by name, email, or address, filter by role, and inspect user accounts"
      actions={
        <Link
          to="/admin/users/new"
          className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800"
        >
          <UserPlus className="h-4 w-4" />
          Add User
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, or address..."
              aria-label="Search users"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by role"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="">All Roles</option>
              <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
              <option value={ROLES.NORMAL_USER}>Normal User</option>
              <option value={ROLES.STORE_OWNER}>Store Owner</option>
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

        <ErrorBanner message={error} onRetry={fetchUsers} />

        <DataTable
          columns={columns}
          rows={users}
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
          emptyTitle="No users found"
          emptyDescription="Try clearing your search query or role filter."
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </button>
            ) : null
          }
        />
      </div>

      {/* User Details Modal */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={detailUser?.name || 'User Details'}
        subtitle={detailUser ? `User ID #${detailUser.id}` : ''}
        maxWidthClass="max-w-xl"
      >
        {detailLoading ? (
          <LoadingSpinner label="Loading user details..." />
        ) : detailUser ? (
          <div className="space-y-5">
            <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Email
                </p>
                <p className="mt-1 text-sm text-slate-900">{detailUser.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Role
                </p>
                <div className="mt-1">
                  <RoleBadge role={detailUser.role} />
                </div>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Address
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {detailUser.address || 'Not provided'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Created At
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {formatDateTime(detailUser.createdAt)}
                </p>
              </div>
            </div>

            {detailUser.role === ROLES.STORE_OWNER && (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Owned Stores & Ratings ({detailUser.ownedStores?.length || 0})
                </h3>
                {!detailUser.ownedStores ||
                detailUser.ownedStores.length === 0 ? (
                  <p className="mt-2 rounded-md border border-dashed border-slate-200 py-5 text-center text-sm text-slate-500">
                    No stores are currently assigned to this store owner.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-200">
                    {detailUser.ownedStores.map((store) => (
                      <li
                        key={store.id}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {store.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {store.address}
                          </p>
                        </div>
                        <StarDisplay
                          value={store.averageRating}
                          totalCount={store.totalRatings}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete User"
        description={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.email})? If this user is a store owner with active stores, you must delete their stores first.`}
        confirmLabel="Delete User"
        loading={deleting}
      />
    </DashboardLayout>
  );
}
