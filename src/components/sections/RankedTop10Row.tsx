import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getResponsiveImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeTitle } from '@/lib/cmsIcons';
import { cn } from '@/lib/utils';
import { SectionHeader } from './SectionHeader';

interface RankedTop10RowProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  viewAllPath?: string;
}

export const RankedTop10Row: React.FC<RankedTop10RowProps> = ({
  title,
  subtitle,
  items,
  isLoading,
  viewAllPath,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({
      left: dir === 'right' ? 680 : -680,
      behavior: 'smooth',
    });
  };

  return (
    <section
      className="mb-14 relative z-0"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 320px' }}
    >
      <SectionHeader title={title} subtitle={subtitle} viewAllPath={viewAllPath} />

      <div className="relative group/row">
        <button
          type="button"
          onClick={() => scrollByAmount('left')}
          aria-label={`Scroll ${title} ke kiri`}
          className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollByAmount('right')}
          aria-label={`Scroll ${title} ke kanan`}
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/90 border border-border/70 shadow-md text-foreground opacity-0 group-hover/row:opacity-100 hover:bg-foreground hover:text-background transition-all"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-5 pb-3 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory px-0.5"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {isLoading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex-shrink-0 snap-start flex items-end">
                  <div className="w-12 h-24 rounded bg-muted/40 animate-pulse mr-1" />
                  <div className="shrink-0 w-[160px] sm:w-[176px] aspect-[2/3] rounded-xl bg-muted/50 animate-pulse" />
                </div>
              ))
            : items.slice(0, 10).map((item, idx) => {
                const rank = idx + 1;
                const mediaType = getSafeMediaType(item);
                const safeTitle = getSafeTitle(item);

                return (
                  <Link
                    key={`${item.id}-${rank}`}
                    to={`/${mediaType}/${item.id}`}
                    className="group relative flex items-end flex-shrink-0 snap-start"
                  >
                    {/* Clean Editorial Rank Numeral */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'select-none shrink-0 font-black leading-[0.76] z-0 text-foreground/[0.08] group-hover:text-foreground/20 transition-colors',
                        rank >= 10
                          ? 'text-[92px] sm:text-[110px] tracking-[-0.11em] -mr-5 sm:-mr-6'
                          : 'text-[104px] sm:text-[124px] tracking-tighter -mr-4'
                      )}
                      style={{
                        WebkitTextStroke: '1.5px hsl(var(--foreground) / 0.28)',
                      }}
                    >
                      {rank}
                    </span>

                    {/* Clean Poster — Zero top badges or overlays */}
                    <div className="relative z-10 shrink-0 w-[160px] sm:w-[176px] aspect-[2/3] rounded-xl overflow-hidden bg-muted ring-1 ring-border/40 group-hover:ring-foreground/30 transition-all duration-300 group-hover:-translate-y-1">
                      {item.poster_path ? (
                        <img
                          src={getResponsiveImageUrl(item.poster_path)}
                          alt={safeTitle}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Film className="h-7 w-7 opacity-40" />
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                        <p className="text-white font-semibold text-xs line-clamp-2 leading-snug">
                          {safeTitle}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
};
