import { ROLE_LABELS, ROLES } from '../utils/constants';

export function RoleBadge({ role }) {
  const styles =
    role === ROLES.SYSTEM_ADMIN
      ? 'border-navy-200 bg-navy-50 text-navy-900'
      : role === ROLES.STORE_OWNER
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles}`}
    >
      {ROLE_LABELS[role] || role}
    </span>
  );
}
