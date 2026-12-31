import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Star } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { SectionHeader } from './SectionHeader';

interface BentoShowcaseSectionProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  viewAllPath?: string;
}

export const BentoShowcaseSection: React.FC<BentoShowcaseSectionProps> = ({
  title,
  subtitle,
  items,
  isLoading,
  viewAllPath,
}) => {
  const featured = items[0];
  const secondary = items.slice(1, 5);

  return (
    <section
      className="mb-14 relative z-0"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 420px' }}
    >
      <SectionHeader title={title} subtitle={subtitle} viewAllPath={viewAllPath} />

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 aspect-[16/10] rounded-2xl bg-muted/50 animate-pulse" />
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[16/10] rounded-xl bg-muted/50 animate-pulse" />
            ))}
          </div>
        </div>
      ) : !featured ? null : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Primary Editorial Lead Card — clean artwork, zero top stickers */}
          <Link
            to={`/${getSafeMediaType(featured)}/${featured.id}`}
            className="group relative lg:col-span-6 aspect-[16/10] lg:aspect-auto rounded-2xl overflow-hidden bg-muted ring-1 ring-border/40 hover:ring-foreground/30 transition-all"
          >
            {featured.backdrop_path || featured.poster_path ? (
              <img
                src={getImageUrl(featured.backdrop_path || featured.poster_path || '', 'w780')}
                alt={getSafeTitle(featured)}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Film className="h-10 w-10 text-muted-foreground/40" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

            <div className="absolute bottom-0 left-0 right-0 p-6 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-white/75 font-medium">
                {getSafeYear(featured) && <span>{getSafeYear(featured)}</span>}
                {typeof featured.vote_average === 'number' && featured.vote_average > 0 && (
                  <>
                    {getSafeYear(featured) && <span className="text-white/40">•</span>}
                    <span className="inline-flex items-center gap-1 text-white">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {getSafeRating(featured)}
                    </span>
                  </>
                )}
              </div>
              <h3 className="text-white text-2xl sm:text-3xl font-bold leading-tight line-clamp-2">
                {getSafeTitle(featured)}
              </h3>
              {featured.overview && (
                <p className="text-white/75 text-sm line-clamp-2 max-w-lg pt-0.5">
                  {featured.overview}
                </p>
              )}
            </div>
          </Link>

          {/* Secondary 2x2 Grid — clean frames */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {secondary.map((item) => {
              const mediaType = getSafeMediaType(item);
              const safeTitle = getSafeTitle(item);
              const year = getSafeYear(item);
              const rating = getSafeRating(item);
              const hasRating = typeof item.vote_average === 'number' && item.vote_average > 0;
              const imgPath = item.backdrop_path || item.poster_path;

              return (
                <Link
                  key={item.id}
                  to={`/${mediaType}/${item.id}`}
                  className="group relative aspect-[16/10] rounded-xl overflow-hidden bg-muted ring-1 ring-border/40 hover:ring-foreground/30 transition-all"
                >
                  {imgPath ? (
                    <img
                      src={getImageUrl(imgPath, 'w500')}
                      alt={safeTitle}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Film className="h-7 w-7 text-muted-foreground/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3.5">
                    <h4 className="text-white font-semibold text-sm line-clamp-1">
                      {safeTitle}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[11px] text-white/70 mt-0.5">
                      {year && <span>{year}</span>}
                      {hasRating && (
                        <>
                          {year && <span className="text-white/40">•</span>}
                          <span className="inline-flex items-center gap-0.5 text-white/90">
                            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                            {rating}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
