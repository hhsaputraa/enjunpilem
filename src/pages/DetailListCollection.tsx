import { FormEvent, memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Film,
  LayoutGrid,
  List,
  Loader2,
  Play,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { TMDBMediaItem } from '@/types/tmdb';
import { getImageUrl, getResponsiveImageUrl } from '@/services/tmdb';
import { MovieCard } from '@/components/MovieCard';
import { PosterCard } from '@/components/mobile/PosterCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import { PageLayout } from '@/components/mobile/MobileLayout';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';
import { cn } from '@/lib/utils';

export const ITEMS_PER_PAGE = 24;
const DEFAULT_SOURCE_PAGE_SIZE = 20;

interface DetailListCollectionProps {
  title: string;
  subtitle?: string | null;
  queryFn: (page: number) => Promise<{ items: TMDBMediaItem[]; totalPages: number }>;
  queryKey: string;
  collectionId: string;
}

type SortOption = 'default' | 'rating_desc' | 'year_desc' | 'title_asc';
type TypeFilter = 'all' | 'movie' | 'tv';
type ViewMode = 'grid' | 'list';

/**
 * Mengonversi sumber paginasi apa pun (TMDB 20/hal, Supabase 20/hal, atau koleksi 1 halaman)
 * menjadi tepat `pageSize` (24) item per halaman secara konsisten tanpa duplikat.
 */
export async function fetchNormalizedCatalogPage(
  queryFn: (page: number) => Promise<{ items: TMDBMediaItem[]; totalPages: number }>,
  uiPage: number,
  pageSize: number = ITEMS_PER_PAGE
): Promise<{ items: TMDBMediaItem[]; totalPages: number }> {
  const safeUiPage = Math.max(1, Math.floor(uiPage));
  const startGlobal = (safeUiPage - 1) * pageSize;
  const endGlobal = startGlobal + pageSize;

  const startSourcePage = Math.floor(startGlobal / DEFAULT_SOURCE_PAGE_SIZE) + 1;
  const endSourcePage = Math.floor((endGlobal - 1) / DEFAULT_SOURCE_PAGE_SIZE) + 1;

  // Fetch halaman sumber pertama untuk mengetahui jumlah total halaman sumber
  const firstRes = await queryFn(startSourcePage);
  const firstItems = firstRes?.items || [];
  const sourceTotalPages = Math.max(1, firstRes?.totalPages || 1);

  // Kasus koleksi 1 halaman (misal TMDB Franchise atau Manual Curated)
  if (sourceTotalPages === 1) {
    const uiTotalPages = Math.max(1, Math.ceil(firstItems.length / pageSize));
    return {
      items: firstItems.slice(startGlobal, endGlobal),
      totalPages: uiTotalPages,
    };
  }

  // Hitung total halaman versi 24 item/hal dari sumber multi-halaman
  const estimatedTotalItems = sourceTotalPages * DEFAULT_SOURCE_PAGE_SIZE;
  const uiTotalPages = Math.max(1, Math.ceil(estimatedTotalItems / pageSize));

  // Jika butuh halaman sumber ke-2 untuk melengkapi 24 item
  let combined: TMDBMediaItem[] = [...firstItems];
  let lastFetchedSourcePage = startSourcePage;

  if (endSourcePage > startSourcePage && endSourcePage <= sourceTotalPages) {
    const secondRes = await queryFn(endSourcePage);
    combined = [...combined, ...(secondRes?.items || [])];
    lastFetchedSourcePage = endSourcePage;
  }

  const offsetInFirst = startGlobal - (startSourcePage - 1) * DEFAULT_SOURCE_PAGE_SIZE;
  const slicedRaw =
    offsetInFirst < combined.length ? combined.slice(offsetInFirst) : combined;

  // Dedupe agar tidak ada kartu kembar bila urutan trending bergeser antar request
  const seen = new Set<string>();
  const deduped: TMDBMediaItem[] = [];
  const pushUnique = (list: TMDBMediaItem[]) => {
    for (const item of list) {
      if (!item || !item.id) continue;
      const key = `${getSafeMediaType(item)}-${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
      if (deduped.length >= pageSize) break;
    }
  };

  pushUnique(slicedRaw);

  // Jika setelah dedupe masih kurang dari 24 dan masih tersedia halaman sumber berikutnya,
  // ambil 1 halaman tambahan untuk memaksa genap 24 item.
  if (deduped.length < pageSize && lastFetchedSourcePage < sourceTotalPages) {
    const extraRes = await queryFn(lastFetchedSourcePage + 1);
    pushUnique(extraRes?.items || []);
  }

  return {
    items: deduped.slice(0, pageSize),
    totalPages: uiTotalPages,
  };
}

// ─── MEMOIZED EDITORIAL LIST ROW (Desktop & Mobile) ──────────────────────────
const CatalogListRow = memo(
  ({
    item,
    compact = false,
    priority = false,
  }: {
    item: TMDBMediaItem;
    compact?: boolean;
    priority?: boolean;
  }) => {
    const mediaType = getSafeMediaType(item);
    const title = getSafeTitle(item);
    const year = getSafeYear(item);
    const rating = getSafeRating(item);
    const hasRating = typeof item?.vote_average === 'number' && item.vote_average > 0;
    const posterUrl = item?.poster_path ? getResponsiveImageUrl(item.poster_path) : '';

    return (
      <Link
        to={`/${mediaType}/${item.id}`}
        className={cn(
          'group flex items-stretch gap-4 rounded-xl border border-border/60 bg-card/60 hover:bg-card hover:border-foreground/20 transition-colors',
          compact ? 'p-3' : 'p-3.5 sm:p-4'
        )}
      >
        <div
          className={cn(
            'relative aspect-[2/3] rounded-lg overflow-hidden bg-muted shrink-0 ring-1 ring-border/40',
            compact ? 'w-[72px]' : 'w-[84px] sm:w-[96px]'
          )}
        >
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={title}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
              <Film className="h-5 w-5" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
              <span className="uppercase tracking-wider text-foreground/80">
                {mediaType === 'tv' ? 'Serial TV' : 'Film'}
              </span>
              {year && (
                <>
                  <span className="opacity-40">•</span>
                  <span>{year}</span>
                </>
              )}
              {hasRating && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="inline-flex items-center gap-0.5 text-foreground font-semibold">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {rating}
                  </span>
                </>
              )}
            </div>

            <h3
              className={cn(
                'font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1',
                compact ? 'text-sm' : 'text-base sm:text-lg'
              )}
            >
              {title}
            </h3>

            {item?.overview && (
              <p
                className={cn(
                  'text-muted-foreground leading-relaxed',
                  compact ? 'text-xs line-clamp-2' : 'text-xs sm:text-sm line-clamp-2'
                )}
              >
                {item.overview}
              </p>
            )}
          </div>

          {!compact && (
            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                <Play className="h-3 w-3 fill-current" />
                Lihat detail &amp; tonton
              </span>
            </div>
          )}
        </div>
      </Link>
    );
  }
);
CatalogListRow.displayName = 'CatalogListRow';

// Helper untuk nomor halaman pintar dengan ellipsis
const getPaginationTokens = (current: number, total: number): Array<number | 'ellipsis'> => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
};

// ─── JUMP-TO-PAGE VALIDATED INPUT (Desktop & Mobile) ─────────────────────────
const JumpToPageForm = ({
  totalPages,
  currentPage,
  disabled,
  onJump,
  compact = false,
}: {
  totalPages: number;
  currentPage: number;
  disabled: boolean;
  onJump: (page: number) => void;
  compact?: boolean;
}) => {
  const [value, setValue] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setErrorMsg(null);
  }, [currentPage, totalPages]);

  const handleChange = (raw: string) => {
    // Hanya terima karakter angka
    const digitsOnly = raw.replace(/[^\d]/g, '');
    setValue(digitsOnly);

    if (!digitsOnly) {
      setErrorMsg(null);
      return;
    }

    const num = Number(digitsOnly);
    if (num < 1) {
      setErrorMsg('Minimal halaman 1');
    } else if (num > totalPages) {
      setErrorMsg(`Maksimal halaman ${totalPages}`);
    } else {
      setErrorMsg(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setErrorMsg(`Masukkan 1–${totalPages}`);
      return;
    }

    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 1) {
      setErrorMsg('Minimal halaman 1');
      return;
    }
    if (num > totalPages) {
      setErrorMsg(`Halaman maksimal ${totalPages}`);
      return;
    }

    setErrorMsg(null);
    setValue('');
    onJump(num);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn('flex flex-col', compact ? 'items-center gap-1.5' : 'items-end gap-1')}
    >
      <div className="flex items-center gap-2">
        <label
          htmlFor={compact ? 'jump-page-mobile' : 'jump-page-desktop'}
          className="text-xs text-muted-foreground whitespace-nowrap"
        >
          Ke halaman
        </label>
        <Input
          id={compact ? 'jump-page-mobile' : 'jump-page-desktop'}
          type="text"
          inputMode="numeric"
          enterKeyHint="go"
          pattern="[0-9]*"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          disabled={disabled}
          placeholder={`1–${totalPages}`}
          aria-label="Loncat ke halaman"
          aria-invalid={Boolean(errorMsg)}
          className={cn(
            'w-[88px] text-center text-xs tabular-nums rounded-lg bg-muted/50 border-border/70 focus-visible:bg-background',
            compact ? 'h-10' : 'h-9',
            errorMsg && 'border-destructive focus-visible:ring-destructive/30'
          )}
        />
      </div>
      {errorMsg && (
        <p role="alert" className="text-[11px] font-medium text-destructive">
          {errorMsg}
        </p>
      )}
    </form>
  );
};

const DetailListCollection = ({
  title,
  subtitle,
  queryFn,
  queryKey,
  collectionId,
}: DetailListCollectionProps) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawPage = Number(searchParams.get('page') || '1');
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const normalizedQueryFn = useCallback(
    (page: number) => fetchNormalizedCatalogPage(queryFn, page, ITEMS_PER_PAGE),
    [queryFn]
  );

  // Main query: tepat 24 item per halaman + keepPreviousData agar bebas kedip
  const { data, isLoading, isFetching, isPlaceholderData, error, refetch } = useQuery({
    queryKey: [queryKey, collectionId, 'page24', currentPage],
    queryFn: () => normalizedQueryFn(currentPage),
    placeholderData: keepPreviousData,
    staleTime: 10 * 60 * 1000,
  });

  const rawItems = useMemo(() => data?.items || [], [data?.items]);
  const totalPages = Math.max(1, data?.totalPages || 1);

  // Gunakan { replace: true } agar pindah halaman pagination TIDAK menumpuk history stack.
  // Hasilnya: tombol Kembali langsung pulang ke halaman asal (Beranda/Movies/TV Shows),
  // sedangkan Back dari halaman detail film tetap mendarat di ?page=N terakhir!
  const setPage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(1, Math.min(totalPages, Math.floor(nextPage)));
      if (safePage === currentPage) return;
      const nextParams = new URLSearchParams(searchParams);
      if (safePage === 1) {
        nextParams.delete('page');
      } else {
        nextParams.set('page', String(safePage));
      }
      setSearchParams(nextParams, { replace: true });
    },
    [currentPage, totalPages, searchParams, setSearchParams]
  );

  // Jika user membuka URL ?page=9999 yang melebihi totalPages sebenarnya, clamp otomatis dengan replace
  useEffect(() => {
    if (!isLoading && !isPlaceholderData && currentPage > totalPages) {
      const nextParams = new URLSearchParams(searchParams);
      if (totalPages === 1) {
        nextParams.delete('page');
      } else {
        nextParams.set('page', String(totalPages));
      }
      setSearchParams(nextParams, { replace: true });
    }
  }, [isLoading, isPlaceholderData, currentPage, totalPages, searchParams, setSearchParams]);

  // Tombol Kembali yang aman: langsung pulang ke halaman asal (bukan halaman pagination sebelumnya)
  const handleGoBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    if (collectionId.startsWith('movies-')) {
      navigate('/navmovies');
    } else if (collectionId.startsWith('tv-')) {
      navigate('/navtvshows');
    } else {
      navigate('/');
    }
  }, [navigate, collectionId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage, collectionId]);

  useEffect(() => {
    setSearchQuery('');
    setSortBy('default');
    setTypeFilter('all');
  }, [collectionId]);

  // Auto-prefetch halaman berikutnya di background untuk navigasi 0ms
  useEffect(() => {
    if (!isPlaceholderData && currentPage < totalPages) {
      const nextPage = currentPage + 1;
      queryClient.prefetchQuery({
        queryKey: [queryKey, collectionId, 'page24', nextPage],
        queryFn: () => normalizedQueryFn(nextPage),
        staleTime: 10 * 60 * 1000,
      });
    }
  }, [currentPage, totalPages, isPlaceholderData, queryKey, collectionId, normalizedQueryFn, queryClient]);

  const hasMixedTypes = useMemo(() => {
    let hasMovie = false;
    let hasTv = false;
    for (const item of rawItems) {
      const t = getSafeMediaType(item);
      if (t === 'movie') hasMovie = true;
      if (t === 'tv') hasTv = true;
      if (hasMovie && hasTv) return true;
    }
    return false;
  }, [rawItems]);

  const displayedItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const filtered = rawItems.filter((item) => {
      if (typeFilter !== 'all' && getSafeMediaType(item) !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const safeTitle = getSafeTitle(item).toLowerCase();
      const safeYear = getSafeYear(item);
      return safeTitle.includes(q) || safeYear.includes(q);
    });

    if (sortBy === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating_desc') {
        return (b.vote_average ?? 0) - (a.vote_average ?? 0);
      }
      if (sortBy === 'year_desc') {
        const ya = Number(getSafeYear(a) || 0);
        const yb = Number(getSafeYear(b) || 0);
        return yb - ya;
      }
      return getSafeTitle(a).localeCompare(getSafeTitle(b));
    });
  }, [rawItems, deferredSearch, typeFilter, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== '' || typeFilter !== 'all' || sortBy !== 'default';

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setSortBy('default');
  };

  const ambientBackdrop = useMemo(() => {
    const candidate = rawItems.find((item) => item?.backdrop_path);
    return candidate?.backdrop_path ? getImageUrl(candidate.backdrop_path, 'w780') : null;
  }, [rawItems]);

  // ─── ERROR STATE ────────────────────────────────────────────────────────────
  if (error) {
    const errorContent = (
      <div className="flex flex-col items-center justify-center py-24 px-6 text-center max-w-md mx-auto space-y-4">
        <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
          <Film className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-foreground">Gagal memuat katalog</h2>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : 'Terjadi gangguan jaringan saat mengambil data.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 pt-1">
          <Button variant="outline" onClick={handleGoBack} className="rounded-lg">
            Kembali
          </Button>
          <Button onClick={() => refetch()} className="rounded-lg gap-1.5">
            <RotateCcw className="h-4 w-4" />
            Coba Lagi
          </Button>
        </div>
      </div>
    );

    if (isMobile) {
      return (
        <PageLayout title={title || 'Koleksi'} showBackButton>
          {errorContent}
        </PageLayout>
      );
    }
    return <div className="min-h-screen bg-background">{errorContent}</div>;
  }

  // ─── MOBILE VIEW (Dual-Tree Parity) ─────────────────────────────────────────
  if (isMobile) {
    return (
      <PageLayout
        title={title}
        showBackButton
        actions={
          <div className="flex items-center gap-1 bg-muted/70 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan grid"
              className={cn(
                'p-1.5 rounded-md transition-colors',
                viewMode === 'grid'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground'
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Tampilan list"
              className={cn(
                'p-1.5 rounded-md transition-colors',
                viewMode === 'list'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground'
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        }
      >
        <div className="h-0.5 w-full bg-transparent overflow-hidden">
          {isFetching && !isLoading && (
            <div className="h-full w-1/2 bg-primary animate-pulse rounded-full mx-auto" />
          )}
        </div>

        <div className="px-4 py-3 pb-20 pb-safe-bottom space-y-4">
          {subtitle && (
            <p className="text-xs text-muted-foreground leading-relaxed">{subtitle}</p>
          )}

          {/* Compact Search & Sort Bar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari di halaman ini..."
                className="pl-9 pr-8 h-10 rounded-xl bg-muted/50 border-transparent focus-visible:bg-background focus-visible:border-border text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger
                aria-label="Urutkan"
                className="w-[124px] h-10 rounded-xl bg-muted/50 border-transparent text-xs font-medium shrink-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="rating_desc">Rating Tertinggi</SelectItem>
                <SelectItem value="year_desc">Terbaru</SelectItem>
                <SelectItem value="title_asc">Judul A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasMixedTypes && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-muted/60">
              {(
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'movie', label: 'Film' },
                  { key: 'tv', label: 'Serial TV' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTypeFilter(tab.key)}
                  className={cn(
                    'min-h-[36px] rounded-lg text-xs font-medium transition-colors',
                    typeFilter === tab.key
                      ? 'bg-background text-foreground shadow-sm font-semibold'
                      : 'text-muted-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            viewMode === 'grid' ? (
              <div className="grid grid-cols-2 gap-3.5">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-muted/60 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-28 bg-muted/60 rounded-xl animate-pulse" />
                ))}
              </div>
            )
          ) : displayedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-semibold text-foreground">Tidak ada judul yang cocok</p>
              <p className="text-xs text-muted-foreground">
                Coba ubah kata kunci atau reset filter yang aktif.
              </p>
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={resetFilters} className="rounded-lg">
                  Reset Filter
                </Button>
              )}
            </div>
          ) : (
            <div
              className={cn(
                'transition-opacity duration-200',
                isPlaceholderData && 'opacity-60 pointer-events-none'
              )}
              style={{ contentVisibility: 'auto' }}
            >
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                  {displayedItems.map((item, idx) => {
                    const mediaType = getSafeMediaType(item);
                    return (
                      <PosterCard
                        key={`${mediaType}-${item.id}`}
                        id={String(item.id)}
                        title={getSafeTitle(item)}
                        poster={item.poster_path ? getResponsiveImageUrl(item.poster_path) : ''}
                        type={mediaType}
                        rating={item.vote_average}
                        year={getSafeYear(item)}
                        size="responsive"
                        priority={idx < 6}
                        onClick={() => navigate(`/${mediaType}/${item.id}`)}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {displayedItems.map((item, idx) => (
                    <CatalogListRow
                      key={`${getSafeMediaType(item)}-${item.id}`}
                      item={item}
                      compact
                      priority={idx < 4}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mobile Pagination + Jump to Page */}
          {!isLoading && totalPages > 1 && (
            <div className="pt-4 flex flex-col items-center gap-3">
              <div className="flex items-center justify-between w-full max-w-[300px] bg-card border border-border/70 rounded-xl p-1.5">
                <Button
                  type="button"
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage <= 1 || isFetching}
                  variant="ghost"
                  size="icon"
                  aria-label="Halaman sebelumnya"
                  className="rounded-lg h-11 w-11"
                >
                  <ChevronLeft className="h-5 w-5" />
                </Button>

                <div className="text-center">
                  <span className="text-xs font-semibold tabular-nums text-foreground">
                    Hal {currentPage}{' '}
                    <span className="text-muted-foreground font-normal">dari {totalPages}</span>
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage >= totalPages || isFetching}
                  variant="ghost"
                  size="icon"
                  aria-label="Halaman berikutnya"
                  className="rounded-lg h-11 w-11"
                >
                  {isFetching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ChevronRight className="h-5 w-5" />
                  )}
                </Button>
              </div>

              <JumpToPageForm
                totalPages={totalPages}
                currentPage={currentPage}
                disabled={isFetching}
                onJump={setPage}
                compact
              />
            </div>
          )}
        </div>
      </PageLayout>
    );
  }

  // ─── DESKTOP VIEW ───────────────────────────────────────────────────────────
  const pageTokens = getPaginationTokens(currentPage, totalPages);

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      {ambientBackdrop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[340px] overflow-hidden opacity-[0.14] dark:opacity-[0.18]"
        >
          <img
            src={ambientBackdrop}
            alt=""
            className="w-full h-full object-cover object-center blur-2xl scale-105"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/75 to-background" />
        </div>
      )}

      <div className="sticky top-16 z-30 h-0.5 w-full overflow-hidden">
        {isFetching && !isLoading && (
          <div className="h-full w-1/3 bg-primary animate-pulse mx-auto rounded-full" />
        )}
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-8 pt-7 pb-16">
        <header className="space-y-4 pb-7 border-b border-border/60">
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali</span>
          </button>

          <div className="space-y-1.5 min-w-0">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </header>

        {/* Utility Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-5">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-[280px]">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter judul atau tahun..."
                className="pl-9 pr-8 h-9 rounded-lg bg-muted/50 border-border/60 focus-visible:bg-background text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasMixedTypes && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/50">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'movie', label: 'Film' },
                    { key: 'tv', label: 'Serial TV' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTypeFilter(tab.key)}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                      typeFilter === tab.key
                        ? 'bg-background text-foreground shadow-sm font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-muted-foreground hover:text-foreground underline underline-offset-4 px-1"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 self-end md:self-auto">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger
                aria-label="Urutkan katalog"
                className="w-[170px] h-9 rounded-lg bg-muted/50 border-border/60 text-xs font-medium"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Urutan Asli</SelectItem>
                <SelectItem value="rating_desc">Rating Tertinggi</SelectItem>
                <SelectItem value="year_desc">Rilis Terbaru</SelectItem>
                <SelectItem value="title_asc">Judul A–Z</SelectItem>
              </SelectContent>
            </Select>

            <div className="inline-flex items-center p-0.5 rounded-lg bg-muted/60 border border-border/50">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan Grid"
                className={cn(
                  'p-1.5 rounded-md transition-colors',
                  viewMode === 'grid'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Tampilan List"
                className={cn(
                  'p-1.5 rounded-md transition-colors',
                  viewMode === 'list'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Grid / Editorial List (24 items = 6×4 on xl, 4×6 on lg, 3×8 on md) */}
        {isLoading ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
              {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                <div key={i} className="aspect-[2/3] w-full rounded-xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-36 w-full rounded-xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          )
        ) : displayedItems.length === 0 ? (
          <div className="py-24 text-center space-y-3 border border-dashed border-border/70 rounded-2xl">
            <p className="text-base font-semibold text-foreground">
              Tidak ada judul yang sesuai filter
            </p>
            <p className="text-sm text-muted-foreground">
              Coba kata kunci lain atau bersihkan filter untuk melihat seluruh isi halaman ini.
            </p>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={resetFilters} className="rounded-lg">
                Reset Filter
              </Button>
            )}
          </div>
        ) : (
          <div
            className={cn(
              'transition-opacity duration-200',
              isPlaceholderData && 'opacity-60 pointer-events-none'
            )}
            style={{ contentVisibility: 'auto' }}
          >
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5 gap-y-7">
                {displayedItems.map((item, idx) => {
                  const mediaType = getSafeMediaType(item);
                  return (
                    <MovieCard
                      key={`${mediaType}-${item.id}`}
                      id={Number(item.id)}
                      title={getSafeTitle(item)}
                      posterPath={item.poster_path || ''}
                      overview={item.overview || ''}
                      mediaType={mediaType}
                      voteAverage={item.vote_average}
                      releaseDate={item.release_date || item.first_air_date}
                      priority={idx < 6}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {displayedItems.map((item, idx) => (
                  <CatalogListRow
                    key={`${getSafeMediaType(item)}-${item.id}`}
                    item={item}
                    priority={idx < 6}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pagination Footer + Custom Jump-to-Page */}
        {!isLoading && totalPages > 1 && (
          <nav
            aria-label="Navigasi halaman katalog"
            className="mt-14 pt-6 border-t border-border/60 flex flex-col lg:flex-row items-center justify-between gap-4"
          >
            <p className="text-xs text-muted-foreground tabular-nums">
              Halaman <strong className="text-foreground">{currentPage}</strong> dari{' '}
              <strong className="text-foreground">{totalPages}</strong>
            </p>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1 || isFetching}
                className="h-9 px-3 rounded-lg gap-1 text-xs font-medium"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Sebelumnya</span>
              </Button>

              <div className="hidden sm:flex items-center gap-1 px-1">
                {pageTokens.map((token, idx) =>
                  token === 'ellipsis' ? (
                    <span
                      key={`el-${idx}`}
                      className="w-8 text-center text-xs text-muted-foreground select-none"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={token}
                      type="button"
                      onClick={() => setPage(token)}
                      disabled={isFetching || token === currentPage}
                      aria-current={token === currentPage ? 'page' : undefined}
                      className={cn(
                        'h-9 min-w-[36px] px-2.5 rounded-lg text-xs font-medium tabular-nums transition-colors',
                        token === currentPage
                          ? 'bg-foreground text-background font-semibold'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      {token}
                    </button>
                  )
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= totalPages || isFetching}
                className="h-9 px-3 rounded-lg gap-1 text-xs font-medium"
              >
                <span>Berikutnya</span>
                {isFetching ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </div>

            <JumpToPageForm
              totalPages={totalPages}
              currentPage={currentPage}
              disabled={isFetching}
              onJump={setPage}
            />
          </nav>
        )}
      </div>
    </div>
  );
};

export default DetailListCollection;
