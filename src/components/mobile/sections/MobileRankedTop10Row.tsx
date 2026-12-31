import React from 'react';
import { Film } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getResponsiveImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeTitle } from '@/lib/cmsIcons';
import { MobileSectionHeader } from './MobileSectionHeader';

interface MobileRankedTop10RowProps {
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

export const MobileRankedTop10Row: React.FC<MobileRankedTop10RowProps> = ({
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
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 220px' }}
    >
      <MobileSectionHeader title={title} subtitle={subtitle} onViewAll={onViewAll} />

      <div
        className="flex gap-3.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory px-4 pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-[152px] flex-shrink-0 snap-start flex items-end">
                <div className="w-8 h-16 rounded bg-muted/40 animate-pulse mr-1" />
                <div className="flex-1 aspect-[2/3] rounded-xl bg-muted/60 animate-pulse" />
              </div>
            ))
          : items.slice(0, 10).map((item, idx) => {
              const rank = idx + 1;
              const safeTitle = getSafeTitle(item);
              const mediaType = getSafeMediaType(item);

              return (
                <button
                  key={`${item.id}-${rank}`}
                  type="button"
                  onClick={() => onItemClick({ ...item, media_type: mediaType })}
                  className="flex items-end flex-shrink-0 snap-start w-[152px] text-left active:scale-95 transition-transform"
                >
                  <span
                    aria-hidden="true"
                    className="select-none font-black tabular-nums leading-[0.78] tracking-tighter text-[76px] -mr-3 z-0 text-foreground/[0.08]"
                    style={{ WebkitTextStroke: '1.25px hsl(var(--foreground) / 0.28)' }}
                  >
                    {rank}
                  </span>

                  <div className="relative z-10 flex-1 aspect-[2/3] rounded-xl overflow-hidden bg-muted ring-1 ring-border/40">
                    {item.poster_path ? (
                      <img
                        src={getResponsiveImageUrl(item.poster_path)}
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
                </button>
              );
            })}
      </div>
    </section>
  );
};
