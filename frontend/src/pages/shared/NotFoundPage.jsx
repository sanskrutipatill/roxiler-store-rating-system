import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function NotFoundPage() {
  const { isAuthenticated, getHomePath } = useAuth();
  const homePath = isAuthenticated ? getHomePath() : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-navy-900 shadow-sm">
        <Compass className="h-6 w-6" />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
        404 Error
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        The page you requested does not exist or has been moved.
      </p>
      <Link
        to={homePath}
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to Dashboard
      </Link>
    </div>
  );
}
