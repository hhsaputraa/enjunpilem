
import axios from 'axios';
import { tmdbConfig } from '@/config/env';
import { TMDBGenre, TMDBList, TMDBMediaItem } from '@/types/tmdb';
import { DiscoverParams } from '@/types/cms';
import { supabase } from '@/integrations/supabase/client';
import { extractDirectedMovies } from '@/utils/director';

// Use environment configuration
const API_KEY = tmdbConfig.apiKey;
const BASE_URL = tmdbConfig.baseUrl;
const ACCOUNT_ID = tmdbConfig.accountId;
const SESSION_ID = tmdbConfig.sessionId;
const ACCESS_TOKEN = tmdbConfig.accessToken;
const V4_BASE_URL = 'https://api.themoviedb.org/3';

// Cache for account lists & in-flight promises to avoid duplicate parallel calls
let accountListsCache: TMDBList[] | null = null;
let accountListsPromise: Promise<TMDBList[]> | null = null;

const genericCache = new Map<string, Promise<any>>();

const fetchWithCache = <T>(cacheKey: string, fetcher: () => Promise<T>): Promise<T> => {
  if (genericCache.has(cacheKey)) {
    return genericCache.get(cacheKey)!;
  }
  const promise = fetcher().catch(err => {
    genericCache.delete(cacheKey);
    throw err;
  });
  genericCache.set(cacheKey, promise);
  return promise;
};

const slugify = (str: string) =>
  str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const getAccountLists = async (): Promise<TMDBList[]> => {
  if (accountListsCache) return accountListsCache;
  if (accountListsPromise) return accountListsPromise;

  accountListsPromise = (async () => {
    try {
      if (ACCESS_TOKEN) {
        const response = await axios.get(
          `${V4_BASE_URL}/account/${ACCOUNT_ID}/lists`,
          {
            headers: {
              Authorization: `Bearer ${ACCESS_TOKEN}`,
              'Content-Type': 'application/json;charset=utf-8',
            },
          }
        );
        accountListsCache = response.data.results || response.data.items || [];
      } else if (SESSION_ID) {
        const response = await axios.get(
          `${BASE_URL}/account/${ACCOUNT_ID}/lists`,
          {
            params: {
              api_key: API_KEY,
              session_id: SESSION_ID,
            },
          }
        );
        accountListsCache = response.data.results || response.data.items || [];
      } else {
        throw new Error('TMDB session ID or access token must be provided');
      }
    } catch (error) {
      console.error('Error fetching account lists:', error);
      accountListsCache = [];
    } finally {
      accountListsPromise = null;
    }
    return accountListsCache || [];
  })();

  return accountListsPromise;
};

const findListBySlug = async (slug: string): Promise<TMDBList | undefined> => {
  const lists = await getAccountLists();
  return lists.find((list: TMDBList) => list.slug === slug || slugify(list.name) === slug);
};

const listItemsCache = new Map<string, Promise<{ items: TMDBMediaItem[]; totalPages: number }>>();

const fetchListItems = (listId: string | number, page = 1) => {
  const cacheKey = `list_${listId}_${page}`;
  if (listItemsCache.has(cacheKey)) {
    return listItemsCache.get(cacheKey)!;
  }

  const promise = (async () => {
    try {
      if (ACCESS_TOKEN) {
        const response = await axios.get(`${V4_BASE_URL}/list/${listId}`, {
          headers: {
            Authorization: `Bearer ${ACCESS_TOKEN}`,
            'Content-Type': 'application/json;charset=utf-8',
          },
          params: { page },
        });
        return {
          items: response.data.results || response.data.items || [],
          totalPages: response.data.total_pages || 1,
        };
      }
      const response = await axios.get(`${BASE_URL}/list/${listId}`, {
        params: { api_key: API_KEY, page },
      });
      return {
        items: response.data.items || response.data.results || [],
        totalPages: response.data.total_pages || 1,
      };
    } catch (error) {
      console.error('Error fetching list items:', error);
      listItemsCache.delete(cacheKey);
      return { items: [], totalPages: 0 };
    }
  })();

  listItemsCache.set(cacheKey, promise);
  return promise;
};

export const getTrending = (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`trending_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/trending/all/day?api_key=${API_KEY}&page=${page}`);
    return { items: response.data.results, totalPages: response.data.total_pages };
  });
};

export const getPopularMovies = (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`popular_movies_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/movie/popular?api_key=${API_KEY}&page=${page}`);
    return { items: response.data.results, totalPages: response.data.total_pages };
  });
};

export const getPopularTVShows = (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`popular_tv_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/tv/popular?api_key=${API_KEY}&page=${page}`);
    return { items: response.data.results, totalPages: response.data.total_pages };
  });
};

export const getTopRatedMovies = (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`top_rated_movies_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/movie/top_rated?api_key=${API_KEY}&page=${page}`);
    return { items: response.data.results, totalPages: response.data.total_pages };
  });
};

const detailsCache = new Map<string, Promise<any>>();

export const getMovieDetails = (id: string) => {
  const cacheKey = `movie_${id}`;
  if (!detailsCache.has(cacheKey)) {
    const promise = axios.get(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&append_to_response=credits,external_ids`)
      .then(res => res.data)
      .catch(err => {
        detailsCache.delete(cacheKey);
        throw err;
      });
    detailsCache.set(cacheKey, promise);
  }
  return detailsCache.get(cacheKey)!;
};

export const getTVDetails = (id: string) => {
  const cacheKey = `tv_${id}`;
  if (!detailsCache.has(cacheKey)) {
    const promise = axios.get(`${BASE_URL}/tv/${id}?api_key=${API_KEY}&append_to_response=external_ids`)
      .then(res => res.data)
      .catch(err => {
        detailsCache.delete(cacheKey);
        throw err;
      });
    detailsCache.set(cacheKey, promise);
  }
  return detailsCache.get(cacheKey)!;
};

export const getTVSeasonDetails = async (id: string, seasonNumber: number) => {
  const response = await axios.get(
    `${BASE_URL}/tv/${id}/season/${seasonNumber}?api_key=${API_KEY}`
  );
  return response.data;
};

export const searchContent = async (query: string) => {
  const response = await axios.get(
    `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}`
  );
  return response.data.results;
};

export { getImageUrl, getResponsiveImageUrl } from '@/utils/tmdbImage';

// Merge /similar + /recommendations, dedupe, prioritize /similar (genre/keyword based),
// and filter out low-quality entries (no poster, very low vote_count).
const mergeAndFilterRelated = (similar: TMDBMediaItem[] = [], recommended: TMDBMediaItem[] = []) => {
  const seen = new Set<number | string>();
  const merged: TMDBMediaItem[] = [];

  const pushIfGood = (item: TMDBMediaItem) => {
    if (!item || !item.id || seen.has(item.id)) return;
    if (!item.poster_path) return; // buang yang tanpa poster
    if ((item.vote_count ?? 0) < 50) return; // buang yang vote_count terlalu rendah
    seen.add(item.id);
    merged.push(item);
  };

  similar.forEach(pushIfGood);
  recommended.forEach(pushIfGood);

  // Sort by vote_average desc sebagai tiebreaker biar yang bagus naik
  return merged.sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));
};

export const getMovieRecommendations = (id: string): Promise<TMDBMediaItem[]> => {
  return fetchWithCache(`movie_recs_${id}`, async () => {
    try {
      const [similarRes, recRes] = await Promise.all([
        axios.get(`${BASE_URL}/movie/${id}/similar?api_key=${API_KEY}`),
        axios.get(`${BASE_URL}/movie/${id}/recommendations?api_key=${API_KEY}`),
      ]);
      return mergeAndFilterRelated(similarRes.data.results, recRes.data.results);
    } catch (error) {
      console.error('Error fetching movie related:', error);
      return [];
    }
  });
};

export const getTVRecommendations = (id: string): Promise<TMDBMediaItem[]> => {
  return fetchWithCache(`tv_recs_${id}`, async () => {
    try {
      const [similarRes, recRes] = await Promise.all([
        axios.get(`${BASE_URL}/tv/${id}/similar?api_key=${API_KEY}`),
        axios.get(`${BASE_URL}/tv/${id}/recommendations?api_key=${API_KEY}`),
      ]);
      return mergeAndFilterRelated(similarRes.data.results, recRes.data.results);
    } catch (error) {
      console.error('Error fetching TV related:', error);
      return [];
    }
  });
};

export const getMovieCredits = async (id: string) => {
  const response = await axios.get(`${BASE_URL}/movie/${id}/credits?api_key=${API_KEY}`);
  return response.data;
};

export const getTVCredits = async (id: string) => {
  const response = await axios.get(`${BASE_URL}/tv/${id}/credits?api_key=${API_KEY}`);
  return response.data;
};

export const getMoviesByDirector = (directorId: string | number): Promise<TMDBMediaItem[]> => {
  const safeId = encodeURIComponent(String(directorId));
  return fetchWithCache(`director_movies_${safeId}`, async () => {
    const response = await axios.get(
      `${BASE_URL}/person/${safeId}/movie_credits?api_key=${API_KEY}`
    );
    return extractDirectedMovies(response.data?.crew);
  });
};

export const getPersonName = (personId: string | number): Promise<string | null> => {
  const safeId = encodeURIComponent(String(personId));
  return fetchWithCache(`person_name_${safeId}`, async () => {
    const response = await axios.get(`${BASE_URL}/person/${safeId}?api_key=${API_KEY}`);
    const name = typeof response.data?.name === 'string' ? response.data.name.trim() : '';
    return name || null;
  });
};

export const getNowPlayingMovies = async (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  const response = await axios.get(`${BASE_URL}/movie/now_playing?api_key=${API_KEY}&page=${page}`);
  return { items: response.data.results, totalPages: response.data.total_pages };
};

export const getTopRatedTVShows = async (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  const response = await axios.get(`${BASE_URL}/tv/top_rated?api_key=${API_KEY}&page=${page}`);
  return { items: response.data.results, totalPages: response.data.total_pages };
};

export const getAiringTodayTVShows = async (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  const response = await axios.get(`${BASE_URL}/tv/airing_today?api_key=${API_KEY}&page=${page}`);
  return { items: response.data.results, totalPages: response.data.total_pages };
};

export const getEnjunTop = async () => {
  const list = await findListBySlug('top-4');
  if (!list) return [];
  const { items } = await fetchListItems(list.id);
  return items;
};

export const getEnjunChoice = async (page: number = 1): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  const list = await findListBySlug('enjun-choice');
  if (!list) return { items: [], totalPages: 0 };
  return fetchListItems(list.id, page);
};

export const getIndiaAca = async () => {
  const list = await findListBySlug('india-aca-aca');
  if (!list) return [];
  const { items } = await fetchListItems(list.id);
  return items;
};
export const getOscarWon = async () => {
  const list = await findListBySlug('oscar-won');
  if (!list) return [];
  const { items } = await fetchListItems(list.id);
  return items;
};

export const get250LetterBox = async () => {
  const list = await findListBySlug('250-letterbox');
  if (!list) return [];
  const { items } = await fetchListItems(list.id);
  return items;
}

// Version with pagination support
export const get250LetterBoxPaginated = async (page: number = 1) => {
  const list = await findListBySlug('250-letterbox');
  if (!list) return { items: [], totalPages: 0 };
  return fetchListItems(list.id, page);
}

export const getOscarWonPaginated = async (page: number = 1) => {
  const list = await findListBySlug('oscar-won');
  if (!list) return { items: [], totalPages: 0 };
  return fetchListItems(list.id, page);

}

// ✅ GENERIC FUNCTION - Otomatis untuk semua koleksi baru!
export const getCollectionBySlug = async (slug: string, page: number = 1) => {
  const list = await findListBySlug(slug);
  if (!list) return { items: [], totalPages: 0 };
  return fetchListItems(list.id, page);
}

// Helper function untuk non-paginated (untuk preview di home)
export const getCollectionBySlugPreview = async (slug: string) => {
  const list = await findListBySlug(slug);
  if (!list) return [];
  const { items } = await fetchListItems(list.id, 1);
  return items;
}

export const getDiscoverMovies = async (genreId?: string, page: number = 1) => {
  const genreParam = genreId ? `&with_genres=${genreId}` : '';
  const response = await axios.get(`${BASE_URL}/discover/movie?api_key=${API_KEY}&page=${page}${genreParam}&sort_by=popularity.desc`);
  return { items: response.data.results, totalPages: response.data.total_pages };
};

export const getDiscoverTV = async (genreId?: string, page: number = 1) => {
  const genreParam = genreId ? `&with_genres=${genreId}` : '';
  const response = await axios.get(`${BASE_URL}/discover/tv?api_key=${API_KEY}&page=${page}${genreParam}&sort_by=popularity.desc`);
  return { items: response.data.results, totalPages: response.data.total_pages };
};

export const getHarryPotterCollection = async () => {
  const response = await axios.get(`${BASE_URL}/collection/1241?api_key=${API_KEY}`);
  return response.data.parts;
};

// ============================================================================
// Extended TMDB endpoints for Dynamic CMS & Multi-Source Content Engine
// ============================================================================

export const getTrendingByType = (
  mediaType: 'all' | 'movie' | 'tv' = 'all',
  timeWindow: 'day' | 'week' = 'week',
  page: number = 1
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`trending_${mediaType}_${timeWindow}_${page}`, async () => {
    const response = await axios.get(
      `${BASE_URL}/trending/${mediaType}/${timeWindow}?api_key=${API_KEY}&page=${page}`
    );
    const results: TMDBMediaItem[] = (response.data.results || []).map((item: TMDBMediaItem) => ({
      ...item,
      media_type: item.media_type || (mediaType === 'all' ? (item.first_air_date ? 'tv' : 'movie') : mediaType),
    }));
    return { items: results, totalPages: response.data.total_pages || 1 };
  });
};

export const getUpcomingMovies = (
  page: number = 1
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`upcoming_movies_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/movie/upcoming?api_key=${API_KEY}&page=${page}`);
    const results: TMDBMediaItem[] = (response.data.results || []).map((item: TMDBMediaItem) => ({
      ...item,
      media_type: 'movie',
    }));
    return { items: results, totalPages: response.data.total_pages || 1 };
  });
};

export const getOnTheAirTVShows = (
  page: number = 1
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`on_the_air_tv_${page}`, async () => {
    const response = await axios.get(`${BASE_URL}/tv/on_the_air?api_key=${API_KEY}&page=${page}`);
    const results: TMDBMediaItem[] = (response.data.results || []).map((item: TMDBMediaItem) => ({
      ...item,
      media_type: 'tv',
    }));
    return { items: results, totalPages: response.data.total_pages || 1 };
  });
};

export const discoverMedia = (
  params: DiscoverParams,
  page: number = 1
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  const mediaType = params.media_type === 'tv' ? 'tv' : 'movie';
  const queryParams: Record<string, string | number | boolean> = {
    api_key: API_KEY,
    page,
    include_adult: false,
    sort_by: params.sort_by || 'popularity.desc',
  };

  if (params.with_genres && params.with_genres.length > 0) {
    queryParams.with_genres = params.with_genres.join(',');
  }
  if (params.without_genres && params.without_genres.length > 0) {
    queryParams.without_genres = params.without_genres.join(',');
  }
  if (params.with_original_language) {
    queryParams.with_original_language = params.with_original_language;
  }
  if (mediaType === 'tv' && params.with_networks && params.with_networks.length > 0) {
    queryParams.with_networks = params.with_networks.join('|');
  }
  if (params.with_companies && params.with_companies.length > 0) {
    queryParams.with_companies = params.with_companies.join('|');
  }
  if (typeof params.vote_average_gte === 'number' && params.vote_average_gte > 0) {
    queryParams['vote_average.gte'] = params.vote_average_gte;
  }
  if (typeof params.vote_count_gte === 'number' && params.vote_count_gte > 0) {
    queryParams['vote_count.gte'] = params.vote_count_gte;
  }
  if (typeof params.year_gte === 'number' && params.year_gte > 1900) {
    const dateKey = mediaType === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte';
    queryParams[dateKey] = `${params.year_gte}-01-01`;
  }
  if (typeof params.year_lte === 'number' && params.year_lte > 1900) {
    const dateKey = mediaType === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte';
    queryParams[dateKey] = `${params.year_lte}-12-31`;
  }

  const cacheKey = `discover_${mediaType}_${JSON.stringify(queryParams)}`;
  return fetchWithCache(cacheKey, async () => {
    const response = await axios.get(`${BASE_URL}/discover/${mediaType}`, {
      params: queryParams,
    });
    const results: TMDBMediaItem[] = (response.data.results || []).map((item: TMDBMediaItem) => ({
      ...item,
      media_type: mediaType,
    }));
    return {
      items: results,
      totalPages: Math.min(response.data.total_pages || 1, 500),
    };
  });
};

export const getGenres = (mediaType: 'movie' | 'tv'): Promise<TMDBGenre[]> => {
  return fetchWithCache(`genres_${mediaType}`, async () => {
    const response = await axios.get(`${BASE_URL}/genre/${mediaType}/list`, {
      params: { api_key: API_KEY },
    });
    return (response.data.genres || []) as TMDBGenre[];
  });
};

export const getTMDBCollectionById = (
  collectionId: number
): Promise<{ name: string; overview: string; items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchWithCache(`collection_${collectionId}`, async () => {
    const response = await axios.get(`${BASE_URL}/collection/${collectionId}`, {
      params: { api_key: API_KEY },
    });
    const parts: TMDBMediaItem[] = (response.data.parts || []).map((part: TMDBMediaItem) => ({
      ...part,
      media_type: 'movie',
    }));
    // Sort chronologically so franchises read nicely
    parts.sort((a, b) => {
      const da = a.release_date || '9999-99-99';
      const db = b.release_date || '9999-99-99';
      return da.localeCompare(db);
    });
    return {
      name: response.data.name || 'Collection',
      overview: response.data.overview || '',
      items: parts,
      totalPages: 1,
    };
  });
};

export interface TMDBCollectionSearchResult {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview?: string;
}

export const searchTMDBCollections = async (
  query: string
): Promise<TMDBCollectionSearchResult[]> => {
  if (!query.trim()) return [];
  const response = await axios.get(`${BASE_URL}/search/collection`, {
    params: {
      api_key: API_KEY,
      query: query.trim(),
    },
  });
  return (response.data.results || []) as TMDBCollectionSearchResult[];
};

export const getListById = (
  listId: string | number,
  page: number = 1
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> => {
  return fetchListItems(listId, page);
};

// Define the type for watched episodes
interface WatchedEpisode {
  id: string;
  user_id: string;
  tv_id: number;
  tv_name: string;
  season_number: number;
  episode_number: number;
  created_at: string;
  updated_at: string;
}

export const getWatchedEpisodes = async (tvId: string): Promise<WatchedEpisode | null> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session?.session?.user) return null;
  
  const { data, error } = await supabase
    .from('watched_episodes')
    .select('*')
    .eq('tv_id', parseInt(tvId))
    .eq('user_id', session.session.user.id)
    .single();
  
  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching watched episodes:', error);
  }
  
  return data as WatchedEpisode | null;
};

export const updateWatchedEpisode = async (
  tvId: string, 
  seasonNumber: number, 
  episodeNumber: number, 
  tvName: string
): Promise<WatchedEpisode | null> => {
  const { data: session } = await supabase.auth.getSession();
  if (!session?.session?.user) return null;

  const { data, error } = await supabase
    .from('watched_episodes')
    .upsert({
      user_id: session.session.user.id,
      tv_id: parseInt(tvId),
      tv_name: tvName,
      season_number: seasonNumber,
      episode_number: episodeNumber,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id,tv_id'
    })
    .select()
    .single();

  if (error) console.error('Error updating watched episode:', error);
  return data as WatchedEpisode | null;
};