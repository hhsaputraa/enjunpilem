'use client';

import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MobileVideoPlayer } from '../MobileVideoPlayer';
import { CarouselRow } from '../CarouselRow';
import { NotFoundError, LoadError } from '../ErrorState';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  FolderPlus,
  Share2,
  Star,
} from 'lucide-react';
import {
  useContentDetails,
  useContentRecommendations,
  formatContentForMobile,
  useTVSeasonDetails,
} from '@/hooks/useMobileApi';
import { useMediaWatchlistStatus } from '@/hooks/useMobileWatchlist';
import { useNearViewport } from '@/hooks/useNearViewport';
import { getWatchedEpisodes, updateWatchedEpisode } from '@/services/tmdb';
import { getImageUrl } from '@/utils/tmdbImage';
import { addToWatchHistory } from '@/services/history';
import { useAuth } from '@/contexts/AuthContext';
import { useToastHelpers } from '@/components/mobile/Toast';
import { cn } from '@/lib/utils';
import { TMDBActor, TMDBGenre, TMDBEpisode, TMDBSeason } from '@/types/tmdb';
import { extractMovieDirectors } from '@/utils/director';
import { DirectorCredit } from '@/components/DirectorCredit';
import { extractImdbId } from '@/utils/imdb';
import { ImdbButton } from '@/components/ImdbButton';

const LazyMobileAddToSheet = lazy(() =>
  import('@/components/mobile/MobileAddToSheet').then((m) => ({
    default: m.MobileAddToSheet,
  }))
);

const formatRuntime = (minutes?: number): string => {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) return '';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}j ${mins}m`;
  if (hours > 0) return `${hours}j`;
  return `${mins}m`;
};

export const MobileWatch: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { showSuccess, showError } = useToastHelpers();

  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [showFullOverview, setShowFullOverview] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const lastLoggedHistoryKeyRef = useRef<string>('');
  const { ref: recsRef, isNear: isRecsNear } = useNearViewport('400px');

  const movieId = params.id as string;
  const movieType = (params.type as 'movie' | 'tv') || 'movie';

  // Use real TMDB data (defer recommendations until near viewport)
  const { data: movieDetails, isLoading, error } = useContentDetails(movieType, movieId);
  const { data: recommendations } = useContentRecommendations(movieType, movieId, isRecsNear);

  // Transform data for mobile
  const movie = useMemo(
    () => (movieDetails ? formatContentForMobile(movieDetails) : null),
    [movieDetails]
  );

  const directors = useMemo(
    () => (movieType === 'movie' ? extractMovieDirectors(movieDetails?.credits) : []),
    [movieType, movieDetails?.credits]
  );

  const imdbId = useMemo(() => extractImdbId(movieDetails), [movieDetails]);

  const castList = useMemo(
    () =>
      movieType === 'movie' && Array.isArray(movieDetails?.credits?.cast)
        ? (movieDetails.credits.cast.slice(0, 8) as TMDBActor[])
        : [],
    [movieType, movieDetails?.credits?.cast]
  );

  const similarItems = useMemo(
    () =>
      Array.isArray(recommendations)
        ? recommendations.slice(0, 15).map(formatContentForMobile)
        : [],
    [recommendations]
  );

  // Lightweight single-item watchlist status (zero N+1 TMDB requests)
  const { isInWatchlist: inWatchlist, toggleWatchlist } = useMediaWatchlistStatus(movieId, movieType);

  // Fetch watched episode history for TV series
  const { data: watchedEpisode, isLoading: isLoadingWatchedEpisode } = useQuery({
    queryKey: ['watchedEpisode', movieId],
    queryFn: () => getWatchedEpisodes(movieId),
    enabled: !!user && movieType === 'tv' && !!movieId,
  });

  // Restore progress on load
  useEffect(() => {
    if (watchedEpisode && movieType === 'tv') {
      setSelectedSeason(watchedEpisode.season_number);
      setSelectedEpisode(watchedEpisode.episode_number);
    }
  }, [watchedEpisode, movieType]);

  // Reset expand overview when changing item
  useEffect(() => {
    setShowFullOverview(false);
  }, [movieId]);

  // Fetch season episodes dynamically for TV shows
  const { data: seasonDetails, isLoading: isLoadingSeason } = useTVSeasonDetails(
    movieType === 'tv' ? movieId : '',
    selectedSeason
  );
  const episodes = useMemo(() => seasonDetails?.episodes || [], [seasonDetails?.episodes]);

  // Save movie or TV progress to watch history when played (deferred & deduplicated)
  useEffect(() => {
    if (!user || !movie || !movieDetails) return;

    // For TV shows, wait until episodes are loaded if they exist
    if (movieType === 'tv' && isLoadingSeason) return;

    const historyKey = `${movieType}-${movieId}-${selectedSeason}-${selectedEpisode}`;
    if (lastLoggedHistoryKeyRef.current === historyKey) return;

    const timer = window.setTimeout(() => {
      lastLoggedHistoryKeyRef.current = historyKey;
      const currentEpisode =
        movieType === 'tv' ? episodes.find((e) => e.episode_number === selectedEpisode) : null;

      addToWatchHistory({
        user_id: user.id,
        media_id: parseInt(movieId),
        media_type: movieType,
        title: movie.title,
        poster_path: movieDetails.poster_path || '',
        backdrop_path: movieDetails.backdrop_path || '',
        rating: movie.rating,
        release_year: movie.year,
        season_number: movieType === 'tv' ? selectedSeason : undefined,
        episode_number: movieType === 'tv' ? selectedEpisode : undefined,
        episode_name:
          movieType === 'tv' ? currentEpisode?.name || `Episode ${selectedEpisode}` : undefined,
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['watchHistory'] });
        queryClient.invalidateQueries({ queryKey: ['profile-stats-watched'] });
      });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    user,
    movie,
    movieType,
    movieId,
    movieDetails,
    selectedSeason,
    selectedEpisode,
    episodes,
    isLoadingSeason,
    queryClient,
  ]);

  const handleWatchlistToggle = () => {
    if (!movie) return;
    toggleWatchlist(movie.title);
  };

  const handleShare = async () => {
    if (!movie) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: movie.title,
          text: `Tonton ${movie.title} di EnjunPilem`,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall through to clipboard
      }
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      showSuccess('Link Disalin', 'Tautan siap dibagikan.');
    } catch {
      showError('Gagal Menyalin', 'Browser memblokir akses clipboard.');
    }
  };

  if (!isLoading && (error || !movie)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        {error ? (
          <LoadError onRetry={() => window.location.reload()} resource="video" />
        ) : (
          <NotFoundError resource="Video" onGoHome={() => navigate('/')} />
        )}
      </div>
    );
  }

  const runtimeText =
    movieType === 'movie'
      ? formatRuntime(movieDetails?.runtime)
      : typeof movieDetails?.number_of_seasons === 'number' && movieDetails.number_of_seasons > 0
        ? `${movieDetails.number_of_seasons} Season`
        : '';
  const isLongOverview = (movie?.overview?.length ?? 0) > 220;
  const playerReady = !(movieType === 'tv' && !!user && isLoadingWatchedEpisode);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Player mounted immediately (zero waterfall with TMDB details) */}
      <MobileVideoPlayer
        movieId={movieId}
        movieTitle={movie?.title || 'Memuat...'}
        type={movieType}
        posterPath={movieDetails?.poster_path || ''}
        backdropPath={movieDetails?.backdrop_path || ''}
        season={selectedSeason}
        episode={selectedEpisode}
        ready={playerReady}
        headerAction={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleShare}
            disabled={!movie}
            aria-label="Bagikan"
            className="h-9 w-9 rounded-full"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        }
      />

      {/* Movie Details */}
      <div className="px-4 pt-4 pb-10 pb-safe-bottom space-y-6">
        {isLoading || !movie ? (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/2 rounded-lg" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded-lg" />
                <Skeleton className="h-5 w-14 rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-24 rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          </div>
        ) : (
          <>
        {/* Title, Metadata, Genres & Director */}
        <div className="space-y-3">
          <h1 className="text-xl font-bold leading-snug tracking-tight">{movie.title}</h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
            {typeof movie.rating === 'number' && movie.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {movie.rating.toFixed(1)}
              </span>
            )}
            {movie.year && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {movie.year}
              </span>
            )}
            {runtimeText && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {runtimeText}
              </span>
            )}
          </div>

          {Array.isArray(movieDetails.genres) && movieDetails.genres.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {movieDetails.genres.map((genre: TMDBGenre) => (
                <Badge key={genre.id} variant="secondary" className="rounded-lg text-[11px] font-medium">
                  {genre.name}
                </Badge>
              ))}
            </div>
          )}

          {movieType === 'movie' && directors.length > 0 && (
            <DirectorCredit directors={directors} compact className="pt-0.5" />
          )}
        </div>

        {/* Thumb-Friendly Action Strip */}
        <div className={cn('grid gap-2', imdbId ? 'grid-cols-2' : 'grid-cols-3')}>
          <Button
            type="button"
            variant={inWatchlist ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleWatchlistToggle}
            className={cn(
              'h-10 rounded-xl text-xs font-medium gap-1.5',
              inWatchlist && 'border-primary/40 bg-primary/10 text-primary'
            )}
          >
            {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            <span>{inWatchlist ? 'Tersimpan' : 'Watchlist'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsSheetOpen(true)}
            className="h-10 rounded-xl text-xs font-medium gap-1.5"
          >
            <FolderPlus className="h-4 w-4 text-primary" />
            <span>Koleksi</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="h-10 rounded-xl text-xs font-medium gap-1.5"
          >
            <Share2 className="h-4 w-4" />
            <span>Bagikan</span>
          </Button>

          <ImdbButton
            imdbId={imdbId}
            title={movie.title}
            className="h-10 w-full px-3 text-xs font-medium"
          />
        </div>

        {/* Synopsis */}
        {movie.overview && (
          <div className="space-y-1.5">
            <h2 className="text-base font-bold">Sinopsis</h2>
            <p
              className={cn(
                'text-muted-foreground leading-relaxed text-sm',
                !showFullOverview && isLongOverview && 'line-clamp-3'
              )}
            >
              {movie.overview}
            </p>
            {isLongOverview && (
              <button
                type="button"
                onClick={() => setShowFullOverview((prev) => !prev)}
                className="text-xs font-semibold text-primary"
              >
                {showFullOverview ? 'Ringkas' : 'Selengkapnya'}
              </button>
            )}
          </div>
        )}

        {/* Cast Strip (Movie Only) */}
        {castList.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-base font-bold">Pemeran Utama</h2>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {castList.map((actor) => (
                <div key={actor.id} className="flex-shrink-0 w-16 text-center space-y-1.5">
                  <div className="w-14 h-14 mx-auto rounded-full overflow-hidden bg-muted flex items-center justify-center">
                    {actor.profile_path ? (
                      <img
                        src={getImageUrl(actor.profile_path, 'w185')}
                        alt={actor.name}
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-bold text-muted-foreground">
                        {(actor.name?.[0] || '?').toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium leading-tight line-clamp-2 text-foreground">
                    {actor.name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TV Show Episodes */}
        {movieType === 'tv' && (
          <div className="space-y-3.5">
            <h2 className="text-base font-bold">Episode</h2>

            {/* Season Selector */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {(movieDetails.seasons || []).map((season: TMDBSeason) => (
                <Button
                  key={season.id}
                  type="button"
                  variant={selectedSeason === season.season_number ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setSelectedSeason(season.season_number);
                    setSelectedEpisode(1);
                  }}
                  className="flex-shrink-0 rounded-full px-4 h-8 text-xs"
                >
                  {season.name}
                </Button>
              ))}
            </div>

            {/* Episode List */}
            {isLoadingSeason ? (
              <div className="space-y-2 py-2">
                <div className="h-14 bg-card animate-pulse rounded-xl border border-border/30" />
                <div className="h-14 bg-card animate-pulse rounded-xl border border-border/30" />
                <div className="h-14 bg-card animate-pulse rounded-xl border border-border/30" />
              </div>
            ) : episodes.length > 0 ? (
              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {episodes.map((episode: TMDBEpisode) => (
                  <button
                    key={episode.episode_number}
                    type="button"
                    onClick={async () => {
                      setSelectedEpisode(episode.episode_number);

                      if (user && movie) {
                        try {
                          await updateWatchedEpisode(
                            movieId,
                            selectedSeason,
                            episode.episode_number,
                            movie.title
                          );
                          queryClient.invalidateQueries({ queryKey: ['watchedEpisode', movieId] });
                        } catch (e) {
                          console.error('Error saving watched progress:', e);
                        }
                      }
                    }}
                    className={cn(
                      'w-full p-3.5 rounded-xl border text-left transition-colors duration-200',
                      selectedEpisode === episode.episode_number
                        ? 'bg-primary/10 border-primary shadow-sm'
                        : 'bg-card hover:bg-card/80 border-border/50'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate">
                          Eps {episode.episode_number}:{' '}
                          {episode.name || `Episode ${episode.episode_number}`}
                        </h3>
                        {episode.overview && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {episode.overview}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex-shrink-0 bg-background/50 px-2 py-0.5 rounded-md border border-border/20">
                        {episode.runtime ? `${episode.runtime}m` : '45m'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Tidak ada episode untuk season ini.
              </p>
            )}
          </div>
        )}

        {/* Recommendations (deferred until near viewport) */}
        <div ref={recsRef} className="-mx-4 pt-2">
          {similarItems.length > 0 && (
            <CarouselRow
              title="Mungkin Kamu Suka"
              items={similarItems}
              showViewAll={false}
              onItemClick={(item) => navigate(`/${item.type || movieType}/${item.id}`)}
            />
          )}
        </div>
          </>
        )}
      </div>

      {/* Add to Watchlist / Collection Sheet (lazy-mounted on demand) */}
      {isSheetOpen && movie && (
        <Suspense fallback={null}>
          <LazyMobileAddToSheet
            isOpen={isSheetOpen}
            onClose={() => setIsSheetOpen(false)}
            mediaId={Number(movieId)}
            mediaType={movieType}
            title={movie.title}
            posterPath={movieDetails?.poster_path}
            overview={movie.overview}
            voteAverage={movieDetails?.vote_average}
            releaseDate={movieDetails?.release_date}
            firstAirDate={movieDetails?.first_air_date}
          />
        </Suspense>
      )}
    </div>
  );
};
