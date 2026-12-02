export function FormField({
  id,
  label,
  required = false,
  error = '',
  hint = '',
  charCount = null,
  maxChars = null,
  children,
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
          {required && <span className="ml-0.5 text-red-600">*</span>}
        </label>
        {charCount !== null && maxChars !== null && (
          <span
            className={`text-xs tabular-nums ${
              charCount > maxChars ? 'font-medium text-red-600' : 'text-slate-400'
            }`}
          >
            {charCount}/{maxChars}
          </span>
        )}
      </div>

      {children}

      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
