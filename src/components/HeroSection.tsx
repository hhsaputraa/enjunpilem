import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, Info, Play, Star } from 'lucide-react';
import { TMDBMediaItem } from '@/types/tmdb';
import { ResolvedMediaItem } from '@/services/sectionResolver';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { getImageUrl } from '@/services/tmdb';
import { cn } from '@/lib/utils';

interface HeroSectionProps {
  trending: Array<ResolvedMediaItem | TMDBMediaItem>;
  badgeText?: string | null;
}

export const HeroSection = ({ trending }: HeroSectionProps) => {
  const slides = (trending || []).slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const safeIndex = activeIndex < slides.length ? activeIndex : 0;

  useEffect(() => {
    if (slides.length <= 1 || isPaused || infoOpen) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused, infoOpen]);

  if (slides.length === 0) return null;

  const featuredItem = slides[safeIndex] as ResolvedMediaItem;
  const mediaType = getSafeMediaType(featuredItem);
  const title = getSafeTitle(featuredItem);
  const year = getSafeYear(featuredItem);
  const rating = getSafeRating(featuredItem);
  const hasRating = typeof featuredItem?.vote_average === 'number' && featuredItem.vote_average > 0;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const backdropSize = isMobile ? 'w780' : 'w1280';
  const backdropUrl = featuredItem?.backdrop_path
    ? getImageUrl(featuredItem.backdrop_path, backdropSize)
    : featuredItem?.poster_path
      ? getImageUrl(featuredItem.poster_path, 'w780')
      : null;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <>
      <div
        className="relative w-full h-full rounded-2xl overflow-hidden group bg-muted/40"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Background Artwork */}
        <div className="absolute inset-0">
          {backdropUrl ? (
            <>
              <img
                key={`${featuredItem.id}-${safeIndex}`}
                src={backdropUrl}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover object-[50%_20%] transition-transform duration-1000 group-hover:scale-[1.03]"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                width="1280"
                height="720"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
            </>
          ) : (
            <div className="absolute inset-0 bg-muted" />
          )}
        </div>

        {/* Content */}
        <div className="relative h-full flex flex-col justify-end px-7 py-7 sm:px-16 sm:py-10 lg:px-20 lg:py-14 text-white z-10">
          <div className="max-w-2xl space-y-4">
            {/* Clean Inline Metadata — no pill clutter */}
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-white/80 tracking-wide">
              <span className="uppercase tracking-[0.16em] text-white/95 font-semibold">
                {mediaType === 'tv' ? 'Serial TV' : 'Film'}
              </span>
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

            {/* Display Title */}
            <h1 className="text-3xl/[1.2] sm:text-5xl/[1.2] lg:text-[56px]/[1.2] font-bold pb-1.5 tracking-tight text-white line-clamp-2">
              {title}
            </h1>

            {/* Overview / Custom Tagline */}
            {(featuredItem?.custom_tagline || featuredItem?.overview) && (
              <p className="text-white/80 text-sm sm:text-base leading-relaxed line-clamp-2 md:line-clamp-3 max-w-xl">
                {featuredItem?.custom_tagline || featuredItem?.overview}
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to={`/watch/${mediaType}/${featuredItem.id}`}>
                <Button
                  size="lg"
                  className="h-11 px-7 text-sm font-semibold bg-white text-black hover:bg-white/90 rounded-lg gap-2 shadow-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Tonton Sekarang
                </Button>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => setInfoOpen(true)}
                className="h-11 px-6 text-sm font-semibold bg-white/15 hover:bg-white/25 text-white backdrop-blur-md rounded-lg gap-2"
              >
                <Info className="h-4 w-4" />
                Detail
              </Button>
            </div>
          </div>
        </div>

        {/* Subtle Navigation Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Slide sebelumnya"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/45 hover:bg-black/75 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Slide berikutnya"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/45 hover:bg-black/75 text-white backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-6 right-8 z-20 flex items-center gap-1.5">
              {slides.map((slide, idx) => (
                <button
                  key={`${slide.id}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Slide ${idx + 1}: ${getSafeTitle(slide)}`}
                  className={cn(
                    'h-1 rounded-full transition-all duration-300',
                    idx === safeIndex ? 'w-8 bg-white' : 'w-3 bg-white/35 hover:bg-white/65'
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Quick Detail Dialog */}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="max-w-2xl overflow-hidden p-0 border-border/60">
          {backdropUrl && (
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
              <img src={backdropUrl} alt={title} className="w-full h-full object-cover object-[50%_20%]" />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent" />
            </div>
          )}
          <div className="p-6 space-y-4">
            <DialogHeader>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-1">
                <span className="uppercase tracking-wider text-foreground font-semibold">
                  {mediaType === 'tv' ? 'Serial TV' : 'Film'}
                </span>
                {year && (
                  <>
                    <span>•</span>
                    <span>{year}</span>
                  </>
                )}
                {hasRating && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-foreground font-semibold">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {rating}
                    </span>
                  </>
                )}
              </div>
              <DialogTitle className="text-2xl font-bold">{title}</DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground pt-1">
                {featuredItem?.overview || 'Belum ada sinopsis untuk judul ini.'}
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" onClick={() => setInfoOpen(false)}>
                Tutup
              </Button>
              <Link to={`/watch/${mediaType}/${featuredItem.id}`} onClick={() => setInfoOpen(false)}>
                <Button className="gap-2 rounded-lg">
                  <Play className="h-4 w-4 fill-current" />
                  Tonton Sekarang
                </Button>
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
