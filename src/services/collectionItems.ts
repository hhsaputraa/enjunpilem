import { supabase } from '@/integrations/supabase/client';

export interface CollectionItemRow {
  id: string;
  media_id: number;
  media_type: 'movie' | 'tv';
  collection_id: string;
  sort_order: number;
  title: string | null;
  name: string | null;
  poster_path: string | null;
  overview?: string | null;
  vote_average: number | null;
  release_date: string | null;
  first_air_date: string | null;
}

export type CollectionItemsVariant = 'full' | 'compact';

export const COLLECTION_ITEMS_FULL_SELECT =
  'id, media_id, media_type, collection_id, sort_order, title, name, poster_path, overview, vote_average, release_date, first_air_date';

export const COLLECTION_ITEMS_COMPACT_SELECT =
  'id, media_id, media_type, collection_id, sort_order, title, name, poster_path, vote_average, release_date, first_air_date';

export const collectionItemsQueryKey = (
  collectionId: string,
  variant: CollectionItemsVariant
) => ['collection-items', collectionId, variant] as const;

export const fetchCollectionItems = async (
  collectionId: string,
  variant: CollectionItemsVariant = 'full'
): Promise<CollectionItemRow[]> => {
  const selectCols =
    variant === 'compact' ? COLLECTION_ITEMS_COMPACT_SELECT : COLLECTION_ITEMS_FULL_SELECT;

  const { data, error } = await supabase
    .from('collection_items')
    .select(selectCols)
    .eq('collection_id', collectionId)
    .order('sort_order', { ascending: true })
    .order('added_at', { ascending: true });

  if (error) throw error;
  return (data || []) as unknown as CollectionItemRow[];
};
