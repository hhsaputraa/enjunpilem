import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Film, Star } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { SectionHeader } from './SectionHeader';

interface BackdropCarouselRowProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  viewAllPath?: string;
}

export const BackdropCarouselRow: React.FC<BackdropCarouselRowProps> = ({
  title,
  subtitle,
  items,
  isLoading,
  viewAllPath,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: dir === 'right' ? 720 : -720,
      behavior: 'smooth',
    });
  };

  return (
    <section
      className="mb-14 relative z-0"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 280px' }}
    >
      <SectionHeader title={title} subtitle={subtitle} viewAllPath={viewAllPath} />

      <div className="relative group/row">
        <button
          type="button"
          onClick={() => scrollByAmount('left')}
          aria-label={`Scroll ${title} ke kiri`}
          className="hidden md:flex absolute -left-3 top-[40%] -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollByAmount('right')}
          aria-label={`Scroll ${title} ke kanan`}
          className="hidden md:flex absolute -right-3 top-[40%] -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-5 pb-3 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory px-0.5"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[300px] sm:w-[350px] flex-shrink-0 snap-start space-y-2.5">
                  <div className="aspect-[16/9] w-full rounded-xl bg-muted/50 animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-muted/50 animate-pulse" />
                </div>
              ))
            : items.slice(0, 12).map((item) => {
                const mediaType = getSafeMediaType(item);
                const safeTitle = getSafeTitle(item);
                const year = getSafeYear(item);
                const rating = getSafeRating(item);
                const hasRating = typeof item.vote_average === 'number' && item.vote_average > 0;
                const imagePath = item.backdrop_path || item.poster_path;

                return (
                  <Link
                    key={item.id}
                    to={`/${mediaType}/${item.id}`}
                    className="group w-[300px] sm:w-[350px] flex-shrink-0 snap-start block"
                  >
                    {/* Uncluttered 16:9 Still Frame */}
                    <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-muted ring-1 ring-border/40 group-hover:ring-foreground/30 transition-all duration-300">
                      {imagePath ? (
                        <img
                          src={getImageUrl(imagePath, 'w780')}
                          alt={safeTitle}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Film className="h-8 w-8 opacity-40" />
                        </div>
                      )}
                    </div>

                    {/* Clean Typography Below Frame */}
                    <div className="mt-2.5 px-0.5 space-y-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-foreground font-semibold text-sm sm:text-[15px] line-clamp-1 group-hover:text-primary transition-colors">
                          {safeTitle}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                          {year && <span>{year}</span>}
                          {hasRating && (
                            <span className="inline-flex items-center gap-0.5 text-foreground/85 font-medium">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {rating}
                            </span>
                          )}
                        </div>
                      </div>
                      {item.overview && (
                        <p className="text-xs text-muted-foreground/80 line-clamp-1">
                          {item.overview}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
};
