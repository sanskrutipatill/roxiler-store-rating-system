import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';

export function DataTable({
  columns,
  rows,
  rowKey = 'id',
  sortBy,
  sortOrder,
  onSortChange,
  loading = false,
  pagination = null,
  onPageChange = null,
  onLimitChange = null,
  emptyTitle = 'No data available',
  emptyDescription = 'No records match your current search or filters.',
  emptyAction = null,
}) {
  const handleSort = (col) => {
    if (!col.sortable || !onSortChange) return;
    const key = col.sortKey || col.key;
    if (sortBy === key) {
      onSortChange(key, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(key, 'asc');
    }
  };

  if (!loading && rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/80">
            <tr>
              {columns.map((col) => {
                const key = col.sortKey || col.key;
                const isActive = sortBy === key;
                const SortIcon = !col.sortable
                  ? null
                  : isActive
                    ? sortOrder === 'asc'
                      ? ArrowUp
                      : ArrowDown
                    : ArrowUpDown;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={
                      col.sortable && isActive
                        ? sortOrder === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                    className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 ${
                      col.headerClassName || ''
                    }`}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col)}
                        className="group inline-flex items-center gap-1.5 text-left font-semibold text-slate-600 hover:text-navy-900 focus:outline-none"
                      >
                        <span>{col.label}</span>
                        <SortIcon
                          className={`h-3.5 w-3.5 ${
                            isActive
                              ? 'text-navy-900'
                              : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {loading
              ? Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`}>
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3.5">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={row[rowKey]}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 text-slate-700 ${
                          col.cellClassName || ''
                        }`}
                      >
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && (
        <Pagination
          pagination={pagination}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
    </div>
  );
}
