import React, { useState } from 'react';
import { Play, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import {
  getSafeMediaType,
  getSafeRating,
  getSafeTitle,
  getSafeYear,
} from '@/lib/cmsIcons';
import { cn } from '@/lib/utils';

interface MobileFeaturedSpotlightProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
  onItemClick: (item: ResolvedMediaItem) => void;
}

export const MobileFeaturedSpotlight: React.FC<MobileFeaturedSpotlightProps> = ({
  title,
  items,
  isLoading,
  onItemClick,
}) => {
  const candidates = items.slice(0, 3);
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (isLoading) {
    return (
      <section className="px-4">
        <div className="aspect-[16/10] w-full rounded-2xl bg-muted/60 animate-pulse" />
      </section>
    );
  }

  if (candidates.length === 0) return null;

  const active = candidates[selectedIdx < candidates.length ? selectedIdx : 0];
  const mediaType = getSafeMediaType(active);
  const safeTitle = getSafeTitle(active);
  const year = getSafeYear(active);
  const rating = getSafeRating(active);
  const hasRating = typeof active.vote_average === 'number' && active.vote_average > 0;
  const imgPath = active.backdrop_path || active.poster_path;

  return (
    <section
      className="px-4"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 280px' }}
    >
      <div className="relative rounded-2xl overflow-hidden bg-zinc-950 text-white">
        <div className="relative aspect-[16/11] w-full overflow-hidden bg-zinc-900">
          {imgPath && (
            <img
              src={getImageUrl(imgPath, 'w780')}
              alt={safeTitle}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/45 to-transparent" />
        </div>

        <div className="p-4 -mt-12 relative z-10 space-y-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
            {title}
          </p>

          <h3 className="text-xl font-bold leading-tight text-white line-clamp-2">
            {safeTitle}
          </h3>

          <div className="flex items-center gap-2 text-xs text-white/75 font-medium">
            <span>{mediaType === 'tv' ? 'Serial TV' : 'Film'}</span>
            {year && (
              <>
                <span className="text-white/40">•</span>
                <span>{year}</span>
              </>
            )}
            {hasRating && (
              <>
                <span className="text-white/40">•</span>
                <span className="inline-flex items-center gap-0.5 text-white">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {rating}
                </span>
              </>
            )}
          </div>

          {(active.custom_tagline || active.overview) && (
            <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
              {active.custom_tagline || active.overview}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <Button
              size="sm"
              className="rounded-lg px-5 min-h-[40px] bg-white text-black hover:bg-white/90 gap-1.5 font-semibold"
              onClick={() => onItemClick({ ...active, media_type: mediaType })}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Tonton
            </Button>

            {candidates.length > 1 && (
              <div className="flex items-center gap-1.5">
                {candidates.map((cand, idx) => (
                  <button
                    key={cand.id}
                    type="button"
                    aria-label={getSafeTitle(cand)}
                    onClick={() => setSelectedIdx(idx)}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      idx === selectedIdx ? 'w-6 bg-white' : 'w-2 bg-white/35'
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
