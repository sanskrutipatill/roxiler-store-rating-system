import { Building2 } from 'lucide-react';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-navy-200 bg-navy-900 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="mt-3 text-xs font-semibold uppercase tracking-widest text-navy-900">
            StorePulse
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
