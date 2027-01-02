import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TMDBActor, TMDBMediaItem, TMDBEpisode, TMDBGenre } from '@/types/tmdb';
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import {
  getMovieDetails,
  getTVDetails,
  getMovieRecommendations,
  getTVRecommendations,
  getTVSeasonDetails,
  getWatchedEpisodes,
  updateWatchedEpisode,
} from '@/services/tmdb';
import { getImageUrl } from '@/utils/tmdbImage';
import { MovieCard } from '@/components/MovieCard';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Check,
  CheckCircle,
  Clock,
  Film,
  FolderPlus,
  Heart,
  LogIn,
  Maximize2,
  Minimize2,
  Share2,
  Star,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { addToWatchHistory } from '@/services/history';
import { useStreamingServer } from '@/hooks/useStreamingServer';
import { ServerSelector } from '@/components/ServerSelector';
import { useVidrockProgress } from '@/hooks/useVidrockProgress';
import { extractMovieDirectors } from '@/utils/director';
import { DirectorCredit } from '@/components/DirectorCredit';
import { extractImdbId } from '@/utils/imdb';
import { ImdbButton } from '@/components/ImdbButton';
import { preconnectStreamingServer } from '@/utils/prefetchWatch';
import { useNearViewport } from '@/hooks/useNearViewport';
import { cn } from '@/lib/utils';

const LazyAddToCollectionDialog = lazy(() =>
  import('@/components/AddToCollectionDialog').then((m) => ({
    default: m.AddToCollectionDialog,
  }))
);

const LazyEpisodeSelector = lazy(() =>
  import('@/components/EpisodeSelector').then((m) => ({
    default: m.EpisodeSelector,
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

const Watch = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [selectedEpisode, setSelectedEpisode] = useState(1);
  const [playerLoading, setPlayerLoading] = useState(true);
  const [slowServer, setSlowServer] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [showFullOverview, setShowFullOverview] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [collectionDialogMounted, setCollectionDialogMounted] = useState(false);
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const lastLoggedHistoryKeyRef = useRef<string>('');
  const { user } = useAuth();
  const { server, setServer, getEmbedUrl } = useStreamingServer();
  const { ref: recsRef, isNear: isRecsNear } = useNearViewport('400px');

  const validType = type === 'movie' || type === 'tv' ? type : null;
  const mediaId = id ? parseInt(id) : null;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleAuthRedirect = () => {
    navigate('/auth', {
      state: {
        redirectTo: location.pathname,
        mediaType: validType,
        mediaId: mediaId,
      },
    });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedLink(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
      toast({
        title: 'Link disalin',
        description: 'Tautan halaman tonton siap dibagikan.',
      });
    } catch {
      toast({
        title: 'Gagal menyalin link',
        description: 'Browser memblokir akses clipboard.',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    preconnectStreamingServer(server);
  }, [server]);

  useEffect(() => {
    setPlayerLoading(true);
    setSlowServer(false);
  }, [server, id, selectedSeason, selectedEpisode]);

  useEffect(() => {
    if (!playerLoading) {
      setSlowServer(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowServer(true), 8000);
    return () => window.clearTimeout(timer);
  }, [playerLoading, server, id, selectedSeason, selectedEpisode]);

  useEffect(() => {
    setShowFullOverview(false);
  }, [id]);

  const { data: details, isLoading: detailsLoading } = useQuery({
    queryKey: ['details', validType, mediaId],
    queryFn: () => (validType === 'movie' ? getMovieDetails(id!) : getTVDetails(id!)),
    enabled: !!validType && !!mediaId,
  });

  const directors = useMemo(
    () => (validType === 'movie' ? extractMovieDirectors(details?.credits) : []),
    [validType, details?.credits]
  );

  const imdbId = useMemo(() => extractImdbId(details), [details]);

  const castList = useMemo(
    () =>
      validType === 'movie' && Array.isArray(details?.credits?.cast)
        ? (details.credits.cast.slice(0, 8) as TMDBActor[])
        : [],
    [validType, details?.credits?.cast]
  );

  const releaseDateStr = details?.release_date || details?.first_air_date;
  const releaseYear =
    typeof releaseDateStr === 'string' && releaseDateStr ? releaseDateStr.split('-')[0] : '';
  const ratingText =
    typeof details?.vote_average === 'number' && details.vote_average > 0
      ? details.vote_average.toFixed(1)
      : '';
  const runtimeText =
    validType === 'movie'
      ? formatRuntime(details?.runtime)
      : typeof details?.number_of_seasons === 'number' && details.number_of_seasons > 0
        ? `${details.number_of_seasons} Season`
        : '';
  const genres: TMDBGenre[] = Array.isArray(details?.genres) ? details.genres : [];
  const mediaTitle = details?.title || details?.name || (detailsLoading ? 'Memuat...' : 'Untitled');
  const overviewText: string = typeof details?.overview === 'string' ? details.overview : '';

  const { data: seasonDetails, isLoading: seasonLoading } = useQuery({
    queryKey: ['season', mediaId, selectedSeason],
    queryFn: () => getTVSeasonDetails(id!, selectedSeason),
    enabled: validType === 'tv' && !!mediaId,
  });

  const { data: recommendations, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['recommendations', validType, mediaId],
    queryFn: () =>
      validType === 'movie' ? getMovieRecommendations(id!) : getTVRecommendations(id!),
    enabled: !!validType && !!mediaId && isRecsNear,
    staleTime: 10 * 60 * 1000,
  });

  const { data: isFavorite } = useQuery({
    queryKey: ['favorite', validType, mediaId],
    queryFn: async () => {
      if (!user || !validType || !mediaId) return false;
      const { data } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('media_id', mediaId)
        .eq('media_type', validType)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user && !!validType && !!mediaId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: isInWatchlist } = useQuery({
    queryKey: ['watchlist', validType, mediaId],
    queryFn: async () => {
      if (!user || !validType || !mediaId) return false;
      const { data } = await supabase
        .from('watchlist')
        .select('id')
        .eq('user_id', user.id)
        .eq('media_id', mediaId)
        .eq('media_type', validType)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user && !!validType && !!mediaId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: watchedEpisode, isLoading: watchedEpisodeLoading } = useQuery({
    queryKey: ['watchedEpisode', mediaId],
    queryFn: () => getWatchedEpisodes(id!),
    enabled: !!user && validType === 'tv' && !!mediaId,
  });

  useEffect(() => {
    if (location.state?.season) {
      setSelectedSeason(location.state.season);
    }
    if (location.state?.episode) {
      setSelectedEpisode(location.state.episode);
    } else if (watchedEpisode && !watchedEpisodeLoading && validType === 'tv') {
      setSelectedSeason(watchedEpisode.season_number);
      setSelectedEpisode(watchedEpisode.episode_number);
    }
  }, [watchedEpisode, watchedEpisodeLoading, validType, location.state]);

  // Save movie or TV progress to watch history when played (deferred & deduplicated)
  useEffect(() => {
    if (!user || !validType || !mediaId || !details) return;

    // For TV shows, wait until episodes are loaded if they exist
    if (validType === 'tv' && seasonLoading) return;

    const historyKey = `${validType}-${mediaId}-${selectedSeason}-${selectedEpisode}`;
    if (lastLoggedHistoryKeyRef.current === historyKey) return;

    const timer = window.setTimeout(() => {
      lastLoggedHistoryKeyRef.current = historyKey;
      const currentEpisode =
        validType === 'tv'
          ? seasonDetails?.episodes?.find((e: TMDBEpisode) => e.episode_number === selectedEpisode)
          : null;

      addToWatchHistory({
        user_id: user.id,
        media_id: mediaId,
        media_type: validType as 'movie' | 'tv',
        title: details.title || details.name || '',
        poster_path: details.poster_path || '',
        backdrop_path: details.backdrop_path || '',
        rating: details.vote_average || 0,
        release_year:
          validType === 'movie'
            ? details.release_date
              ? new Date(details.release_date).getFullYear().toString()
              : ''
            : details.first_air_date
              ? new Date(details.first_air_date).getFullYear().toString()
              : '',
        season_number: validType === 'tv' ? selectedSeason : undefined,
        episode_number: validType === 'tv' ? selectedEpisode : undefined,
        episode_name:
          validType === 'tv' ? currentEpisode?.name || `Episode ${selectedEpisode}` : undefined,
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['watchHistory'] });
        queryClient.invalidateQueries({ queryKey: ['profile-stats-watched'] });
      });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    user,
    details,
    validType,
    mediaId,
    selectedSeason,
    selectedEpisode,
    seasonDetails,
    seasonLoading,
    queryClient,
  ]);

  // Track Vidrock iframe progress & sync to Supabase + LocalStorage
  useVidrockProgress({
    mediaId: mediaId || 0,
    mediaType: (validType as 'movie' | 'tv') || 'movie',
    title: details?.title || details?.name || '',
    posterPath: details?.poster_path || '',
    backdropPath: details?.backdrop_path || '',
    season: selectedSeason,
    episode: selectedEpisode,
    enabled: !!validType && !!mediaId && server === 'vidrock',
  });

  const markAsWatched = useMutation({
    mutationFn: async () => {
      if (!user) {
        handleAuthRedirect();
        return;
      }
      if (validType === 'tv' && details) {
        return updateWatchedEpisode(id!, selectedSeason, selectedEpisode, details.name);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchedEpisode', mediaId] });
      toast({
        title: 'Progres diperbarui',
        description: `S${selectedSeason}:E${selectedEpisode} ditandai selesai.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Gagal memperbarui progres',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: async () => {
      if (!user) {
        handleAuthRedirect();
        return;
      }
      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('media_id', mediaId)
          .eq('media_type', validType);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('favorites').insert({
          user_id: user.id,
          media_id: mediaId,
          media_type: validType,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite', validType, mediaId] });
      toast({
        title: isFavorite ? 'Dihapus dari Favorit' : 'Ditambahkan ke Favorit',
      });
    },
    onError: (error: { message: string; code?: string }) => {
      if (error.code === '23505') {
        queryClient.invalidateQueries({ queryKey: ['favorite', validType, mediaId] });
        toast({ title: 'Ditambahkan ke Favorit' });
        return;
      }
      toast({
        title: 'Gagal memperbarui Favorit',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const toggleWatchlist = useMutation({
    mutationFn: async () => {
      if (!user) {
        handleAuthRedirect();
        return;
      }
      if (isInWatchlist) {
        const { error } = await supabase
          .from('watchlist')
          .delete()
          .eq('user_id', user.id)
          .eq('media_id', mediaId)
          .eq('media_type', validType);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('watchlist').insert({
          user_id: user.id,
          media_id: mediaId,
          media_type: validType,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist', validType, mediaId] });
      toast({
        title: isInWatchlist ? 'Dihapus dari Watchlist' : 'Ditambahkan ke Watchlist',
      });
    },
    onError: (error: { message: string; code?: string }) => {
      if (error.code === '23505') {
        queryClient.invalidateQueries({ queryKey: ['watchlist', validType, mediaId] });
        toast({ title: 'Ditambahkan ke Watchlist' });
        return;
      }
      toast({
        title: 'Gagal memperbarui Watchlist',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  if (!validType || !mediaId) {
    return (
      <div className="min-h-screen p-6 bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Konten tidak valid</h2>
          <Button onClick={() => navigate('/')} className="rounded-xl">
            Kembali ke Beranda
          </Button>
        </div>
      </div>
    );
  }

  const isWaitingTvResume =
    validType === 'tv' &&
    !!user &&
    !location.state?.season &&
    !location.state?.episode &&
    watchedEpisodeLoading;
  const isLongOverview = overviewText.length > 320;
  const alternateServer = server === 'vidrock' ? 'vidsrc' : 'vidrock';
  const alternateServerLabel = alternateServer === 'vidrock' ? 'Server 2' : 'Server 1';

  return (
    <div
      className={cn(
        'min-h-screen bg-background text-foreground transition-colors duration-300',
        cinemaMode && 'bg-zinc-950 text-zinc-50'
      )}
    >
      <div
        className={cn(
          'mx-auto px-4 sm:px-6 pt-4 pb-16 transition-all duration-300',
          cinemaMode ? 'max-w-7xl' : 'max-w-6xl'
        )}
      >
        {/* Compact Top Bar */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="h-9 px-2.5 rounded-xl gap-1.5 shrink-0 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Kembali</span>
            </Button>
            <Badge variant="secondary" className="shrink-0 text-[11px] font-semibold uppercase tracking-wider">
              {validType === 'tv' ? `Serial TV • S${selectedSeason}:E${selectedEpisode}` : 'Film'}
            </Badge>
            <span className="text-sm font-medium text-muted-foreground truncate">
              {mediaTitle}
            </span>
          </div>

          <Button
            type="button"
            variant={cinemaMode ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setCinemaMode((prev) => !prev)}
            className="h-9 px-3 rounded-xl gap-1.5 text-xs font-medium shrink-0"
            aria-pressed={cinemaMode}
          >
            {cinemaMode ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {cinemaMode ? 'Keluar Bioskop' : 'Mode Bioskop'}
            </span>
          </Button>
        </div>

        {/* Theater Player Stage */}
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black ring-1 ring-border/40 shadow-2xl">
          {(playerLoading || isWaitingTvResume) && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/85 px-4 text-center">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary/30 border-t-primary" />
              <p className="text-xs font-medium text-white/80 tracking-wide">
                Menghubungkan ke {server === 'vidrock' ? 'Server 2' : 'Server 1'}...
              </p>
              {slowServer && !isWaitingTvResume && (
                <div className="flex flex-col items-center gap-2 pt-1">
                  <p className="text-[11px] text-white/60">Server agak lambat merespons?</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setServer(alternateServer)}
                    className="h-8 rounded-xl text-xs font-semibold"
                  >
                    Pindah ke {alternateServerLabel}
                  </Button>
                </div>
              )}
            </div>
          )}

          {!isWaitingTvResume && (
            <iframe
              key={`${server}-${id}-${selectedSeason}-${selectedEpisode}`}
              src={getEmbedUrl(validType as 'movie' | 'tv', id!, selectedSeason, selectedEpisode)}
              title={mediaTitle}
              className="w-full h-full border-0"
              allowFullScreen
              scrolling="no"
              allow="autoplay; encrypted-media; picture-in-picture"
              onLoad={() => setPlayerLoading(false)}
            />
          )}
        </div>

        {/* Unified Control & Action Strip */}
        <div className="mt-3 rounded-2xl border border-border/60 bg-card/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <ServerSelector currentServer={server} onSelectServer={setServer} size="sm" />
            <span className="text-xs text-muted-foreground hidden md:inline">
              Video error atau lambat? Coba ganti server
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <>
                <Button
                  type="button"
                  variant={isFavorite ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => toggleFavorite.mutate()}
                  className={cn(
                    'h-9 rounded-xl px-3.5 text-xs font-medium gap-1.5',
                    isFavorite &&
                      'border-rose-500/40 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20'
                  )}
                >
                  <Heart className={cn('h-3.5 w-3.5', isFavorite && 'fill-current')} />
                  <span>Favorit</span>
                </Button>

                <Button
                  type="button"
                  variant={isInWatchlist ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => toggleWatchlist.mutate()}
                  className={cn(
                    'h-9 rounded-xl px-3.5 text-xs font-medium gap-1.5',
                    isInWatchlist &&
                      'border-primary/40 bg-primary/10 text-primary hover:bg-primary/20'
                  )}
                >
                  <Bookmark className={cn('h-3.5 w-3.5', isInWatchlist && 'fill-current')} />
                  <span>{isInWatchlist ? 'Di Watchlist' : 'Watchlist'}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCollectionDialogMounted(true);
                    setCollectionDialogOpen(true);
                  }}
                  className="h-9 rounded-xl px-3.5 text-xs font-medium gap-1.5"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-primary" />
                  <span>Koleksi</span>
                </Button>

                {collectionDialogMounted && (
                  <Suspense fallback={null}>
                    <LazyAddToCollectionDialog
                      mediaId={mediaId}
                      mediaType={validType as 'movie' | 'tv'}
                      posterPath={details?.poster_path}
                      title={validType === 'movie' ? details?.title : details?.name}
                      overview={details?.overview}
                      voteAverage={details?.vote_average}
                      releaseDate={validType === 'movie' ? details?.release_date : undefined}
                      firstAirDate={validType === 'tv' ? details?.first_air_date : undefined}
                      open={collectionDialogOpen}
                      onOpenChange={setCollectionDialogOpen}
                      hideTrigger
                    />
                  </Suspense>
                )}
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAuthRedirect}
                className="h-9 rounded-xl px-3.5 text-xs font-medium gap-1.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk untuk Simpan</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className={cn(
                'h-9 rounded-xl px-3.5 text-xs font-medium gap-1.5',
                copiedLink && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              )}
            >
              {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copiedLink ? 'Tersalin' : 'Bagikan'}</span>
            </Button>

            <ImdbButton
              imdbId={imdbId}
              title={mediaTitle}
              className="h-9 px-3.5 text-xs font-medium"
            />
          </div>
        </div>

        {/* Editorial Info Block */}
        <section className="mt-6 rounded-2xl border border-border/60 bg-card/50 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-[180px_1fr] gap-6">
          {detailsLoading ? (
            <>
              <Skeleton className="hidden md:block aspect-[2/3] w-full rounded-xl" />
              <div className="space-y-3 py-1">
                <Skeleton className="h-8 w-2/3 rounded-lg" />
                <Skeleton className="h-5 w-1/3 rounded-lg" />
                <div className="flex gap-2 pt-1">
                  <Skeleton className="h-6 w-16 rounded-lg" />
                  <Skeleton className="h-6 w-20 rounded-lg" />
                  <Skeleton className="h-6 w-14 rounded-lg" />
                </div>
                <Skeleton className="h-20 w-full max-w-3xl rounded-lg" />
              </div>
            </>
          ) : (
            <>
          <div className="hidden md:block">
            <div className="aspect-[2/3] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border/40">
              {details?.poster_path ? (
                <img
                  src={getImageUrl(details.poster_path, 'w342')}
                  alt={mediaTitle}
                  width={180}
                  height={270}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                  <Film className="h-8 w-8" />
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
                {mediaTitle}
              </h1>

              {/* Clean Inline Metadata */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
                {ratingText && (
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {ratingText}
                    <span className="text-xs font-normal text-muted-foreground">/10</span>
                  </span>
                )}
                {releaseYear && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {releaseYear}
                  </span>
                )}
                {runtimeText && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {runtimeText}
                  </span>
                )}
              </div>

              {/* Genres */}
              {genres.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {genres.map((genre) => (
                    <Badge
                      key={genre.id}
                      variant="secondary"
                      className="rounded-lg px-2.5 py-0.5 text-xs font-medium"
                    >
                      {genre.name}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Director (Movie Only) */}
              {validType === 'movie' && directors.length > 0 && (
                <DirectorCredit directors={directors} className="pt-1" />
              )}
            </div>

            {/* Synopsis */}
            {overviewText && (
              <div className="space-y-1.5 max-w-3xl">
                <p
                  className={cn(
                    'text-sm sm:text-[15px] leading-relaxed text-muted-foreground',
                    !showFullOverview && isLongOverview && 'line-clamp-4'
                  )}
                >
                  {overviewText}
                </p>
                {isLongOverview && (
                  <button
                    type="button"
                    onClick={() => setShowFullOverview((prev) => !prev)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {showFullOverview ? 'Ringkas' : 'Selengkapnya'}
                  </button>
                )}
              </div>
            )}

            {/* Cast Strip (Movie Only — zero extra API request) */}
            {castList.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pemeran Utama
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
                  {castList.map((actor) => (
                    <div
                      key={actor.id}
                      className="flex items-center gap-2.5 shrink-0 rounded-xl border border-border/50 bg-background/50 pr-3 p-1.5"
                    >
                      <div className="h-9 w-9 rounded-full overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                        {actor.profile_path ? (
                          <img
                            src={getImageUrl(actor.profile_path, 'w185')}
                            alt={actor.name}
                            width={36}
                            height={36}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-bold text-muted-foreground">
                            {(actor.name?.[0] || '?').toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 max-w-[130px]">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {actor.name}
                        </p>
                        {actor.character && (
                          <p className="text-[11px] text-muted-foreground truncate">
                            {actor.character}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
            </>
          )}
        </section>

        {/* TV Episodes & Progress Tracker */}
        {validType === 'tv' && !detailsLoading && (
          <section className="mt-8 space-y-5">
            {user && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-card/60 rounded-2xl border border-border/60">
                <div className="flex items-center gap-3">
                  <Bookmark className="h-5 w-5 text-primary shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm">Progres Menonton</span>
                    {watchedEpisode && (
                      <span className="text-xs text-muted-foreground">
                        Terakhir ditonton: S{watchedEpisode.season_number} E
                        {watchedEpisode.episode_number}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  onClick={() => markAsWatched.mutate()}
                  size="sm"
                  className="gap-2 rounded-xl"
                >
                  <CheckCircle className="h-4 w-4" />
                  Tandai S{selectedSeason}:E{selectedEpisode} Selesai
                </Button>
              </div>
            )}

            <div className="bg-card/50 border border-border/60 rounded-2xl p-4 sm:p-5">
              <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
                <LazyEpisodeSelector
                  seasons={
                    details?.seasons?.length > 0
                      ? details.seasons
                      : Array.from({ length: details?.number_of_seasons || 0 }, (_, i) => ({
                          id: i,
                          name: `Season ${i + 1}`,
                          season_number: i + 1,
                          episode_count: 0,
                          poster_path: '',
                          overview: '',
                          air_date: '',
                          vote_average: 0,
                        }))
                  }
                  selectedSeason={selectedSeason}
                  onSeasonChange={setSelectedSeason}
                  episodes={seasonDetails?.episodes || []}
                  selectedEpisode={selectedEpisode}
                  onEpisodeChange={setSelectedEpisode}
                  isLoading={seasonLoading}
                />
              </Suspense>
            </div>
          </section>
        )}

        {/* Recommendations (deferred until near viewport) */}
        <div ref={recsRef}>
          {!recommendationsLoading && recommendations && recommendations.length > 0 && (
            <section
              className="mt-10 space-y-4"
              style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 340px' }}
            >
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Mungkin Kamu Suka</h2>
              <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                {recommendations.slice(0, 15).map((item: TMDBMediaItem) => (
                  <div key={item.id} className="w-[180px] sm:w-[200px] flex-shrink-0">
                    <MovieCard
                      id={Number(item.id)}
                      title={item.title || item.name || ''}
                      posterPath={item.poster_path || ''}
                      overview={item.overview || ''}
                      mediaType={validType as 'movie' | 'tv'}
                      voteAverage={item.vote_average}
                      releaseDate={item.release_date || item.first_air_date}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Watch;
