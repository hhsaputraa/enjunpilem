import React, { useState, useEffect, useMemo, useDeferredValue, memo, lazy, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  collectionItemsQueryKey,
  CollectionItemRow,
  fetchCollectionItems,
} from '@/services/collectionItems';
import { MovieCard } from '@/components/MovieCard';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Grid, List, GripVertical, Star, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { getImageUrl } from '@/utils/tmdbImage';
import { parseCollectionDescription, safeExtractYear } from '@/services/collectionUtils';
import { Link } from 'react-router-dom';

const SortableCollectionView = lazy(() =>
  import('./SortableCollectionView').then((m) => ({ default: m.SortableCollectionView }))
);

interface CollectionDetailsProps {
  collectionId: string;
  collectionName: string;
  onBack: () => void;
  readOnly?: boolean;
  description?: string | null;
  ownerName?: string | null;
  ownerAvatarUrl?: string | null;
  headerActions?: React.ReactNode;
}

export type CollectionItem = CollectionItemRow;

type ViewMode = 'grid' | 'list';

// ---------------- Read-Only Grid Item (Memoized) ----------------
const ReadOnlyGridItem = memo(({ item, priority = false }: { item: CollectionItem; priority?: boolean }) => {
  return (
    <div className="relative group [content-visibility:auto] [contain-intrinsic-size:280px]">
      <div className="relative">
        <MovieCard
          id={item.media_id}
          title={item.title || item.name || ''}
          posterPath={item.poster_path || ''}
          overview={item.overview || ''}
          mediaType={item.media_type}
          voteAverage={item.vote_average || 0}
          releaseDate={item.release_date || item.first_air_date || undefined}
          priority={priority}
        />
      </div>
    </div>
  );
});
ReadOnlyGridItem.displayName = 'ReadOnlyGridItem';

// ---------------- Read-Only List Item (Memoized) ----------------
const ReadOnlyListItem = memo(({ item }: { item: CollectionItem }) => {
  const title = item.title || item.name || 'Untitled';
  const year = safeExtractYear(item.release_date || item.first_air_date);
  const detailPath = `/${item.media_type === 'tv' ? 'tv' : 'movie'}/${item.media_id}`;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:bg-accent/40 transition-colors [content-visibility:auto] [contain-intrinsic-size:108px]">
      <Link to={detailPath} className="flex items-center gap-4 flex-1 min-w-0">
        <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-md overflow-hidden bg-muted flex-shrink-0">
          {item.poster_path ? (
            <img
              src={getImageUrl(item.poster_path, 'w185')}
              alt={title}
              width={64}
              height={96}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
              No Image
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{title}</h3>
          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
            {year && <span>{year}</span>}
            <span className="uppercase text-xs px-1.5 py-0.5 rounded bg-muted">
              {item.media_type}
            </span>
            {item.vote_average ? (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                {item.vote_average.toFixed(1)}
              </span>
            ) : null}
          </div>
          {item.overview && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2 hidden sm:block">
              {item.overview}
            </p>
          )}
        </div>
      </Link>
    </div>
  );
});
ReadOnlyListItem.displayName = 'ReadOnlyListItem';

// ---------------- Main Component ----------------
export const CollectionDetails = ({
  collectionId,
  collectionName,
  onBack,
  readOnly = false,
  description,
  ownerName,
  ownerAvatarUrl,
  headerActions,
}: CollectionDetailsProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [localItems, setLocalItems] = useState<CollectionItem[]>([]);

  const { data: items, isLoading } = useQuery({
    queryKey: collectionItemsQueryKey(collectionId, 'full'),
    queryFn: () => fetchCollectionItems(collectionId, 'full'),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Sync server data to local state
  useEffect(() => {
    if (items) setLocalItems(items);
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();
    if (!query) return localItems;
    return localItems.filter(item => 
      (item.title || item.name || '').toLowerCase().includes(query)
    );
  }, [localItems, deferredSearchQuery]);

  const isSearching = searchQuery.trim().length > 0;

  const readOnlyContent = viewMode === 'grid' ? (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      {filteredItems.map((item, idx) => (
        <ReadOnlyGridItem key={item.id} item={item} priority={idx < 5} />
      ))}
    </div>
  ) : (
    <div className="flex flex-col gap-3">
      {filteredItems.map((item) => (
        <ReadOnlyListItem key={item.id} item={item} />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={onBack} className="p-2 rounded-xl hover:bg-accent text-foreground">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="flex flex-col">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-bold text-foreground">{collectionName}</h2>
              {localItems.length > 0 && (
                <span className="text-sm text-muted-foreground">
                  ({localItems.length} {localItems.length === 1 ? 'item' : 'items'})
                </span>
              )}
            </div>
            {ownerName && (
              <span className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                {ownerAvatarUrl && (
                  <img
                    src={ownerAvatarUrl}
                    alt={ownerName}
                    className="w-5 h-5 rounded-full object-cover border border-border"
                  />
                )}
                <span>
                  Shared by <span className="text-primary font-semibold">@{ownerName}</span>
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap flex-1 md:flex-initial md:justify-end">
          {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}

          <div className="relative flex-1 min-w-[200px] md:flex-initial md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search in collection..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-card/80 border-border h-10 rounded-xl focus:ring-primary text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex items-center gap-2 bg-muted p-1 rounded-xl border border-border">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('grid')}
              className={cn("h-8 w-8 rounded-lg transition-all", viewMode === 'grid' ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90" : "text-muted-foreground hover:text-foreground hover:bg-accent")}
              aria-label="Grid view"
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('list')}
              className={cn("h-8 w-8 rounded-lg transition-all", viewMode === 'list' ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90" : "text-muted-foreground hover:text-foreground hover:bg-accent")}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {(() => {
        const cleanDesc = parseCollectionDescription(description).description;
        if (!cleanDesc) return null;
        return (
          <div className="p-4 rounded-xl bg-card/60 border border-border">
            <p className="text-sm text-muted-foreground italic leading-relaxed whitespace-pre-wrap">
              {cleanDesc}
            </p>
          </div>
        );
      })()}

      {!readOnly && localItems.length > 0 && !isSearching && (
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <GripVertical className="h-3 w-3 text-primary" />
          Tip: drag the handle to reorder your library.
        </p>
      )}

      {!readOnly && isSearching && (
        <p className="text-xs text-primary font-medium">
          Sorting is disabled while searching.
        </p>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Search className="w-12 h-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground font-medium">
            {localItems.length === 0 ? 'This collection is empty.' : 'No items found matching your search.'}
          </p>
          {searchQuery && (
            <Button 
              variant="link" 
              onClick={() => setSearchQuery('')}
              className="text-primary mt-2 font-bold uppercase text-xs hover:underline"
            >
              Clear Search
            </Button>
          )}
        </div>
      ) : readOnly ? (
        readOnlyContent
      ) : (
        <Suspense fallback={readOnlyContent}>
          <SortableCollectionView
            collectionId={collectionId}
            viewMode={viewMode}
            isSearching={isSearching}
            items={items}
            localItems={localItems}
            filteredItems={filteredItems}
            setLocalItems={setLocalItems}
          />
        </Suspense>
      )}
    </div>
  );
};
