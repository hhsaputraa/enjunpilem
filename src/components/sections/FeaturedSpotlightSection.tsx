import React, { useState } from 'react';
import { Link } from 'react-router-dom';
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

interface FeaturedSpotlightSectionProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  items: ResolvedMediaItem[];
  isLoading: boolean;
}

export const FeaturedSpotlightSection: React.FC<FeaturedSpotlightSectionProps> = ({
  title,
  items,
  isLoading,
}) => {
  const candidates = items.slice(0, 3);
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (isLoading) {
    return (
      <section className="mb-14">
        <div className="aspect-[21/9] w-full rounded-2xl bg-muted/50 animate-pulse" />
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
  const backdropUrl = active.backdrop_path
    ? getImageUrl(active.backdrop_path, 'w1280')
    : active.poster_path
      ? getImageUrl(active.poster_path, 'w780')
      : null;

  return (
    <section
      className="mb-14 relative z-0"
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 420px' }}
    >
      <div className="relative rounded-2xl overflow-hidden bg-zinc-950 text-white min-h-[380px] sm:min-h-[420px] flex flex-col justify-end">
        {/* Full-Bleed Cinematic Artwork */}
        {backdropUrl && (
          <div className="absolute inset-0">
            <img
              key={active.id}
              src={backdropUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
          </div>
        )}

        <div className="relative z-10 p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          {/* Editorial Copy */}
          <div className="max-w-xl space-y-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/65">
              {title}
            </p>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.08] text-white">
              {safeTitle}
            </h2>

            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-white/80 font-medium">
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
                  <span className="inline-flex items-center gap-1 text-white">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {rating}
                  </span>
                </>
              )}
            </div>

            <p className="text-white/75 text-sm leading-relaxed line-clamp-2 sm:line-clamp-3">
              {active.custom_tagline || active.overview || ''}
            </p>

            <div className="pt-2">
              <Link to={`/watch/${mediaType}/${active.id}`}>
                <Button
                  size="lg"
                  className="h-11 px-7 rounded-lg bg-white text-black hover:bg-white/90 font-semibold gap-2 shadow-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Tonton Sekarang
                </Button>
              </Link>
            </div>
          </div>

          {/* Clean Editorial Title Switcher (replaces #1/#2/#3 sparkle pills) */}
          {candidates.length > 1 && (
            <div className="flex lg:flex-col gap-2 lg:w-[260px] shrink-0 overflow-x-auto scrollbar-hide">
              {candidates.map((cand, idx) => {
                const isCurrent = idx === selectedIdx;
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={cn(
                      'group text-left px-3.5 py-2.5 rounded-lg transition-all flex-shrink-0 lg:flex-shrink border-l-2',
                      isCurrent
                        ? 'bg-white/15 backdrop-blur-md border-white text-white'
                        : 'bg-black/35 hover:bg-white/10 border-white/20 text-white/65 hover:text-white'
                    )}
                  >
                    <p className="text-xs font-semibold line-clamp-1">
                      {getSafeTitle(cand)}
                    </p>
                    <p className="text-[11px] text-white/55 mt-0.5">
                      {getSafeYear(cand) || (getSafeMediaType(cand) === 'tv' ? 'Serial TV' : 'Film')}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
