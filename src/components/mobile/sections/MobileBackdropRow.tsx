import React from 'react';
import { Film, Star } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { MobileSectionHeader } from './MobileSectionHeader';

interface MobileBackdropRowProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  onViewAll?: () => void;
  onItemClick: (item: ResolvedMediaItem) => void;
}

export const MobileBackdropRow: React.FC<MobileBackdropRowProps> = ({
  title,
  subtitle,
  items,
  isLoading,
  onViewAll,
  onItemClick,
}) => {
  return (
    <section
      className="space-y-3"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 200px' }}
    >
      <MobileSectionHeader title={title} subtitle={subtitle} onViewAll={onViewAll} />

      <div
        className="flex gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory px-4 pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-[240px] flex-shrink-0 snap-start space-y-2">
                <div className="aspect-[16/9] w-full rounded-xl bg-muted/60 animate-pulse" />
                <div className="h-3.5 w-2/3 rounded bg-muted/60 animate-pulse" />
              </div>
            ))
          : items.slice(0, 10).map((item) => {
              const safeTitle = getSafeTitle(item);
              const year = getSafeYear(item);
              const rating = getSafeRating(item);
              const hasRating = typeof item.vote_average === 'number' && item.vote_average > 0;
              const mediaType = getSafeMediaType(item);
              const imgPath = item.backdrop_path || item.poster_path;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onItemClick({ ...item, media_type: mediaType })}
                  className="w-[248px] flex-shrink-0 snap-start text-left active:scale-[0.98] transition-transform"
                >
                  <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-muted ring-1 ring-border/40">
                    {imgPath ? (
                      <img
                        src={getImageUrl(imgPath, 'w500')}
                        alt={safeTitle}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="w-6 h-6 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>

                  <div className="mt-2 px-0.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-foreground font-semibold text-xs line-clamp-1">
                        {safeTitle}
                      </p>
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground shrink-0">
                        {year && <span>{year}</span>}
                        {hasRating && (
                          <span className="inline-flex items-center gap-0.5 text-foreground/85 font-medium">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            {rating}
                          </span>
                        )}
                      </div>
                    </div>
                    {item.overview && (
                      <p className="text-[11px] text-muted-foreground/80 line-clamp-1">
                        {item.overview}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
      </div>
    </section>
  );
};
