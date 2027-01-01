-- Optimize /shared-films directory query and collection_items RLS shared lookup
CREATE INDEX IF NOT EXISTS idx_collections_shared_created_at
  ON public.collections (created_at DESC)
  WHERE is_shared = true;

CREATE INDEX IF NOT EXISTS idx_collections_shared_id
  ON public.collections (id)
  WHERE is_shared = true;
