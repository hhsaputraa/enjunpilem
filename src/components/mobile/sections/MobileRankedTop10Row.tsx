import React from 'react';
import { Film } from 'lucide-react';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getResponsiveImageUrl } from '@/services/tmdb';
import { getSafeMediaType, getSafeTitle } from '@/lib/cmsIcons';
import { cn } from '@/lib/utils';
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
              <div key={i} className="flex-shrink-0 snap-start flex items-end">
                <div className="w-8 h-16 rounded bg-muted/40 animate-pulse mr-1" />
                <div className="shrink-0 w-[114px] aspect-[2/3] rounded-xl bg-muted/60 animate-pulse" />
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
                  className="flex items-end flex-shrink-0 snap-start text-left active:scale-95 transition-transform"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'select-none shrink-0 font-black leading-[0.78] z-0 text-foreground/[0.08]',
                      rank >= 10
                        ? 'text-[68px] tracking-[-0.11em] -mr-3.5'
                        : 'text-[76px] tracking-tighter -mr-3'
                    )}
                    style={{ WebkitTextStroke: '1.25px hsl(var(--foreground) / 0.28)' }}
                  >
                    {rank}
                  </span>

                  <div className="relative z-10 shrink-0 w-[114px] aspect-[2/3] rounded-xl overflow-hidden bg-muted ring-1 ring-border/40">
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
