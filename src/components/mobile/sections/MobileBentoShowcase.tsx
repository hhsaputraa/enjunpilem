import React from 'react';
import { Film, Star } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { MobileSectionHeader } from './MobileSectionHeader';

interface MobileBentoShowcaseProps {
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

export const MobileBentoShowcase: React.FC<MobileBentoShowcaseProps> = ({
  title,
  subtitle,
  items,
  isLoading,
  onViewAll,
  onItemClick,
}) => {
  const featured = items[0];
  const secondary = items.slice(1, 5);

  return (
    <section
      className="space-y-3"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 380px' }}
    >
      <MobileSectionHeader title={title} subtitle={subtitle} onViewAll={onViewAll} />

      <div className="px-4 space-y-2.5">
        {isLoading ? (
          <>
            <div className="aspect-[16/9] w-full rounded-2xl bg-muted/60 animate-pulse" />
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="aspect-[16/10] rounded-xl bg-muted/60 animate-pulse" />
              ))}
            </div>
          </>
        ) : !featured ? null : (
          <>
            <button
              type="button"
              onClick={() =>
                onItemClick({ ...featured, media_type: getSafeMediaType(featured) })
              }
              className="relative block w-full aspect-[16/9] rounded-2xl overflow-hidden bg-muted text-left ring-1 ring-border/40 active:scale-[0.99] transition-transform"
            >
              {featured.backdrop_path || featured.poster_path ? (
                <img
                  src={getImageUrl(featured.backdrop_path || featured.poster_path || '', 'w780')}
                  alt={getSafeTitle(featured)}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Film className="w-8 h-8 text-muted-foreground/40" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-3.5 space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                  {getSafeYear(featured) && <span>{getSafeYear(featured)}</span>}
                  {typeof featured.vote_average === 'number' && featured.vote_average > 0 && (
                    <>
                      {getSafeYear(featured) && <span className="text-white/40">•</span>}
                      <span className="inline-flex items-center gap-0.5 text-white">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        {getSafeRating(featured)}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="text-white font-bold text-base line-clamp-1">
                  {getSafeTitle(featured)}
                </h3>
              </div>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              {secondary.map((item) => {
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
                    className="relative aspect-[16/10] rounded-xl overflow-hidden bg-muted text-left ring-1 ring-border/40 active:scale-95 transition-transform"
                  >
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-2.5">
                      <p className="text-white font-semibold text-xs line-clamp-1">{safeTitle}</p>
                      <div className="flex items-center gap-1 text-[10px] text-white/70 mt-0.5">
                        {year && <span>{year}</span>}
                        {hasRating && (
                          <>
                            {year && <span className="text-white/40">•</span>}
                            <span className="inline-flex items-center gap-0.5 text-white/90">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              {rating}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
