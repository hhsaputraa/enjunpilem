import React, { memo } from 'react';
import { Film } from 'lucide-react';
import { getImageUrl, TMDBImageSize } from '@/utils/tmdbImage';
import { cn } from '@/lib/utils';

export interface SharedPosterMosaicProps {
  posters: string[];
  totalCount: number;
  title: string;
  compact?: boolean;
  priority?: boolean;
  className?: string;
}

export const SharedPosterMosaic: React.FC<SharedPosterMosaicProps> = memo(
  ({ posters, totalCount, title, compact = false, priority = false, className }) => {
    const visiblePosters = posters.filter(Boolean).slice(0, 4);
    const remainingCount = Math.max(0, totalCount - visiblePosters.length);

    const imageSize: TMDBImageSize = compact
      ? visiblePosters.length === 1
        ? 'w185'
        : 'w92'
      : visiblePosters.length === 1
        ? 'w300'
        : 'w185';
    const imgWidth = compact ? 92 : 185;
    const imgHeight = compact ? 138 : 278;

    const gridColsClass =
      visiblePosters.length >= 4
        ? 'grid-cols-4'
        : visiblePosters.length === 3
          ? 'grid-cols-3'
          : visiblePosters.length === 2
            ? 'grid-cols-2'
            : 'grid-cols-1';

    return (
      <div
        className={cn(
          'relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border/50',
          className
        )}
      >
        {visiblePosters.length > 0 ? (
          <div className={cn('grid h-full w-full gap-0.5 bg-background/60', gridColsClass)}>
            {visiblePosters.map((posterPath, idx) => {
              const isLastWithMore =
                idx === visiblePosters.length - 1 && remainingCount > 0;
              const priorityAttr =
                priority && idx === 0
                  ? ({ fetchpriority: 'high' } as React.ImgHTMLAttributes<HTMLImageElement>)
                  : undefined;

              return (
                <div key={`${posterPath}-${idx}`} className="relative h-full w-full overflow-hidden bg-muted">
                  <img
                    src={getImageUrl(posterPath, imageSize)}
                    alt={idx === 0 ? title : ''}
                    width={imgWidth}
                    height={imgHeight}
                    loading={priority ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    {...priorityAttr}
                  />
                  {isLastWithMore && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/65">
                      <span className="text-xs sm:text-sm font-bold text-white tabular-nums">
                        +{remainingCount}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground/50">
            <Film className={cn(compact ? 'h-5 w-5' : 'h-7 w-7')} />
            {!compact && (
              <span className="text-[11px] font-medium">
                {totalCount > 0 ? `${totalCount} judul` : 'Belum ada poster'}
              </span>
            )}
          </div>
        )}

        {/* Subtle bottom edge gradient for badge legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/50 via-black/15 to-transparent"
        />

        {/* Real item count pill */}
        {!compact && totalCount > 0 && (
          <div className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center rounded-md bg-background/95 dark:bg-black/85 px-2 py-0.5 text-[11px] font-semibold text-foreground border border-border/50 shadow-xs tabular-nums">
            {totalCount} judul
          </div>
        )}
      </div>
    );
  }
);

SharedPosterMosaic.displayName = 'SharedPosterMosaic';
