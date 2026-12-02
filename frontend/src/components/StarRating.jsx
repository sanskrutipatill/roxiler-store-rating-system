import { useState } from 'react';
import { Star } from 'lucide-react';
import { formatRating } from '../utils/formatters';

export function StarDisplay({
  value = 0,
  totalCount = null,
  showNumeric = true,
  size = 'sm',
}) {
  const numericValue = Number(value) || 0;
  const filledStars = Math.round(numericValue);
  const iconSize = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        aria-label={`Rated ${formatRating(numericValue)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= filledStars;
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                isFilled
                  ? 'fill-amber-400 text-amber-500'
                  : 'fill-slate-100 text-slate-300'
              }`}
            />
          );
        })}
      </div>
      {showNumeric && (
        <span className="text-xs font-medium text-slate-700 tabular-nums">
          {numericValue > 0 ? formatRating(numericValue) : 'No ratings'}
          {totalCount !== null && totalCount > 0 && (
            <span className="ml-1 font-normal text-slate-500">
              ({totalCount})
            </span>
          )}
        </span>
      )}
    </div>
  );
}

export function StarInput({ value = 0, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const activeValue = hovered || value;

  return (
    <div className="inline-flex items-center gap-1.5" role="radiogroup" aria-label="Select rating from 1 to 5 stars">
      {[1, 2, 3, 4, 5].map((star) => {
        const isSelected = star <= activeValue;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onMouseEnter={() => !disabled && setHovered(star)}
            onMouseLeave={() => !disabled && setHovered(0)}
            onClick={() => !disabled && onChange(star)}
            className={`rounded-md p-1.5 transition-colors focus:outline-none focus:ring-2 focus:ring-navy-900 ${
              disabled
                ? 'cursor-not-allowed opacity-60'
                : 'cursor-pointer hover:bg-amber-50'
            }`}
          >
            <Star
              className={`h-6 w-6 ${
                isSelected
                  ? 'fill-amber-400 text-amber-500'
                  : 'fill-slate-100 text-slate-300'
              }`}
            />
          </button>
        );
      })}
      <span className="ml-2 text-sm font-medium text-slate-700 tabular-nums">
        {activeValue > 0 ? `${activeValue} / 5` : 'Select a rating'}
      </span>
    </div>
  );
}
