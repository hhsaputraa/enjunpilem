import { supabase } from '@/integrations/supabase/client';
import { parseCollectionDescription } from '@/services/collectionUtils';

export interface SharedCollectionItem {
  id?: string;
  media_id?: number;
  media_type: string;
  title: string | null;
  name: string | null;
  poster_path: string | null;
  vote_average: number | null;
  release_date?: string | null;
  first_air_date?: string | null;
  sort_order: number | null;
}

export interface SharedCollectionProfile {
  username: string | null;
  avatar_url: string | null;
}

export interface SharedCollectionRaw {
  id: string;
  name: string;
  description: string | null;
  user_id: string | null;
  created_at: string;
  profiles?: SharedCollectionProfile | SharedCollectionProfile[] | null;
  collection_items?: SharedCollectionItem[] | null;
}

export interface EnrichedSharedCollection {
  id: string;
  name: string;
  description: string | null;
  user_id: string | null;
  created_at: string;
  createdAtMs: number;
  ownerName: string;
  ownerAvatar: string | null;
  itemCount: number;
  movieCount: number;
  tvCount: number;
  avgRating: number | null;
  previewPosters: string[];
  previewTitles: string[];
  allTitles: string[];
  searchIndex: {
    nameLower: string;
    descLower: string;
    ownerLower: string;
    titlesLower: string[];
  };
}

export type SharedCollectionFilter = 'all' | 'movie' | 'tv' | 'top_rated' | 'mine';
export type SharedCollectionSort = 'newest' | 'items_desc' | 'rating_desc' | 'title_asc';

export interface SharedCollectionMatch {
  collection: EnrichedSharedCollection;
  matchedItemTitle: string | null;
}

export interface SharedCollectionsStats {
  totalCollections: number;
  totalItems: number;
  totalCurators: number;
}

export interface FilterSharedCollectionsOptions {
  query: string;
  filter: SharedCollectionFilter;
  sort: SharedCollectionSort;
  curator?: string | null;
  currentUserId?: string | null;
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const resolveProfile = (
  profiles?: SharedCollectionProfile | SharedCollectionProfile[] | null
): SharedCollectionProfile | null => {
  if (!profiles) return null;
  return Array.isArray(profiles) ? profiles[0] ?? null : profiles;
};

const getItemMediaType = (item: SharedCollectionItem): 'movie' | 'tv' => {
  if (item?.media_type === 'tv') return 'tv';
  if (item?.media_type === 'movie') return 'movie';
  return item?.first_air_date && !item?.release_date ? 'tv' : 'movie';
};

const getItemTitle = (item: SharedCollectionItem): string => {
  const raw = item?.title || item?.name || '';
  return raw.trim();
};

export const enrichSharedCollection = (raw: SharedCollectionRaw): EnrichedSharedCollection => {
  const profile = resolveProfile(raw?.profiles);
  const rawItems = Array.isArray(raw?.collection_items) ? raw.collection_items : [];
  const sortedItems =
    rawItems.length > 1
      ? [...rawItems].sort((a, b) => (a?.sort_order ?? 0) - (b?.sort_order ?? 0))
      : rawItems;

  let movieCount = 0;
  let tvCount = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  const previewPosters: string[] = [];
  const allTitles: string[] = [];
  const titlesLower: string[] = [];

  for (const item of sortedItems) {
    if (!item) continue;

    if (getItemMediaType(item) === 'tv') {
      tvCount += 1;
    } else {
      movieCount += 1;
    }

    if (typeof item.vote_average === 'number' && Number.isFinite(item.vote_average) && item.vote_average > 0) {
      ratingSum += item.vote_average;
      ratingCount += 1;
    }

    if (item.poster_path && previewPosters.length < 4) {
      previewPosters.push(item.poster_path);
    }

    const title = getItemTitle(item);
    if (title) {
      allTitles.push(title);
      titlesLower.push(title.toLowerCase());
    }
  }

  const avgRating = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null;
  const name = raw.name?.trim() || 'Koleksi Tanpa Nama';
  const { description: cleanDescription, customCoverPath } = parseCollectionDescription(raw.description);
  const description = cleanDescription || null;
  const orderedPreviewPosters = customCoverPath
    ? [customCoverPath, ...previewPosters.filter((p) => p !== customCoverPath)].slice(0, 4)
    : previewPosters;
  const created_at = raw.created_at || '';
  const createdAtMs = safeTimestamp(created_at);
  const ownerName = profile?.username?.trim() || 'Pengguna';
  const ownerAvatar = profile?.avatar_url || null;

  return {
    id: raw.id,
    name,
    description,
    user_id: raw.user_id ?? null,
    created_at,
    createdAtMs,
    ownerName,
    ownerAvatar,
    itemCount: sortedItems.length,
    movieCount,
    tvCount,
    avgRating,
    previewPosters: orderedPreviewPosters,
    previewTitles: allTitles.slice(0, 4),
    allTitles,
    searchIndex: {
      nameLower: name.toLowerCase(),
      descLower: (description || '').toLowerCase(),
      ownerLower: ownerName.toLowerCase(),
      titlesLower,
    },
  };
};

const safeTimestamp = (isoDate?: string | null): number => {
  if (!isoDate) return 0;
  const ms = Date.parse(isoDate);
  return Number.isNaN(ms) ? 0 : ms;
};

export const filterAndSortSharedCollections = (
  collections: EnrichedSharedCollection[],
  options: FilterSharedCollectionsOptions
): SharedCollectionMatch[] => {
  const { query, filter, sort, curator, currentUserId } = options;
  const normalizedQuery = query.trim().toLowerCase();
  const queryWithoutAt = normalizedQuery.startsWith('@')
    ? normalizedQuery.slice(1)
    : normalizedQuery;
  const normalizedCurator = curator?.trim().toLowerCase() || '';

  const matches: SharedCollectionMatch[] = [];

  for (const collection of collections) {
    const ownerLower = collection.searchIndex?.ownerLower ?? collection.ownerName.toLowerCase();

    // 1. Curator pill filter
    if (normalizedCurator && ownerLower !== normalizedCurator) {
      continue;
    }

    // 2. Quick category filter
    if (filter === 'movie' && collection.movieCount === 0) continue;
    if (filter === 'tv' && collection.tvCount === 0) continue;
    if (filter === 'top_rated' && (collection.avgRating === null || collection.avgRating < 7.5)) {
      continue;
    }
    if (filter === 'mine' && (!currentUserId || collection.user_id !== currentUserId)) {
      continue;
    }

    // 3. Smart search (collection title, description, curator, or nested item title)
    if (!normalizedQuery) {
      matches.push({ collection, matchedItemTitle: null });
      continue;
    }

    const nameLower = collection.searchIndex?.nameLower ?? collection.name.toLowerCase();
    const descLower = collection.searchIndex?.descLower ?? (collection.description || '').toLowerCase();

    const nameHit = nameLower.includes(normalizedQuery);
    const descHit = descLower.includes(normalizedQuery);
    const ownerHit =
      ownerLower.includes(normalizedQuery) ||
      (queryWithoutAt.length > 0 && ownerLower.includes(queryWithoutAt));

    if (nameHit || descHit || ownerHit) {
      matches.push({ collection, matchedItemTitle: null });
      continue;
    }

    const titlesLower = collection.searchIndex?.titlesLower;
    let matchedTitle: string | null = null;
    if (titlesLower) {
      const idx = titlesLower.findIndex((t) => t.includes(normalizedQuery));
      if (idx !== -1) {
        matchedTitle = collection.allTitles[idx] ?? null;
      }
    } else {
      matchedTitle =
        collection.allTitles.find((t) => t.toLowerCase().includes(normalizedQuery)) ?? null;
    }

    if (matchedTitle) {
      matches.push({ collection, matchedItemTitle: matchedTitle });
    }
  }

  matches.sort((a, b) => {
    const tsA =
      typeof a.collection.createdAtMs === 'number'
        ? a.collection.createdAtMs
        : safeTimestamp(a.collection.created_at);
    const tsB =
      typeof b.collection.createdAtMs === 'number'
        ? b.collection.createdAtMs
        : safeTimestamp(b.collection.created_at);

    switch (sort) {
      case 'items_desc':
        return b.collection.itemCount - a.collection.itemCount || tsB - tsA;
      case 'rating_desc':
        return (
          (b.collection.avgRating ?? -1) - (a.collection.avgRating ?? -1) ||
          b.collection.itemCount - a.collection.itemCount
        );
      case 'title_asc':
        return a.collection.name.localeCompare(b.collection.name, 'id', { sensitivity: 'base' });
      case 'newest':
      default:
        return tsB - tsA;
    }
  });

  return matches;
};

export const computeSharedCollectionsStats = (
  collections: EnrichedSharedCollection[]
): SharedCollectionsStats => {
  const curators = new Set<string>();
  let totalItems = 0;

  for (const col of collections) {
    totalItems += col.itemCount;
    const key = col.user_id || col.ownerName.toLowerCase();
    curators.add(key);
  }

  return {
    totalCollections: collections.length,
    totalItems,
    totalCurators: curators.size,
  };
};

export const formatRelativeSharedDate = (
  isoDate?: string | number | null,
  now: Date = new Date()
): string => {
  if (isoDate === null || isoDate === undefined || isoDate === '') return '';
  if (typeof isoDate === 'number' && (!Number.isFinite(isoDate) || isoDate <= 0)) return '';
  const parsed = typeof isoDate === 'number' ? new Date(isoDate) : new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';

  const diffMs = now.getTime() - parsed.getTime();
  if (diffMs < 0) {
    return `${parsed.getDate()} ${MONTHS_ID[parsed.getMonth()]} ${parsed.getFullYear()}`;
  }

  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 10) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} minggu lalu`;
  }

  return `${parsed.getDate()} ${MONTHS_ID[parsed.getMonth()]} ${parsed.getFullYear()}`;
};

export const buildSharedCollectionUrl = (collectionId: string, origin?: string): string => {
  const baseOrigin =
    origin !== undefined
      ? origin.replace(/\/$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : '';
  return `${baseOrigin}/shared-films?collection=${encodeURIComponent(collectionId)}`;
};

export const copyTextToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  if (typeof document === 'undefined') return false;

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);

  try {
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
};

const SHARED_COLLECTION_LIST_SELECT = `
  id,
  name,
  description,
  user_id,
  created_at,
  profiles:user_id ( username, avatar_url ),
  collection_items (
    media_type,
    title,
    name,
    poster_path,
    vote_average,
    sort_order
  )
`;

const SHARED_COLLECTION_DETAIL_META_SELECT = `
  id,
  name,
  description,
  user_id,
  created_at,
  profiles:user_id ( username, avatar_url )
`;

export const fetchSharedCollections = async (): Promise<EnrichedSharedCollection[]> => {
  const { data, error } = await supabase
    .from('collections')
    .select(SHARED_COLLECTION_LIST_SELECT)
    .eq('is_shared', true)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;

  const rows = (data || []) as unknown as SharedCollectionRaw[];
  return rows
    .map(enrichSharedCollection)
    .filter((collection) => collection.itemCount > 0);
};

export const fetchSharedCollectionById = async (
  collectionId: string
): Promise<EnrichedSharedCollection | null> => {
  if (!collectionId.trim()) return null;

  const { data, error } = await supabase
    .from('collections')
    .select(SHARED_COLLECTION_DETAIL_META_SELECT)
    .eq('id', collectionId)
    .eq('is_shared', true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return enrichSharedCollection(data as unknown as SharedCollectionRaw);
};

export interface DuplicateSharedCollectionInput {
  sourceCollectionId: string;
  userId: string;
}

export interface DuplicateSharedCollectionResult {
  id: string;
  name: string;
  itemCount: number;
}

export const duplicateSharedCollection = async ({
  sourceCollectionId,
  userId,
}: DuplicateSharedCollectionInput): Promise<DuplicateSharedCollectionResult> => {
  const { data: source, error: sourceError } = await supabase
    .from('collections')
    .select('id, name, description')
    .eq('id', sourceCollectionId)
    .eq('is_shared', true)
    .single();

  if (sourceError || !source) {
    throw new Error('Koleksi tidak ditemukan atau sudah bersifat pribadi.');
  }

  const { data: sourceItems, error: itemsError } = await supabase
    .from('collection_items')
    .select(
      'media_id, media_type, title, name, poster_path, overview, vote_average, release_date, first_air_date, sort_order'
    )
    .eq('collection_id', sourceCollectionId)
    .order('sort_order', { ascending: true })
    .order('added_at', { ascending: true });

  if (itemsError) throw itemsError;

  const { data: created, error: createError } = await supabase
    .from('collections')
    .insert({
      name: source.name,
      description: source.description,
      is_shared: false,
      user_id: userId,
    })
    .select('id, name')
    .single();

  if (createError || !created) {
    throw createError || new Error('Gagal membuat salinan koleksi.');
  }

  const itemsToInsert = (sourceItems || []).map((item, idx) => ({
    collection_id: created.id,
    media_id: item.media_id,
    media_type: item.media_type,
    title: item.title,
    name: item.name,
    poster_path: item.poster_path,
    overview: item.overview,
    vote_average: item.vote_average,
    release_date: item.release_date,
    first_air_date: item.first_air_date,
    sort_order: typeof item.sort_order === 'number' ? item.sort_order : idx,
  }));

  if (itemsToInsert.length > 0) {
    const { error: insertItemsError } = await supabase
      .from('collection_items')
      .insert(itemsToInsert);

    if (insertItemsError) {
      // Roll back empty shell collection on insert failure
      await supabase.from('collections').delete().eq('id', created.id).eq('user_id', userId);
      throw insertItemsError;
    }
  }

  return {
    id: created.id,
    name: created.name,
    itemCount: itemsToInsert.length,
  };
};
