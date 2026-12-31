import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import {
  DEFAULT_PAGE_SECTIONS,
  getDefaultSectionBySlug,
} from '@/config/defaultPageSections';
import {
  PageKey,
  PageSection,
  PageSectionInput,
  PageSectionItem,
  PageSectionItemInput,
  SectionSourceConfig,
} from '@/types/cms';

export interface AdminCheckResult {
  isAdmin: boolean;
  isDbAdmin: boolean;
  isEnvAdmin: boolean;
  dbReady: boolean;
}

export interface PageSectionsResult {
  sections: PageSection[];
  isUsingFallback: boolean;
  dbReady: boolean;
}

export interface AdminSupabaseCollectionOption {
  id: string;
  name: string;
  description: string | null;
  is_shared: boolean | null;
  owner_name: string | null;
  item_count: number;
}

interface RawPageSectionRow {
  id: string;
  page_key: string;
  slug: string;
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  icon: string;
  accent_color: string;
  layout_type: string;
  source_type: string;
  source_config: Json;
  sort_order: number;
  is_active: boolean;
  show_view_all: boolean;
  visible_on: string;
  schedule_start: string | null;
  schedule_end: string | null;
  created_at: string;
  updated_at: string;
  page_section_items?: PageSectionItem[];
}

const normalizeSectionRow = (row: RawPageSectionRow): PageSection => {
  const items = Array.isArray(row.page_section_items)
    ? [...row.page_section_items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    : [];

  return {
    id: row.id,
    page_key: row.page_key as PageKey,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    badge_text: row.badge_text,
    icon: row.icon || 'Film',
    accent_color: row.accent_color || 'primary',
    layout_type: row.layout_type as PageSection['layout_type'],
    source_type: row.source_type as PageSection['source_type'],
    source_config: (row.source_config && typeof row.source_config === 'object' && !Array.isArray(row.source_config)
      ? row.source_config
      : {}) as SectionSourceConfig,
    sort_order: row.sort_order ?? 0,
    is_active: Boolean(row.is_active),
    show_view_all: Boolean(row.show_view_all),
    visible_on: (row.visible_on as PageSection['visible_on']) || 'all',
    schedule_start: row.schedule_start,
    schedule_end: row.schedule_end,
    created_at: row.created_at,
    updated_at: row.updated_at,
    page_section_items: items,
  };
};

/**
 * Cek hak akses admin secara berlapis:
 * 1) RPC `is_admin()` di Supabase (sumber kebenaran RLS database)
 * 2) Env `VITE_ALLOWED_ADMIN_ID` (fallback untuk masuk halaman setup bila migration belum dijalankan)
 */
export const checkIsAdmin = async (userId?: string | null): Promise<AdminCheckResult> => {
  if (!userId) {
    return { isAdmin: false, isDbAdmin: false, isEnvAdmin: false, dbReady: true };
  }

  const allowedEnvId = import.meta.env.VITE_ALLOWED_ADMIN_ID as string | undefined;
  const isEnvAdmin = Boolean(allowedEnvId && userId === allowedEnvId);

  try {
    const { data, error } = await supabase.rpc('is_admin');
    if (error) {
      // Tabel/fungsi belum dimigrasi di Supabase
      return {
        isAdmin: isEnvAdmin,
        isDbAdmin: false,
        isEnvAdmin,
        dbReady: false,
      };
    }

    const isDbAdmin = Boolean(data);
    return {
      isAdmin: isDbAdmin || isEnvAdmin,
      isDbAdmin,
      isEnvAdmin,
      dbReady: true,
    };
  } catch {
    return {
      isAdmin: isEnvAdmin,
      isDbAdmin: false,
      isEnvAdmin,
      dbReady: false,
    };
  }
};

/**
 * Ambil daftar section untuk halaman tertentu (`home`, `movies`, `tv`).
 * Otomatis fallback ke DEFAULT_PAGE_SECTIONS jika DB belum dimigrasi atau belum ada data aktif.
 */
export const getPageSections = async (
  pageKey: PageKey,
  options?: { includeInactive?: boolean }
): Promise<PageSectionsResult> => {
  const includeInactive = options?.includeInactive ?? false;

  try {
    let query = supabase
      .from('page_sections')
      .select('*, page_section_items(*)')
      .eq('page_key', pageKey)
      .order('sort_order', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;

    if (error) {
      console.warn(`[CMS] Falling back to default sections for "${pageKey}":`, error.message);
      return {
        sections: DEFAULT_PAGE_SECTIONS[pageKey],
        isUsingFallback: true,
        dbReady: false,
      };
    }

    const normalized = (data as unknown as RawPageSectionRow[] | null)?.map(normalizeSectionRow) || [];

    if (normalized.length === 0 && !includeInactive) {
      return {
        sections: DEFAULT_PAGE_SECTIONS[pageKey],
        isUsingFallback: true,
        dbReady: true,
      };
    }

    // Filter jadwal di sisi klien untuk berjaga-jaga jika ada clock skew / admin mode off
    const now = Date.now();
    const filtered = includeInactive
      ? normalized
      : normalized.filter((sec) => {
          const startOk = !sec.schedule_start || new Date(sec.schedule_start).getTime() <= now;
          const endOk = !sec.schedule_end || new Date(sec.schedule_end).getTime() >= now;
          return startOk && endOk;
        });

    return {
      sections: filtered,
      isUsingFallback: false,
      dbReady: true,
    };
  } catch (err) {
    console.warn(`[CMS] Error loading sections for "${pageKey}":`, err);
    return {
      sections: DEFAULT_PAGE_SECTIONS[pageKey],
      isUsingFallback: true,
      dbReady: false,
    };
  }
};

export const getSectionBySlug = async (slug: string): Promise<PageSection | null> => {
  try {
    const { data, error } = await supabase
      .from('page_sections')
      .select('*, page_section_items(*)')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      return normalizeSectionRow(data as unknown as RawPageSectionRow);
    }
  } catch (err) {
    console.warn(`[CMS] Fallback lookup for section slug "${slug}":`, err);
  }

  return getDefaultSectionBySlug(slug) ?? null;
};

export const slugifySection = (value: string): string => {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `section-${Date.now()}`
  );
};

export const createPageSection = async (
  input: PageSectionInput,
  manualItems?: PageSectionItemInput[]
): Promise<PageSection> => {
  const { data, error } = await supabase
    .from('page_sections')
    .insert({
      page_key: input.page_key,
      slug: input.slug,
      title: input.title,
      subtitle: input.subtitle,
      badge_text: input.badge_text,
      icon: input.icon,
      accent_color: input.accent_color,
      layout_type: input.layout_type,
      source_type: input.source_type,
      source_config: input.source_config as unknown as Json,
      sort_order: input.sort_order,
      is_active: input.is_active,
      show_view_all: input.show_view_all,
      visible_on: input.visible_on,
      schedule_start: input.schedule_start,
      schedule_end: input.schedule_end,
    })
    .select('*')
    .single();

  if (error) throw error;

  let savedItems: PageSectionItem[] = [];
  if (manualItems && manualItems.length > 0) {
    savedItems = await saveSectionManualItems(data.id, manualItems);
  }

  return normalizeSectionRow({
    ...(data as unknown as RawPageSectionRow),
    page_section_items: savedItems,
  });
};

export const updatePageSection = async (
  sectionId: string,
  input: Partial<PageSectionInput>,
  manualItems?: PageSectionItemInput[]
): Promise<PageSection> => {
  const payload: Record<string, unknown> = { ...input };
  if (input.source_config !== undefined) {
    payload.source_config = input.source_config as unknown as Json;
  }

  const { data, error } = await supabase
    .from('page_sections')
    .update(payload)
    .eq('id', sectionId)
    .select('*')
    .single();

  if (error) throw error;

  let savedItems: PageSectionItem[] | undefined;
  if (manualItems !== undefined) {
    savedItems = await saveSectionManualItems(sectionId, manualItems);
  }

  return normalizeSectionRow({
    ...(data as unknown as RawPageSectionRow),
    page_section_items: savedItems,
  });
};

export const saveSectionManualItems = async (
  sectionId: string,
  items: PageSectionItemInput[]
): Promise<PageSectionItem[]> => {
  const { error: deleteError } = await supabase
    .from('page_section_items')
    .delete()
    .eq('section_id', sectionId);

  if (deleteError) throw deleteError;

  if (items.length === 0) return [];

  const rows = items.map((item, idx) => ({
    section_id: sectionId,
    media_id: item.media_id,
    media_type: item.media_type,
    title: item.title,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    overview: item.overview,
    release_date: item.release_date,
    vote_average: item.vote_average,
    custom_tagline: item.custom_tagline,
    custom_badge: item.custom_badge,
    sort_order: idx,
  }));

  const { data, error: insertError } = await supabase
    .from('page_section_items')
    .insert(rows)
    .select('*');

  if (insertError) throw insertError;
  return (data || []) as unknown as PageSectionItem[];
};

export const toggleSectionActive = async (sectionId: string, isActive: boolean): Promise<void> => {
  const { error } = await supabase
    .from('page_sections')
    .update({ is_active: isActive })
    .eq('id', sectionId);
  if (error) throw error;
};

export const deletePageSection = async (sectionId: string): Promise<void> => {
  const { error } = await supabase.from('page_sections').delete().eq('id', sectionId);
  if (error) throw error;
};

export const reorderPageSections = async (orderedIds: string[]): Promise<void> => {
  await Promise.all(
    orderedIds.map(async (id, index) => {
      const { error } = await supabase
        .from('page_sections')
        .update({ sort_order: index })
        .eq('id', id);
      if (error) throw error;
    })
  );
};

export const duplicateSectionToPage = async (
  section: PageSection,
  targetPage: PageKey,
  nextSortOrder: number
): Promise<PageSection> => {
  const uniqueSlug = `${slugifySection(`${targetPage}-${section.title}`)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  const manualItems: PageSectionItemInput[] | undefined = section.page_section_items?.map(
    (item, idx) => ({
      media_id: item.media_id,
      media_type: item.media_type,
      title: item.title,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      overview: item.overview,
      release_date: item.release_date,
      vote_average: item.vote_average,
      custom_tagline: item.custom_tagline,
      custom_badge: item.custom_badge,
      sort_order: idx,
    })
  );

  return createPageSection(
    {
      page_key: targetPage,
      slug: uniqueSlug,
      title: section.title,
      subtitle: section.subtitle,
      badge_text: section.badge_text,
      icon: section.icon,
      accent_color: section.accent_color,
      layout_type: section.layout_type,
      source_type: section.source_type,
      source_config: section.source_config,
      sort_order: nextSortOrder,
      is_active: true,
      show_view_all: section.show_view_all,
      visible_on: section.visible_on,
      schedule_start: section.schedule_start,
      schedule_end: section.schedule_end,
    },
    manualItems
  );
};

export const resetPageToDefaults = async (pageKey: PageKey): Promise<void> => {
  const { error: deleteError } = await supabase
    .from('page_sections')
    .delete()
    .eq('page_key', pageKey);

  if (deleteError) throw deleteError;

  const defaults = DEFAULT_PAGE_SECTIONS[pageKey];
  const rows = defaults.map((section, idx) => ({
    page_key: pageKey,
    slug: section.slug,
    title: section.title,
    subtitle: section.subtitle,
    badge_text: section.badge_text,
    icon: section.icon,
    accent_color: section.accent_color,
    layout_type: section.layout_type,
    source_type: section.source_type,
    source_config: section.source_config as unknown as Json,
    sort_order: idx,
    is_active: section.is_active,
    show_view_all: section.show_view_all,
    visible_on: section.visible_on,
    schedule_start: section.schedule_start,
    schedule_end: section.schedule_end,
  }));

  const { error: insertError } = await supabase.from('page_sections').insert(rows);
  if (insertError) throw insertError;
};

export const getSharedCollectionsForAdmin = async (): Promise<AdminSupabaseCollectionOption[]> => {
  try {
    const { data, error } = await supabase
      .from('collections')
      .select(`
        id,
        name,
        description,
        is_shared,
        profiles:user_id ( username ),
        collection_items ( id )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) return [];

    return data.map((row) => {
      const typed = row as unknown as {
        id: string;
        name: string;
        description: string | null;
        is_shared: boolean | null;
        profiles?: { username: string | null } | null;
        collection_items?: Array<{ id: string }>;
      };
      return {
        id: typed.id,
        name: typed.name,
        description: typed.description,
        is_shared: typed.is_shared,
        owner_name: typed.profiles?.username || null,
        item_count: typed.collection_items?.length || 0,
      };
    });
  } catch {
    return [];
  }
};

export interface AdminChartPoint {
  dateKey: string;
  label: string;
  sections: number;
  users: number;
  collections: number;
  watches: number;
}

export interface AdminDashboardStats {
  totalUsers: number;
  sharedCollectionsCount: number;
  recentWatchesCount: number;
  chartSeries: AdminChartPoint[];
}

export const getAllPageSectionsAdmin = async (): Promise<PageSectionsResult> => {
  const allDefaults = [
    ...DEFAULT_PAGE_SECTIONS.home,
    ...DEFAULT_PAGE_SECTIONS.movies,
    ...DEFAULT_PAGE_SECTIONS.tv,
  ];

  try {
    const { data, error } = await supabase
      .from('page_sections')
      .select('*, page_section_items(*)')
      .order('page_key', { ascending: true })
      .order('sort_order', { ascending: true });

    if (error) {
      return { sections: allDefaults, isUsingFallback: true, dbReady: false };
    }

    const normalized =
      (data as unknown as RawPageSectionRow[] | null)?.map(normalizeSectionRow) || [];

    return {
      sections: normalized,
      isUsingFallback: false,
      dbReady: true,
    };
  } catch {
    return { sections: allDefaults, isUsingFallback: true, dbReady: false };
  }
};

export const getAdminDashboardStats = async (): Promise<AdminDashboardStats> => {
  const days = 14;
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(now.getDate() - (days - 1));
  startDate.setHours(0, 0, 0, 0);
  const startIso = startDate.toISOString();

  const bucketMap = new Map<string, AdminChartPoint>();
  const formatter = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' });

  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    bucketMap.set(key, {
      dateKey: key,
      label: formatter.format(d),
      sections: 0,
      users: 0,
      collections: 0,
      watches: 0,
    });
  }

  let totalUsers = 0;
  let sharedCollectionsCount = 0;
  let recentWatchesCount = 0;

  const [profilesRes, collectionsRes, watchesRes, sectionsRes] = await Promise.allSettled([
    supabase
      .from('profiles')
      .select('created_at', { count: 'exact' })
      .gte('created_at', startIso),
    supabase
      .from('collections')
      .select('created_at', { count: 'exact' })
      .eq('is_shared', true),
    supabase
      .from('watch_history')
      .select('last_watched_at', { count: 'exact' })
      .gte('last_watched_at', startIso),
    supabase
      .from('page_sections')
      .select('updated_at')
      .gte('updated_at', startIso),
  ]);

  // Also grab total all-time profile count cleanly
  try {
    const { count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });
    totalUsers = count ?? 0;
  } catch {
    totalUsers = 0;
  }

  if (profilesRes.status === 'fulfilled' && !profilesRes.value.error) {
    (profilesRes.value.data || []).forEach((row) => {
      const key = typeof row.created_at === 'string' ? row.created_at.slice(0, 10) : '';
      const bucket = bucketMap.get(key);
      if (bucket) bucket.users += 1;
    });
  }

  if (collectionsRes.status === 'fulfilled' && !collectionsRes.value.error) {
    sharedCollectionsCount = collectionsRes.value.count ?? (collectionsRes.value.data?.length || 0);
    (collectionsRes.value.data || []).forEach((row) => {
      const key = typeof row.created_at === 'string' ? row.created_at.slice(0, 10) : '';
      const bucket = bucketMap.get(key);
      if (bucket) bucket.collections += 1;
    });
  }

  if (watchesRes.status === 'fulfilled' && !watchesRes.value.error) {
    recentWatchesCount = watchesRes.value.count ?? (watchesRes.value.data?.length || 0);
    (watchesRes.value.data || []).forEach((row) => {
      const key =
        typeof row.last_watched_at === 'string' ? row.last_watched_at.slice(0, 10) : '';
      const bucket = bucketMap.get(key);
      if (bucket) bucket.watches += 1;
    });
  }

  if (sectionsRes.status === 'fulfilled' && !sectionsRes.value.error) {
    (sectionsRes.value.data || []).forEach((row) => {
      const key = typeof row.updated_at === 'string' ? row.updated_at.slice(0, 10) : '';
      const bucket = bucketMap.get(key);
      if (bucket) bucket.sections += 1;
    });
  }

  return {
    totalUsers,
    sharedCollectionsCount,
    recentWatchesCount,
    chartSeries: Array.from(bucketMap.values()),
  };
};
