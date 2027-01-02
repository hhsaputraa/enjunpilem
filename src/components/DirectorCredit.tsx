import React from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard } from 'lucide-react';
import { TMDBDirector } from '@/types/tmdb';
import { buildDirectorSearchUrl } from '@/utils/director';
import { cn } from '@/lib/utils';

export interface DirectorCreditProps {
  directors: TMDBDirector[];
  compact?: boolean;
  className?: string;
}

export const DirectorCredit: React.FC<DirectorCreditProps> = ({
  directors,
  compact = false,
  className,
}) => {
  if (!directors || directors.length === 0) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-muted-foreground',
        compact ? 'text-xs' : 'text-sm',
        className
      )}
    >
      <Clapperboard
        className={cn('shrink-0 text-primary', compact ? 'h-3.5 w-3.5' : 'h-4 w-4')}
        aria-hidden="true"
      />
      <span className="font-medium">Sutradara:</span>
      <span className="flex flex-wrap items-center">
        {directors.map((director, idx) => (
          <React.Fragment key={director.id}>
            <Link
              to={buildDirectorSearchUrl(director)}
              className="font-semibold text-foreground hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              {director.name}
            </Link>
            {idx < directors.length - 1 && (
              <span className="mr-1 text-muted-foreground">,</span>
            )}
          </React.Fragment>
        ))}
      </span>
    </div>
  );
};
