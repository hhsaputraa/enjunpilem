export type PageKey = 'home' | 'movies' | 'tv';

export type LayoutType =
  | 'hero'
  | 'poster_row'
  | 'ranked_top10'
  | 'backdrop_row'
  | 'featured_spotlight'
  | 'bento_showcase'
  | 'quick_chips';

export type SourceType =
  | 'tmdb_preset'
  | 'tmdb_discover'
  | 'tmdb_list'
  | 'tmdb_collection'
  | 'supabase_collection'
  | 'manual_curated';

export type VisibleOn = 'all' | 'desktop' | 'mobile';

export type AccentColor =
  | 'primary'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'cyan'
  | 'violet'
  | 'emerald'
  | 'blue';

export type TMDBPresetKey =
  | 'trending_all_day'
  | 'trending_all_week'
  | 'trending_movie_day'
  | 'trending_movie_week'
  | 'trending_tv_day'
  | 'trending_tv_week'
  | 'now_playing'
  | 'upcoming_movies'
  | 'popular_movies'
  | 'top_rated_movies'
  | 'airing_today_tv'
  | 'on_the_air_tv'
  | 'popular_tv'
  | 'top_rated_tv';

export interface DiscoverParams {
  media_type: 'movie' | 'tv';
  with_genres?: number[];
  without_genres?: number[];
  with_original_language?: string;
  with_networks?: number[];
  with_companies?: number[];
  year_gte?: number;
  year_lte?: number;
  vote_average_gte?: number;
  vote_count_gte?: number;
  sort_by?:
    | 'popularity.desc'
    | 'vote_average.desc'
    | 'primary_release_date.desc'
    | 'first_air_date.desc'
    | 'revenue.desc';
}

export interface QuickChipItem {
  label: string;
  slug?: string;
  icon?: string;
  params: DiscoverParams;
}

export interface SectionSourceConfig {
  // tmdb_preset
  preset?: TMDBPresetKey;
  // tmdb_discover
  media_type?: 'movie' | 'tv';
  with_genres?: number[];
  without_genres?: number[];
  with_original_language?: string;
  with_networks?: number[];
  with_companies?: number[];
  year_gte?: number;
  year_lte?: number;
  vote_average_gte?: number;
  vote_count_gte?: number;
  sort_by?: DiscoverParams['sort_by'];
  // quick_chips
  chips?: QuickChipItem[];
  // tmdb_list
  list_slug?: string;
  list_id?: string | number;
  // tmdb_collection
  collection_id?: number;
  // supabase_collection
  supabase_collection_id?: string;
  // common
  max_items?: number;
}

export interface PageSectionItem {
  id: string;
  section_id: string;
  media_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string | null;
  release_date: string | null;
  vote_average: number | null;
  custom_tagline: string | null;
  custom_badge: string | null;
  sort_order: number;
  created_at?: string;
}

export interface PageSection {
  id: string;
  page_key: PageKey;
  slug: string;
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  icon: string;
  accent_color: AccentColor | string;
  layout_type: LayoutType;
  source_type: SourceType;
  source_config: SectionSourceConfig;
  sort_order: number;
  is_active: boolean;
  show_view_all: boolean;
  visible_on: VisibleOn;
  schedule_start: string | null;
  schedule_end: string | null;
  created_at?: string;
  updated_at?: string;
  page_section_items?: PageSectionItem[];
}

export type PageSectionInput = Omit<
  PageSection,
  'id' | 'created_at' | 'updated_at' | 'page_section_items'
>;

export type PageSectionItemInput = Omit<PageSectionItem, 'id' | 'section_id' | 'created_at'>;

export interface SectionTemplate {
  id: string;
  name: string;
  description: string;
  category: 'Trending' | 'Genre' | 'Regional' | 'Studio & Network' | 'Kurasi';
  recommendedPages: PageKey[];
  data: Omit<PageSectionInput, 'page_key' | 'slug' | 'sort_order'> & { slugBase: string };
}
