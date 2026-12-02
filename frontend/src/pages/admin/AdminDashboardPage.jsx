import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PlusCircle,
  Star,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { StatCard } from '../../components/StatCard';
import { ErrorBanner } from '../../components/ErrorBanner';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { StarDisplay } from '../../components/StarRating';
import { RoleBadge } from '../../components/RoleBadge';
import { adminService } from '../../services/adminService';
import { extractApiError } from '../../services/apiClient';
import { formatDate } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentStores, setRecentStores] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, storesData, usersData] = await Promise.all([
        adminService.getStats(),
        adminService.listStores({
          page: 1,
          limit: 5,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
        adminService.listUsers({
          page: 1,
          limit: 5,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
      ]);
      setStats(statsData);
      setRecentStores(storesData.items);
      setRecentUsers(usersData.items);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard overview').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <DashboardLayout
      title="Administrator Dashboard"
      description="Platform metrics, directory health, and user administration"
      actions={
        <>
          <Link
            to="/admin/users/new"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UserPlus className="h-4 w-4" />
            Add User
          </Link>
          <Link
            to="/admin/stores/new"
            className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-navy-800"
          >
            <PlusCircle className="h-4 w-4" />
            Add Store
          </Link>
        </>
      }
    >
      {error && (
        <div className="mb-6">
          <ErrorBanner message={error} onRetry={loadDashboard} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading platform metrics..." />
      ) : (
        <div className="space-y-6">
          {/* Primary Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              label="Total Registered Users"
              value={stats?.totalUsers ?? 0}
              icon={Users}
              hint="Across all roles"
            />
            <StatCard
              label="Total Registered Stores"
              value={stats?.totalStores ?? 0}
              icon={Store}
              hint="Active directory listings"
            />
            <StatCard
              label="Total Submitted Ratings"
              value={stats?.totalRatings ?? 0}
              icon={Star}
              hint="Verified user reviews"
            />
          </div>

          {/* Recent Activity Tables */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Stores */}
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recently Added Stores
                  </h2>
                  <p className="text-xs text-slate-500">
                    Latest registered storefronts
                  </p>
                </div>
                <Link
                  to="/admin/stores"
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-900 hover:underline"
                >
                  Manage all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentStores.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  No stores registered yet.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {recentStores.map((store) => (
                    <li
                      key={store.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {store.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {store.address}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <StarDisplay
                          value={store.averageRating}
                          totalCount={store.totalRatings}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Recent Users */}
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recently Registered Users
                  </h2>
                  <p className="text-xs text-slate-500">
                    Latest platform accounts
                  </p>
                </div>
                <Link
                  to="/admin/users"
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-900 hover:underline"
                >
                  Manage all
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentUsers.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  No users found.
                </div>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {recentUsers.map((account) => (
                    <li
                      key={account.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {account.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {account.email} · {formatDate(account.createdAt)}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <RoleBadge role={account.role} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
