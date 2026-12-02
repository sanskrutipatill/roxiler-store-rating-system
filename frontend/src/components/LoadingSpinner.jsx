import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-navy-900" />
        <p className="mt-3 text-sm font-medium text-slate-600">{label}</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="h-5 w-5 animate-spin text-navy-900" />
      <span className="ml-2.5 text-sm font-medium text-slate-600">{label}</span>
    </div>
  );
}
