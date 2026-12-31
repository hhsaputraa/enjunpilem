import { supabase } from '@/integrations/supabase/client';
import {
  discoverMedia,
  getAiringTodayTVShows,
  getCollectionBySlug,
  getListById,
  getNowPlayingMovies,
  getOnTheAirTVShows,
  getPopularMovies,
  getPopularTVShows,
  getTMDBCollectionById,
  getTopRatedMovies,
  getTopRatedTVShows,
  getTrendingByType,
  getUpcomingMovies,
} from '@/services/tmdb';
import {
  DiscoverParams,
  PageSection,
  PageSectionItem,
  PageSectionItemInput,
  SectionSourceConfig,
  SourceType,
  TMDBPresetKey,
} from '@/types/cms';
import { TMDBMediaItem } from '@/types/tmdb';

export interface ResolvedMediaItem extends TMDBMediaItem {
  custom_tagline?: string | null;
  custom_badge?: string | null;
}

export interface ResolvedSectionResult {
  items: ResolvedMediaItem[];
  totalPages: number;
}

const normalizeMediaItem = (
  item: TMDBMediaItem,
  fallbackType: 'movie' | 'tv' = 'movie'
): ResolvedMediaItem => {
  const inferredType: 'movie' | 'tv' =
    item.media_type === 'tv' || item.media_type === 'movie'
      ? item.media_type
      : item.first_air_date && !item.release_date
        ? 'tv'
        : fallbackType;

  return {
    ...item,
    id: Number(item.id),
    title: item.title || item.name || 'Tanpa Judul',
    name: item.name || item.title || 'Tanpa Judul',
    poster_path: item.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? null,
    vote_average: typeof item.vote_average === 'number' ? item.vote_average : 0,
    release_date: item.release_date || item.first_air_date || '',
    first_air_date: item.first_air_date || item.release_date || '',
    overview: item.overview || '',
    media_type: inferredType,
  };
};

export const resolveTMDBPreset = async (
  preset: TMDBPresetKey = 'trending_all_day',
  page: number = 1
): Promise<ResolvedSectionResult> => {
  switch (preset) {
    case 'trending_all_day': {
      const res = await getTrendingByType('all', 'day', page);
      return { items: res.items.map((i) => normalizeMediaItem(i)), totalPages: res.totalPages };
    }
    case 'trending_all_week': {
      const res = await getTrendingByType('all', 'week', page);
      return { items: res.items.map((i) => normalizeMediaItem(i)), totalPages: res.totalPages };
    }
    case 'trending_movie_day': {
      const res = await getTrendingByType('movie', 'day', page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'trending_movie_week': {
      const res = await getTrendingByType('movie', 'week', page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'trending_tv_day': {
      const res = await getTrendingByType('tv', 'day', page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    case 'trending_tv_week': {
      const res = await getTrendingByType('tv', 'week', page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    case 'now_playing': {
      const res = await getNowPlayingMovies(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'upcoming_movies': {
      const res = await getUpcomingMovies(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'popular_movies': {
      const res = await getPopularMovies(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'top_rated_movies': {
      const res = await getTopRatedMovies(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'movie')), totalPages: res.totalPages };
    }
    case 'airing_today_tv': {
      const res = await getAiringTodayTVShows(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    case 'on_the_air_tv': {
      const res = await getOnTheAirTVShows(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    case 'popular_tv': {
      const res = await getPopularTVShows(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    case 'top_rated_tv': {
      const res = await getTopRatedTVShows(page);
      return { items: res.items.map((i) => normalizeMediaItem(i, 'tv')), totalPages: res.totalPages };
    }
    default: {
      const res = await getTrendingByType('all', 'day', page);
      return { items: res.items.map((i) => normalizeMediaItem(i)), totalPages: res.totalPages };
    }
  }
};

export const extractDiscoverParams = (config: SectionSourceConfig): DiscoverParams => ({
  media_type: config.media_type === 'tv' ? 'tv' : 'movie',
  with_genres: Array.isArray(config.with_genres) ? config.with_genres : undefined,
  without_genres: Array.isArray(config.without_genres) ? config.without_genres : undefined,
  with_original_language: config.with_original_language || undefined,
  with_networks: Array.isArray(config.with_networks) ? config.with_networks : undefined,
  with_companies: Array.isArray(config.with_companies) ? config.with_companies : undefined,
  year_gte: typeof config.year_gte === 'number' ? config.year_gte : undefined,
  year_lte: typeof config.year_lte === 'number' ? config.year_lte : undefined,
  vote_average_gte: typeof config.vote_average_gte === 'number' ? config.vote_average_gte : undefined,
  vote_count_gte: typeof config.vote_count_gte === 'number' ? config.vote_count_gte : undefined,
  sort_by: config.sort_by || 'popularity.desc',
});

const resolveSupabaseCollection = async (
  collectionId: string,
  page: number = 1,
  pageSize: number = 20
): Promise<ResolvedSectionResult> => {
  if (!collectionId) return { items: [], totalPages: 1 };

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await supabase
    .from('collection_items')
    .select('*', { count: 'exact' })
    .eq('collection_id', collectionId)
    .order('sort_order', { ascending: true })
    .range(from, to);

  if (error || !data) {
    return { items: [], totalPages: 1 };
  }

  const items: ResolvedMediaItem[] = data.map((row) => ({
    id: row.media_id,
    title: row.title || row.name || 'Tanpa Judul',
    name: row.name || row.title || 'Tanpa Judul',
    poster_path: row.poster_path,
    backdrop_path: null,
    overview: row.overview || '',
    release_date: row.release_date || row.first_air_date || '',
    first_air_date: row.first_air_date || row.release_date || '',
    vote_average: typeof row.vote_average === 'number' ? row.vote_average : 0,
    media_type: row.media_type === 'tv' ? 'tv' : 'movie',
  }));

  const totalPages = Math.max(1, Math.ceil((count ?? items.length) / pageSize));
  return { items, totalPages };
};

const mapManualItems = (
  manualItems: Array<PageSectionItem | PageSectionItemInput> = []
): ResolvedMediaItem[] => {
  return [...manualItems]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((item) => ({
      id: item.media_id,
      title: item.title || 'Tanpa Judul',
      name: item.title || 'Tanpa Judul',
      poster_path: item.poster_path ?? null,
      backdrop_path: item.backdrop_path ?? null,
      overview: item.overview || '',
      release_date: item.release_date || '',
      first_air_date: item.release_date || '',
      vote_average: typeof item.vote_average === 'number' ? item.vote_average : 0,
      media_type: item.media_type === 'tv' ? 'tv' : 'movie',
      custom_tagline: item.custom_tagline ?? null,
      custom_badge: item.custom_badge ?? null,
    }));
};

/**
 * Resolver generik berbasis config (bisa dipakai di Renderer maupun Live Preview Admin).
 */
export const resolveSourceConfig = async (
  sourceType: SourceType,
  sourceConfig: SectionSourceConfig = {},
  manualItems: Array<PageSectionItem | PageSectionItemInput> = [],
  page: number = 1,
  options?: { applyLimit?: boolean }
): Promise<ResolvedSectionResult> => {
  const applyLimit = options?.applyLimit ?? false;
  let result: ResolvedSectionResult = { items: [], totalPages: 1 };

  try {
    switch (sourceType) {
      case 'tmdb_preset':
        result = await resolveTMDBPreset(sourceConfig.preset || 'trending_all_day', page);
        break;

      case 'tmdb_discover': {
        const params = extractDiscoverParams(sourceConfig);
        const res = await discoverMedia(params, page);
        result = {
          items: res.items.map((i) => normalizeMediaItem(i, params.media_type)),
          totalPages: res.totalPages,
        };
        break;
      }

      case 'tmdb_list': {
        if (sourceConfig.list_id) {
          const res = await getListById(sourceConfig.list_id, page);
          result = {
            items: res.items.map((i) => normalizeMediaItem(i)),
            totalPages: res.totalPages || 1,
          };
        } else if (sourceConfig.list_slug) {
          const res = await getCollectionBySlug(sourceConfig.list_slug, page);
          result = {
            items: res.items.map((i) => normalizeMediaItem(i)),
            totalPages: res.totalPages || 1,
          };
        }
        break;
      }

      case 'tmdb_collection': {
        const colId = Number(sourceConfig.collection_id);
        if (colId > 0) {
          const res = await getTMDBCollectionById(colId);
          result = {
            items: res.items.map((i) => normalizeMediaItem(i, 'movie')),
            totalPages: 1,
          };
        }
        break;
      }

      case 'supabase_collection': {
        if (sourceConfig.supabase_collection_id) {
          result = await resolveSupabaseCollection(sourceConfig.supabase_collection_id, page);
        }
        break;
      }

      case 'manual_curated': {
        result = {
          items: mapManualItems(manualItems),
          totalPages: 1,
        };
        break;
      }

      default:
        result = { items: [], totalPages: 1 };
    }
  } catch (error) {
    console.error('[SectionResolver] Failed to resolve source:', sourceType, error);
    return { items: [], totalPages: 1 };
  }

  // Filter out broken entries without ID or poster/backdrop so rows look crisp
  const cleaned = result.items.filter(
    (item) => item && item.id && (item.poster_path || item.backdrop_path)
  );

  const maxItems =
    applyLimit && typeof sourceConfig.max_items === 'number' && sourceConfig.max_items > 0
      ? sourceConfig.max_items
      : undefined;

  return {
    items: maxItems ? cleaned.slice(0, maxItems) : cleaned,
    totalPages: Math.max(1, result.totalPages),
  };
};

export const resolveSectionItems = async (
  section: PageSection,
  page: number = 1,
  options?: { applyLimit?: boolean }
): Promise<ResolvedSectionResult> => {
  return resolveSourceConfig(
    section.source_type,
    section.source_config,
    section.page_section_items || [],
    page,
    options
  );
};
