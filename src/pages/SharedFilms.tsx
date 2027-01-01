import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  LayoutGrid,
  LibraryBig,
  List,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
const CollectionDetails = lazy(() =>
  import('@/components/CollectionDetails').then((m) => ({ default: m.CollectionDetails }))
);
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
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type ViewMode = 'grid' | 'list';

const ITEMS_PER_PAGE = 12;

const SharedFilms = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [activeFilter, setActiveFilter] = useState<SharedCollectionFilter>('all');
  const [sortBy, setSortBy] = useState<SharedCollectionSort>('newest');
  const [activeCurator, setActiveCurator] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);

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
      queryKey: collectionItemsQueryKey(activeCollectionId, 'full'),
      queryFn: () => fetchCollectionItems(activeCollectionId, 'full'),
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

  // Reset pagination when filters/search/sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [deferredSearchQuery, activeFilter, sortBy, activeCurator]);

  // Smooth scroll to top when changing pages or opening/closing detail view (skip initial mount)
  useEffect(() => {
    if (!hasMountedScrollRef.current) {
      hasMountedScrollRef.current = true;
      return;
    }
    if (window.scrollY <= 0) return;
    const frameId = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(frameId);
  }, [currentPage, activeCollectionId]);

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

  const totalPages = Math.ceil(filteredMatches.length / ITEMS_PER_PAGE);
  const safePage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const paginatedMatches = useMemo(
    () => filteredMatches.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE),
    [filteredMatches, safePage]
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
        toast({
          title: 'Link koleksi disalin',
          description: `Siap dibagikan untuk "${collection.name}".`,
        });
      } else {
        toast({
          title: 'Gagal menyalin link',
          description: 'Browser memblokir akses clipboard.',
          variant: 'destructive',
        });
      }
    },
    [toast]
  );

  const handleDuplicate = useCallback(
    async (collection: EnrichedSharedCollection) => {
      if (!user?.id) {
        toast({
          title: 'Masuk terlebih dahulu',
          description: 'Silakan login untuk menyalin koleksi ini ke Koleksiku.',
        });
        return;
      }

      try {
        const result = await duplicateMutation.mutateAsync({
          sourceCollectionId: collection.id,
          userId: user.id,
        });
        setDuplicatedIds((prev) => ({ ...prev, [collection.id]: true }));
        toast({
          title: 'Tersimpan di Koleksiku',
          description: `"${result.name}" (${result.itemCount} judul) disalin sebagai koleksi pribadi.`,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menyalin koleksi.';
        toast({
          title: 'Gagal menyalin koleksi',
          description: message,
          variant: 'destructive',
        });
      }
    },
    [user?.id, duplicateMutation, toast]
  );

  // ─── DEEP-LINK DETAIL VIEW ─────────────────────────────────────────────────
  if (activeCollectionId) {
    const isResolvingDetail = !activeCollection && isSingleLoading;

    if (isResolvingDetail) {
      return (
        <div className="min-h-screen bg-background">
          <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
            <div className="h-9 w-56 rounded-xl bg-muted animate-pulse" />
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="aspect-[2/3] rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (!activeCollection || isSingleError) {
      return (
        <div className="min-h-screen bg-background">
          <div className="max-w-2xl mx-auto px-6 py-24 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted border border-border">
              <LibraryBig className="h-6 w-6 text-muted-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Koleksi tidak ditemukan</h1>
            <p className="text-sm text-muted-foreground">
              Koleksi bersama ini mungkin sudah dihapus atau diubah menjadi pribadi oleh pemiliknya.
            </p>
            <Button onClick={handleCloseCollection} variant="outline" className="rounded-xl gap-2">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Shared Films
            </Button>
          </div>
        </div>
      );
    }

    const isOwner = Boolean(user?.id && activeCollection.user_id === user.id);

    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <Suspense
            fallback={
              <div className="space-y-6">
                <div className="h-9 w-56 rounded-xl bg-muted animate-pulse" />
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div key={idx} className="aspect-[2/3] rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              </div>
            }
          >
            <CollectionDetails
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
                />
              }
            />
          </Suspense>
        </div>
      </div>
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
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-8 pt-7 pb-16">
        {/* Compact Editorial Header — Content Visible Immediately Above the Fold */}
        <header className="flex flex-col gap-4 pb-6 border-b border-border/60 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Shared Films
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              Koleksi film &amp; serial kurasi komunitas — cari judul favoritmu, buka koleksi, atau salin ke pustakamu.
            </p>
            {!isLoading && !isError && stats.totalCollections > 0 && (
              <div className="flex items-center gap-2 pt-1 text-xs font-medium text-muted-foreground tabular-nums">
                <span>{stats.totalCollections} koleksi</span>
                <span className="opacity-40">•</span>
                <span>{stats.totalItems} judul</span>
                <span className="opacity-40">•</span>
                <span>{stats.totalCurators} kurator</span>
              </div>
            )}
          </div>

          <Button
            asChild
            variant="outline"
            className="rounded-xl h-10 px-4 gap-2 font-medium self-start md:self-auto shrink-0 border-border hover:bg-accent"
          >
            <Link to="/collections">
              <Plus className="h-4 w-4 text-primary" />
              <span>Bagikan Koleksimu</span>
            </Link>
          </Button>
        </header>

        {/* Utility Discovery Toolbar */}
        <div className="py-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Smart Search (Collection, Curator, or Nested Movie/TV Title) */}
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari koleksi, film di dalamnya, atau @kurator..."
                aria-label="Cari koleksi bersama"
                className="pl-10 pr-9 h-10 rounded-xl bg-muted/50 border-border/60 focus-visible:bg-background text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Sort & View Switcher */}
            <div className="flex items-center gap-2.5">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SharedCollectionSort)}
              >
                <SelectTrigger
                  aria-label="Urutkan koleksi"
                  className="w-[175px] h-10 rounded-xl bg-muted/50 border-border/60 text-xs font-medium"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Terbaru Dibagikan</SelectItem>
                  <SelectItem value="items_desc">Terbanyak Judul</SelectItem>
                  <SelectItem value="rating_desc">Rating Tertinggi</SelectItem>
                  <SelectItem value="title_asc">Nama A–Z</SelectItem>
                </SelectContent>
              </Select>

              <div
                className="flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/60"
                role="group"
                aria-label="Mode tampilan"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('grid')}
                  aria-label="Tampilan Grid"
                  aria-pressed={viewMode === 'grid'}
                  className={cn(
                    'h-8 w-8 rounded-lg transition-colors',
                    viewMode === 'grid'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('list')}
                  aria-label="Tampilan List"
                  aria-pressed={viewMode === 'list'}
                  className={cn(
                    'h-8 w-8 rounded-lg transition-colors',
                    viewMode === 'list'
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Filter Chips + Active Curator Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterChips.map((chip) => {
                const isActive = activeFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setActiveFilter(chip.key)}
                    aria-pressed={isActive}
                    className={cn(
                      'h-8 rounded-lg px-3 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                        : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}

              {activeCurator && (
                <button
                  type="button"
                  onClick={() => setActiveCurator(null)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15 transition-colors"
                >
                  <span>Kurator: @{activeCurator}</span>
                  <X className="h-3 w-3" />
                </button>
              )}

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </Button>
              )}
            </div>

            {!isLoading && !isError && collections.length > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {filteredMatches.length === collections.length
                  ? `${collections.length} koleksi tersedia`
                  : `Menampilkan ${filteredMatches.length} dari ${collections.length} koleksi`}
              </span>
            )}
          </div>
        </div>

        {/* Content Region */}
        {isLoading ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border/60 bg-card p-3.5 space-y-3 animate-pulse"
                >
                  <div className="aspect-[16/9] w-full rounded-xl bg-muted" />
                  <div className="h-4 w-2/3 rounded bg-muted" />
                  <div className="h-3 w-full rounded bg-muted/70" />
                  <div className="h-8 w-full rounded-lg bg-muted/50" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 rounded-2xl border border-border/60 bg-card animate-pulse"
                />
              ))}
            </div>
          )
        ) : isError ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card/60 py-16 px-6 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-destructive/80" />
            <h2 className="text-base font-semibold text-foreground">
              Gagal memuat koleksi bersama
            </h2>
            <p className="text-sm text-muted-foreground max-w-sm">
              Koneksi ke server sedang bermasalah. Coba muat ulang beberapa saat lagi.
            </p>
            <Button onClick={() => refetch()} variant="outline" className="rounded-xl">
              Coba Lagi
            </Button>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/30 py-20 px-6 text-center space-y-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/70 border border-border/60">
              <LibraryBig className="h-6 w-6 text-muted-foreground/60" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">
              {hasActiveFilters ? 'Tidak ada koleksi yang cocok' : 'Belum ada koleksi publik'}
            </h2>
            <p className="text-sm text-muted-foreground max-w-md">
              {hasActiveFilters
                ? 'Coba kata kunci lain (judul koleksi, nama film, atau @kurator) atau reset filter yang aktif.'
                : 'Jadilah yang pertama membagikan koleksi film pilihanmu dari halaman Koleksi.'}
            </p>
            {hasActiveFilters ? (
              <Button onClick={resetFilters} variant="outline" className="rounded-xl gap-2 mt-1">
                <RotateCcw className="h-4 w-4" />
                Reset Filter
              </Button>
            ) : (
              <Button asChild className="rounded-xl gap-2 mt-1">
                <Link to="/collections">
                  <Plus className="h-4 w-4" />
                  Bagikan Koleksimu
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedMatches.map(({ collection, matchedItemTitle }, idx) => (
                  <SharedCollectionCard
                    key={collection.id}
                    collection={collection}
                    matchedItemTitle={matchedItemTitle}
                    variant="grid"
                    priority={safePage === 1 && idx < 3}
                    onSelect={handleOpenCollection}
                    onCuratorClick={handleCuratorClick}
                    onCopyLink={handleCopyLink}
                    isCopied={copiedId === collection.id}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {paginatedMatches.map(({ collection, matchedItemTitle }, idx) => (
                  <SharedCollectionCard
                    key={collection.id}
                    collection={collection}
                    matchedItemTitle={matchedItemTitle}
                    variant="list"
                    priority={safePage === 1 && idx < 3}
                    onSelect={handleOpenCollection}
                    onCuratorClick={handleCuratorClick}
                    onCopyLink={handleCopyLink}
                    isCopied={copiedId === collection.id}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-10">
                <Pagination>
                  <PaginationContent className="bg-card border border-border/70 p-1 rounded-xl">
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        className={cn(
                          'rounded-lg cursor-pointer',
                          safePage === 1 && 'pointer-events-none opacity-40'
                        )}
                      />
                    </PaginationItem>

                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const page = idx + 1;
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= safePage - 1 && page <= safePage + 1)
                      ) {
                        return (
                          <PaginationItem key={page}>
                            <PaginationLink
                              onClick={() => setCurrentPage(page)}
                              isActive={safePage === page}
                              className={cn(
                                'rounded-lg cursor-pointer',
                                safePage === page &&
                                  'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground font-semibold'
                              )}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        );
                      }
                      if (page === safePage - 2 || page === safePage + 2) {
                        return (
                          <PaginationItem key={page}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        );
                      }
                      return null;
                    })}

                    <PaginationItem>
                      <PaginationNext
                        onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                        className={cn(
                          'rounded-lg cursor-pointer',
                          safePage === totalPages && 'pointer-events-none opacity-40'
                        )}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SharedFilms;
