import React, { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  LibraryBig,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { PageLayout } from '../MobileLayout';
const MobileCollectionDetails = lazy(() =>
  import('./MobileCollectionDetails').then((m) => ({ default: m.MobileCollectionDetails }))
);
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SharedCollectionCard } from '@/components/shared/SharedCollectionCard';
import { SharedCollectionActions } from '@/components/shared/SharedCollectionActions';
import {
  useDuplicateSharedCollection,
  useSharedCollectionById,
  useSharedCollections,
} from '@/hooks/useSharedCollections';
import {
  buildSharedCollectionUrl,
  computeSharedCollectionsStats,
  copyTextToClipboard,
  EnrichedSharedCollection,
  filterAndSortSharedCollections,
  SharedCollectionFilter,
  SharedCollectionSort,
} from '@/services/sharedCollections';
import {
  collectionItemsQueryKey,
  fetchCollectionItems,
} from '@/services/collectionItems';
import { useAuth } from '@/contexts/AuthContext';
import { useToastHelpers } from '../Toast';
import { cn } from '@/lib/utils';

const MOBILE_BATCH_SIZE = 8;

export const MobileSharedFilms: React.FC = () => {
  const { user } = useAuth();
  const { showSuccess, showError, showInfo } = useToastHelpers();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [activeFilter, setActiveFilter] = useState<SharedCollectionFilter>('all');
  const [sortBy, setSortBy] = useState<SharedCollectionSort>('newest');
  const [activeCurator, setActiveCurator] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(MOBILE_BATCH_SIZE);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [duplicatedIds, setDuplicatedIds] = useState<Record<string, boolean>>({});
  const copyTimerRef = useRef<number | null>(null);
  const hasMountedScrollRef = useRef(false);

  const activeCollectionId = searchParams.get('collection');

  const {
    data: collections = [],
    isLoading,
    isError,
    refetch,
  } = useSharedCollections(!activeCollectionId);

  const matchedInList = useMemo(
    () => (activeCollectionId ? collections.find((c) => c.id === activeCollectionId) ?? null : null),
    [collections, activeCollectionId]
  );

  const {
    data: fetchedSingleCollection,
    isLoading: isSingleLoading,
    isError: isSingleError,
  } = useSharedCollectionById(
    activeCollectionId,
    Boolean(activeCollectionId && !matchedInList)
  );

  const activeCollection = matchedInList ?? fetchedSingleCollection ?? null;
  const duplicateMutation = useDuplicateSharedCollection();

  // Prefetch collection items in parallel with lazy detail chunk & collection metadata
  useEffect(() => {
    if (!activeCollectionId) return;
    queryClient.prefetchQuery({
      queryKey: collectionItemsQueryKey(activeCollectionId, 'compact'),
      queryFn: () => fetchCollectionItems(activeCollectionId, 'compact'),
      staleTime: 5 * 60 * 1000,
    });
  }, [activeCollectionId, queryClient]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Reset visible batch when search/filter/sort changes
  useEffect(() => {
    setVisibleCount(MOBILE_BATCH_SIZE);
  }, [deferredSearchQuery, activeFilter, sortBy, activeCurator]);

  // Smooth scroll to top when opening/closing collection detail (skip initial mount)
  useEffect(() => {
    if (!hasMountedScrollRef.current) {
      hasMountedScrollRef.current = true;
      return;
    }
    if (activeCollectionId && window.scrollY > 0) {
      const frameId = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      return () => cancelAnimationFrame(frameId);
    }
  }, [activeCollectionId]);

  const stats = useMemo(() => computeSharedCollectionsStats(collections), [collections]);

  const hasOwnShared = useMemo(
    () => Boolean(user?.id && collections.some((c) => c.user_id === user.id)),
    [collections, user?.id]
  );

  const filteredMatches = useMemo(
    () =>
      filterAndSortSharedCollections(collections, {
        query: deferredSearchQuery,
        filter: activeFilter,
        sort: sortBy,
        curator: activeCurator,
        currentUserId: user?.id ?? null,
      }),
    [collections, deferredSearchQuery, activeFilter, sortBy, activeCurator, user?.id]
  );

  const visibleMatches = useMemo(
    () => filteredMatches.slice(0, visibleCount),
    [filteredMatches, visibleCount]
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() || activeFilter !== 'all' || activeCurator !== null || sortBy !== 'newest'
  );

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveFilter('all');
    setActiveCurator(null);
    setSortBy('newest');
  }, []);

  const handleOpenCollection = useCallback(
    (collection: EnrichedSharedCollection) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('collection', collection.id);
        return next;
      });
    },
    [setSearchParams]
  );

  const handleCloseCollection = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('collection');
      return next;
    });
  }, [setSearchParams]);

  const handleCuratorClick = useCallback((curatorName: string) => {
    setActiveCurator((prev) =>
      prev?.toLowerCase() === curatorName.toLowerCase() ? null : curatorName
    );
  }, []);

  const handleCopyLink = useCallback(
    async (collection: Pick<EnrichedSharedCollection, 'id' | 'name'>) => {
      const url = buildSharedCollectionUrl(collection.id);
      const ok = await copyTextToClipboard(url);
      if (ok) {
        setCopiedId(collection.id);
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2000);
        showSuccess('Link Disalin', `Siap dibagikan untuk "${collection.name}".`);
      } else {
        showError('Gagal Menyalin', 'Browser memblokir akses clipboard.');
      }
    },
    [showSuccess, showError]
  );

  const handleDuplicate = useCallback(
    async (collection: EnrichedSharedCollection) => {
      if (!user?.id) {
        showInfo('Masuk Terlebih Dahulu', 'Silakan login untuk menyalin koleksi ke Koleksiku.');
        return;
      }

      try {
        const result = await duplicateMutation.mutateAsync({
          sourceCollectionId: collection.id,
          userId: user.id,
        });
        setDuplicatedIds((prev) => ({ ...prev, [collection.id]: true }));
        showSuccess(
          'Tersimpan di Koleksiku',
          `"${result.name}" (${result.itemCount} judul) disalin sebagai koleksi pribadi.`
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Terjadi kesalahan saat menyalin koleksi.';
        showError('Gagal Menyalin Koleksi', message);
      }
    },
    [user?.id, duplicateMutation, showSuccess, showError, showInfo]
  );

  // ─── DEEP-LINK DETAIL VIEW ─────────────────────────────────────────────────
  if (activeCollectionId) {
    const isResolvingDetail = !activeCollection && isSingleLoading;

    if (isResolvingDetail) {
      return (
        <PageLayout title="Memuat Koleksi...">
          <div className="px-4 pt-4 pb-24 space-y-4">
            <div className="h-8 w-44 rounded-xl bg-muted animate-pulse" />
            <div className="grid grid-cols-2 gap-3.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="aspect-[2/3] rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          </div>
        </PageLayout>
      );
    }

    if (!activeCollection || isSingleError) {
      return (
        <PageLayout title="Shared Films">
          <div className="flex flex-col items-center justify-center px-6 py-20 pb-24 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted border border-border">
              <LibraryBig className="h-6 w-6 text-muted-foreground" />
            </div>
            <h2 className="text-base font-bold text-foreground">Koleksi tidak ditemukan</h2>
            <p className="text-xs text-muted-foreground max-w-xs">
              Koleksi ini mungkin sudah dihapus atau diubah menjadi pribadi oleh pemiliknya.
            </p>
            <Button onClick={handleCloseCollection} variant="outline" size="sm" className="rounded-xl gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Shared Films
            </Button>
          </div>
        </PageLayout>
      );
    }

    const isOwner = Boolean(user?.id && activeCollection.user_id === user.id);

    return (
      <PageLayout title={activeCollection.name}>
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
          <Suspense
            fallback={
              <div className="space-y-4">
                <div className="h-8 w-44 rounded-xl bg-muted animate-pulse" />
                <div className="grid grid-cols-2 gap-3.5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="aspect-[2/3] rounded-2xl bg-muted animate-pulse" />
                  ))}
                </div>
              </div>
            }
          >
            <MobileCollectionDetails
              collectionId={activeCollection.id}
              collectionName={activeCollection.name}
              description={activeCollection.description}
              ownerName={activeCollection.ownerName}
              ownerAvatarUrl={activeCollection.ownerAvatar}
              readOnly
              onBack={handleCloseCollection}
              headerActions={
                <SharedCollectionActions
                  collectionName={activeCollection.name}
                  isOwner={isOwner}
                  isCopied={copiedId === activeCollection.id}
                  isDuplicating={duplicateMutation.isPending}
                  isDuplicated={Boolean(duplicatedIds[activeCollection.id])}
                  onCopyLink={() => handleCopyLink(activeCollection)}
                  onDuplicate={() => handleDuplicate(activeCollection)}
                  compact
                />
              }
            />
          </Suspense>
        </div>
      </PageLayout>
    );
  }

  // ─── DIRECTORY VIEW ────────────────────────────────────────────────────────
  const filterChips: Array<{ key: SharedCollectionFilter; label: string }> = [
    { key: 'all', label: 'Semua' },
    { key: 'movie', label: 'Film' },
    { key: 'tv', label: 'Serial TV' },
    { key: 'top_rated', label: 'Rating 7.5+' },
    ...(hasOwnShared ? [{ key: 'mine' as const, label: 'Koleksiku' }] : []),
  ];

  return (
    <PageLayout
      title="Shared Films"
      showBackButton={false}
      actions={
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-9 rounded-full px-3 text-xs font-semibold text-primary hover:bg-primary/10"
        >
          <Link to="/collections" className="inline-flex items-center gap-1">
            <Plus className="h-3.5 w-3.5" />
            <span>Bagikan</span>
          </Link>
        </Button>
      }
    >
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-24 space-y-3.5">
        {/* Compact Intro & Real Summary */}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Koleksi film &amp; serial pilihan komunitas
          </p>
          {!isLoading && !isError && stats.totalCollections > 0 && (
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums shrink-0">
              {stats.totalCollections} koleksi · {stats.totalItems} judul
            </span>
          )}
        </div>

        {/* Search + Sort Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari koleksi, film, atau @kurator..."
              aria-label="Cari koleksi bersama"
              className="pl-9 pr-8 h-10 rounded-xl bg-muted/50 border-transparent focus-visible:bg-background focus-visible:border-border text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select
            value={sortBy}
            onValueChange={(value) => setSortBy(value as SharedCollectionSort)}
          >
            <SelectTrigger
              aria-label="Urutkan koleksi"
              className="w-[126px] h-10 rounded-xl bg-muted/50 border-transparent text-xs font-medium shrink-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Terbaru</SelectItem>
              <SelectItem value="items_desc">Terbanyak</SelectItem>
              <SelectItem value="rating_desc">Rating Tinggi</SelectItem>
              <SelectItem value="title_asc">Nama A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Horizontal Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
          {filterChips.map((chip) => {
            const isActive = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setActiveFilter(chip.key)}
                aria-pressed={isActive}
                className={cn(
                  'h-8 shrink-0 rounded-lg px-3 text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'bg-muted/60 text-muted-foreground'
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Active Curator Pill / Reset Row */}
        {(activeCurator || hasActiveFilters) && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {activeCurator && (
                <button
                  type="button"
                  onClick={() => setActiveCurator(null)}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary"
                >
                  <span>Kurator: @{activeCurator}</span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            {!isLoading && !isError && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {filteredMatches.length} hasil
              </span>
            )}
          </div>
        )}

        {/* Content List */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border/60 bg-card p-3 space-y-3 animate-pulse"
              >
                <div className="aspect-[16/9] w-full rounded-xl bg-muted" />
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-3 w-full rounded bg-muted/70" />
                <div className="h-8 w-full rounded-lg bg-muted/50" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card/60 py-14 px-5 text-center space-y-3">
            <AlertCircle className="h-7 w-7 text-destructive/80" />
            <h2 className="text-sm font-semibold text-foreground">
              Gagal memuat koleksi bersama
            </h2>
            <p className="text-xs text-muted-foreground">
              Coba muat ulang untuk memeriksa koleksi terbaru.
            </p>
            <Button onClick={() => refetch()} variant="outline" size="sm" className="rounded-xl">
              Coba Lagi
            </Button>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/30 py-16 px-5 text-center space-y-2.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted/70 border border-border/60">
              <LibraryBig className="h-5 w-5 text-muted-foreground/60" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">
              {hasActiveFilters ? 'Tidak ada koleksi yang cocok' : 'Belum ada koleksi publik'}
            </h2>
            <p className="text-xs text-muted-foreground max-w-xs">
              {hasActiveFilters
                ? 'Coba ubah kata kunci atau reset filter yang aktif.'
                : 'Jadilah yang pertama membagikan koleksi dari halaman Koleksi!'}
            </p>
            {hasActiveFilters ? (
              <Button onClick={resetFilters} variant="outline" size="sm" className="rounded-xl gap-1.5 mt-1">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-xl gap-1.5 mt-1">
                <Link to="/collections">
                  <Plus className="h-3.5 w-3.5" />
                  Bagikan Koleksimu
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {visibleMatches.map(({ collection, matchedItemTitle }, idx) => (
              <SharedCollectionCard
                key={collection.id}
                collection={collection}
                matchedItemTitle={matchedItemTitle}
                variant="mobile"
                priority={idx < 2}
                onSelect={handleOpenCollection}
                onCuratorClick={handleCuratorClick}
                onCopyLink={handleCopyLink}
                isCopied={copiedId === collection.id}
              />
            ))}

            {visibleCount < filteredMatches.length && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setVisibleCount((prev) => prev + MOBILE_BATCH_SIZE)}
                className="w-full h-11 rounded-xl border-border bg-card font-semibold text-xs text-primary hover:bg-accent"
              >
                Muat Lebih Banyak ({filteredMatches.length - visibleCount} tersisa)
              </Button>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  );
};
