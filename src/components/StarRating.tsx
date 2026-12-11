import { useState } from 'react';

interface StarRatingProps {
  stars?: number;
  rating?: number;
  interactive?: boolean;
  onRate?: (newStars: number) => void;
  size?: 'sm' | 'md';
}

export function StarRating({
  stars = 4,
  rating,
  interactive = false,
  onRate,
  size = 'sm'
}: StarRatingProps) {
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const clampedStars = Math.max(1, Math.min(5, Math.round(stars)));
  const activeStars = hoverStar !== null ? hoverStar : clampedStars;
  const dim = size === 'sm' ? 14 : 18;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      {rating !== undefined && (
        <span style={{ fontSize: '12px', fontWeight: 700, color: '#1D352D' }}>
          Rating: {rating.toFixed(1)}
        </span>
      )}
      <div
        style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}
        onMouseLeave={() => interactive && setHoverStar(null)}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const isFull = n <= activeStars;
          return (
            <button
              key={n}
              type="button"
              disabled={!interactive}
              onMouseEnter={() => interactive && setHoverStar(n)}
              onClick={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onRate?.(n);
              }}
              style={{
                border: 'none',
                background: 'transparent',
                padding: '2px',
                cursor: interactive ? 'pointer' : 'default',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              aria-label={`Rate ${n} stars`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width={dim}
                height={dim}
                viewBox="0 0 24 24"
                fill={isFull ? '#C99A3B' : 'none'}
                stroke="#B9573C"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
