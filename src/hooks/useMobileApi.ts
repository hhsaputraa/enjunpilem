import { useQuery } from '@tanstack/react-query';
import { TMDBMediaItem } from '@/types/tmdb';
import {
  getTrending,
  getPopularMovies,
  getPopularTVShows,
  getTopRatedMovies,
  getTopRatedTVShows,
  getNowPlayingMovies,

  getMovieDetails,
  getTVDetails,
  getTVSeasonDetails,
  getMovieCredits,
  getTVCredits,
  getMoviesByDirector,
  getPersonName,
  getMovieRecommendations,
  getTVRecommendations,
  searchContent,
  getImageUrl,
  getResponsiveImageUrl,
  getDiscoverMovies,
  getDiscoverTV,
} from '@/services/tmdb';

// Hook for trending content (hero slider)
export const useTrending = () => {
  return useQuery({
    queryKey: ['trending'],
    queryFn: () => getTrending(1),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook for popular movies
export const usePopularMovies = () => {
  return useQuery({
    queryKey: ['popular-movies'],
    queryFn: () => getPopularMovies(1),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Hook for popular TV shows
export const usePopularTVShows = () => {
  return useQuery({
    queryKey: ['popular-tv'],
    queryFn: () => getPopularTVShows(1),
    staleTime: 10 * 60 * 1000,
  });
};

// Hook for top rated movies
export const useTopRatedMovies = () => {
  return useQuery({
    queryKey: ['top-rated-movies'],
    queryFn: () => getTopRatedMovies(1),
    staleTime: 30 * 60 * 1000, // 30 minutes
  });
};

// Hook for top rated TV shows
export const useTopRatedTVShows = () => {
  return useQuery({
    queryKey: ['top-rated-tv'],
    queryFn: () => getTopRatedTVShows(1),
    staleTime: 30 * 60 * 1000,
  });
};

// Hook for now playing movies
export const useNowPlayingMovies = () => {
  return useQuery({
    queryKey: ['now-playing'],
    queryFn: () => getNowPlayingMovies(1),
    staleTime: 5 * 60 * 1000,
  });
};

// Hook for movie/TV details
export const useContentDetails = (type: 'movie' | 'tv', id: string) => {
  return useQuery({
    queryKey: ['content-details', type, id],
    queryFn: () => type === 'movie' ? getMovieDetails(id) : getTVDetails(id),
    enabled: !!id,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
};

// Hook for TV season details
export const useTVSeasonDetails = (tvId: string, seasonNumber: number) => {
  return useQuery({
    queryKey: ['tv-season-details', tvId, seasonNumber],
    queryFn: () => getTVSeasonDetails(tvId, seasonNumber),
    enabled: !!tvId && seasonNumber >= 0,
    staleTime: 60 * 60 * 1000, // 1 hour
  });
};

// Hook for movie/TV credits
export const useContentCredits = (type: 'movie' | 'tv', id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['content-credits', type, id],
    queryFn: () => type === 'movie' ? getMovieCredits(id) : getTVCredits(id),
    enabled: !!id && enabled,
    staleTime: 60 * 60 * 1000,
  });
};

// Hook for recommendations
export const useContentRecommendations = (type: 'movie' | 'tv', id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['content-recommendations', type, id],
    queryFn: () => type === 'movie' ? getMovieRecommendations(id) : getTVRecommendations(id),
    enabled: !!id && enabled,
    staleTime: 30 * 60 * 1000,
  });
};

// Hook for search with debounce
export const useSearch = (query: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => searchContent(query),
    enabled: enabled && query.length > 2,
    staleTime: 5 * 60 * 1000,
  });
};

// Hook for movies directed by a specific TMDB person ID
export const useMoviesByDirector = (directorId: string | null) => {
  const isValidId = Boolean(directorId && /^\d+$/.test(directorId));
  return useQuery({
    queryKey: ['director-movies', directorId],
    queryFn: () => getMoviesByDirector(directorId!),
    enabled: isValidId,
    staleTime: 10 * 60 * 1000,
  });
};

// Hook for fallback director/person name lookup
export const usePersonName = (personId: string | null, enabled: boolean) => {
  const isValidId = Boolean(personId && /^\d+$/.test(personId));
  return useQuery({
    queryKey: ['person-name', personId],
    queryFn: () => getPersonName(personId!),
    enabled: isValidId && enabled,
    staleTime: 60 * 60 * 1000,
  });
};

// Hook for mixed content (movies + TV shows)
export const useMixedContent = () => {
  const trendingQuery = useTrending();
  
  // Defer popularMovies query until trending is loaded to avoid clogging the mobile network pipe
  const popularMoviesQuery = useQuery({
    queryKey: ['popular-movies'],
    queryFn: () => getPopularMovies(1),
    staleTime: 10 * 60 * 1000,
    enabled: !trendingQuery.isLoading, // Only fetch after trending has loaded!
  });

  return {
    trending: {
      data: Array.isArray(trendingQuery.data) ? trendingQuery.data : (trendingQuery.data?.items || []),
      isLoading: trendingQuery.isLoading,
      error: trendingQuery.error,
    },
    popularMovies: {
      data: Array.isArray(popularMoviesQuery.data) ? popularMoviesQuery.data : (popularMoviesQuery.data?.items || []),
      isLoading: popularMoviesQuery.isLoading,
      error: popularMoviesQuery.error,
    },
    isLoading: trendingQuery.isLoading || popularMoviesQuery.isLoading,
    // Pisah: hero hanya butuh trending, jangan blok render karena popular/TV belum selesai
    isHeroLoading: trendingQuery.isLoading,
  };
};

// Utility functions
export const formatContentForMobile = (item: TMDBMediaItem) => {
  return {
    id: item.id.toString(),
    title: item.title || item.name || 'Unknown Title',
    poster: getResponsiveImageUrl(item.poster_path || ''),
    // CRITICAL: Use w500 instead of w780 for faster LCP on mobile
    // w500 is sufficient for 400px hero height and loads ~40% faster
    backdrop: getImageUrl(item.backdrop_path || '', 'w500'),
    rating: item.vote_average,
    year: item.release_date ? new Date(item.release_date).getFullYear().toString() : 
          item.first_air_date ? new Date(item.first_air_date).getFullYear().toString() : '',
    type: item.media_type || (item.title ? 'movie' : 'tv') as 'movie' | 'tv',
    overview: item.overview || '',
    isInWatchlist: false, // Will be updated from Supabase
  };
};

// Transform TMDB data for mobile components
export const transformTMDBData = (data: TMDBMediaItem[]) => {
  return data.map(formatContentForMobile);
};

// Hook for explore page with pagination
export const useExploreContent = (
  type: 'movie' | 'tv' | 'all' = 'all',
  genre?: string,
  sortBy: string = 'popularity',
  page: number = 1
) => {
  const queryKey = ['explore', type, genre, sortBy, page];
  
  return useQuery({
    queryKey,
    queryFn: async () => {
      const fetchMovies = (type === 'movie' || type === 'all')
        ? (genre ? getDiscoverMovies(genre, page) : getPopularMovies(page))
        : Promise.resolve({ items: [], totalPages: 0 });

      const fetchTV = (type === 'tv' || type === 'all')
        ? (genre ? getDiscoverTV(genre, page) : getPopularTVShows(page))
        : Promise.resolve({ items: [], totalPages: 0 });

      const [movies, tvShows] = await Promise.all([fetchMovies, fetchTV]);
      const data = [...(movies.items || []), ...(tvShows.items || [])];

      // Bila mode 'all', ini akan mereturn gabungan movie dan TV yang relevan dengan genre tersebut.
      return transformTMDBData(data);
    },
    staleTime: 10 * 60 * 1000,
  });
};
