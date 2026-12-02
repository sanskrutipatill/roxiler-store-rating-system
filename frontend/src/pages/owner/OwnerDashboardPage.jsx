import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Search, Star, Store, X } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/StatCard';
import { DataTable } from '../../components/DataTable';
import { ErrorBanner } from '../../components/ErrorBanner';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StarDisplay } from '../../components/StarRating';
import { ownerService } from '../../services/ownerService';
import { extractApiError } from '../../services/apiClient';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateTime, formatRating } from '../../utils/formatters';

export function OwnerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [ratingFilter, setRatingFilter] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await ownerService.getDashboard({
        storeId: selectedStoreId || undefined,
        search: debouncedSearch || undefined,
        rating: ratingFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setDashboard(data);
      if (data.selectedStore && !selectedStoreId) {
        setSelectedStoreId(String(data.selectedStore.id));
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load store dashboard').message);
    } finally {
      setLoading(false);
    }
  }, [
    selectedStoreId,
    debouncedSearch,
    ratingFilter,
    sortBy,
    sortOrder,
    page,
    limit,
  ]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const resetFilters = () => {
    setSearch('');
    setRatingFilter('');
    setPage(1);
  };

  const columns = [
    {
      key: 'userName',
      label: 'Customer Name',
      sortable: true,
      render: (row) => (
        <span className="font-medium text-slate-900">{row.userName}</span>
      ),
    },
    {
      key: 'userEmail',
      label: 'Email',
      sortable: true,
      cellClassName: 'whitespace-nowrap text-slate-600',
    },
    {
      key: 'userAddress',
      label: 'Address',
      render: (row) => (
        <span className="line-clamp-2 max-w-xs text-slate-600">
          {row.userAddress || '—'}
        </span>
      ),
    },
    {
      key: 'rating',
      label: 'Rating Submitted',
      sortable: true,
      render: (row) => <StarDisplay value={row.rating} showNumeric />,
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      cellClassName: 'whitespace-nowrap text-xs text-slate-500',
      render: (row) => formatDateTime(row.updatedAt),
    },
  ];

  const selectedStore = dashboard?.selectedStore;
  const stores = dashboard?.stores || [];
  const distribution = dashboard?.ratingDistribution || [];
  const hasActiveFilters = Boolean(search || ratingFilter);

  return (
    <DashboardLayout
      title="Store Owner Dashboard"
      description={
        selectedStore
          ? `Performance and customer ratings for ${selectedStore.name}`
          : 'Monitor customer ratings and feedback for your store'
      }
      actions={
        stores.length > 1 ? (
          <select
            value={selectedStoreId}
            onChange={(e) => {
              setSelectedStoreId(e.target.value);
              setPage(1);
            }}
            aria-label="Select store"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : null
      }
    >
      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={fetchDashboard} />
        </div>
      )}

      {loading && !dashboard ? (
        <LoadingSpinner label="Loading store analytics..." />
      ) : !selectedStore ? (
        <EmptyState
          icon={Store}
          title="No store assigned yet"
          description="Your Store Owner account does not have a registered store linked yet. Contact a System Administrator to assign your store."
        />
      ) : (
        <div className="space-y-6">
          {/* Summary Row */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <StatCard
                label="Store Average Rating"
                value={
                  selectedStore.totalRatings > 0
                    ? `${formatRating(selectedStore.averageRating)} / 5`
                    : '0.00 / 5'
                }
                icon={Star}
                hint={selectedStore.address}
              />
              <StatCard
                label="Total Ratings Received"
                value={selectedStore.totalRatings}
                icon={MessageSquare}
                hint={`Contact: ${selectedStore.email}`}
              />
            </div>

            {/* Rating Distribution */}
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
              <h2 className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Rating Breakdown
              </h2>
              <div className="mt-3 space-y-2">
                {distribution.map((bucket) => {
                  const pct =
                    selectedStore.totalRatings > 0
                      ? Math.round(
                          (bucket.count / selectedStore.totalRatings) * 100
                        )
                      : 0;
                  return (
                    <div
                      key={bucket.rating}
                      className="flex items-center gap-3 text-xs"
                    >
                      <span className="w-12 shrink-0 font-medium text-slate-700 tabular-nums">
                        {bucket.rating} {bucket.rating === 1 ? 'Star' : 'Stars'}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-navy-800"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 shrink-0 text-right font-medium text-slate-600 tabular-nums">
                        {bucket.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Customer Ratings Table */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search reviewers by name, email, or address..."
                  aria-label="Search reviewers"
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                />
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  value={ratingFilter}
                  onChange={(e) => {
                    setRatingFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by submitted rating"
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                >
                  <option value="">All Ratings</option>
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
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

            <DataTable
              columns={columns}
              rows={dashboard?.ratings || []}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={(col, dir) => {
                setSortBy(col);
                setSortOrder(dir);
                setPage(1);
              }}
              loading={loading}
              pagination={dashboard?.pagination}
              onPageChange={setPage}
              onLimitChange={(newLimit) => {
                setLimit(newLimit);
                setPage(1);
              }}
              emptyTitle="No customer ratings yet"
              emptyDescription="When customers submit ratings for your store, their details will appear here."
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
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
