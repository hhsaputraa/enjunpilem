import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import {
  Eye,
  Film,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AccentColor,
  LayoutType,
  PageKey,
  PageSection,
  PageSectionInput,
  PageSectionItemInput,
  QuickChipItem,
  SectionSourceConfig,
  SourceType,
  TMDBPresetKey,
  VisibleOn,
} from '@/types/cms';
import { ACCENT_COLOR_MAP, CMS_ICON_NAMES, getCmsIcon } from '@/lib/cmsIcons';
import { getSharedCollectionsForAdmin, slugifySection } from '@/services/cms';
import {
  getAccountLists,
  getImageUrl,
  searchTMDBCollections,
  TMDBCollectionSearchResult,
} from '@/services/tmdb';
import { DiscoverFilterBuilder } from './DiscoverFilterBuilder';
import { ManualItemsPicker } from './ManualItemsPicker';
import { SectionLivePreview } from './SectionLivePreview';
import { cn } from '@/lib/utils';

const sectionSchema = z.object({
  title: z.string().trim().min(2, 'Judul minimal 2 karakter').max(80, 'Judul maksimal 80 karakter'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug minimal 2 karakter')
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)'),
});

interface SectionEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pageKey: PageKey;
  initialSection?: PageSection | null;
  nextSortOrder: number;
  onSave: (payload: {
    id?: string;
    input: PageSectionInput;
    manualItems?: PageSectionItemInput[];
  }) => Promise<void>;
  isSaving?: boolean;
}

const LAYOUT_OPTIONS: Array<{ value: LayoutType; label: string; desc: string }> = [
  { value: 'poster_row', label: 'Poster Row', desc: 'Deretan poster vertikal 2:3 standar' },
  { value: 'ranked_top10', label: 'Top 10 Ranked', desc: 'Poster dengan angka peringkat 1–10 raksasa' },
  { value: 'backdrop_row', label: 'Backdrop 16:9', desc: 'Kartu widescreen sinematik + sinopsis' },
  { value: 'featured_spotlight', label: 'Spotlight Banner', desc: 'Sorotan lebar penuh 1–3 judul pilihan' },
  { value: 'bento_showcase', label: 'Bento Grid', desc: '1 kartu besar + 4 kartu pendukung' },
  { value: 'hero', label: 'Hero Carousel', desc: 'Banner utama paling atas halaman (maks 5 slide)' },
  { value: 'quick_chips', label: 'Quick Chips', desc: 'Baris tombol pill kategori / mood cepat' },
];

const SOURCE_OPTIONS: Array<{ value: SourceType; label: string; desc: string }> = [
  { value: 'tmdb_discover', label: 'TMDB Discover Builder', desc: 'Filter genre, negara, studio, network, rating' },
  { value: 'tmdb_preset', label: 'TMDB Preset', desc: 'Trending, Now Playing, Upcoming, Top Rated, dll.' },
  { value: 'tmdb_list', label: 'TMDB Account List', desc: 'List kurasi dari akun TMDB kamu' },
  { value: 'tmdb_collection', label: 'Franchise TMDB', desc: 'Seri film resmi (Harry Potter, LOTR, dll.)' },
  { value: 'supabase_collection', label: 'Koleksi Supabase', desc: 'Angkat koleksi buatanmu / komunitas' },
  { value: 'manual_curated', label: 'Kurasi Manual', desc: 'Pilih film/serial satu per satu + custom tagline' },
];

const TMDB_PRESETS: Array<{ value: TMDBPresetKey; label: string }> = [
  { value: 'trending_all_day', label: 'Trending Hari Ini (Semua)' },
  { value: 'trending_all_week', label: 'Trending Minggu Ini (Semua)' },
  { value: 'trending_movie_day', label: 'Trending Hari Ini (Film)' },
  { value: 'trending_movie_week', label: 'Trending Minggu Ini (Film)' },
  { value: 'trending_tv_day', label: 'Trending Hari Ini (Serial TV)' },
  { value: 'trending_tv_week', label: 'Trending Minggu Ini (Serial TV)' },
  { value: 'now_playing', label: 'Sedang Tayang di Bioskop (Now Playing)' },
  { value: 'upcoming_movies', label: 'Segera Tayang (Upcoming Movies)' },
  { value: 'popular_movies', label: 'Film Populer' },
  { value: 'top_rated_movies', label: 'Film Rating Tertinggi' },
  { value: 'airing_today_tv', label: 'Serial Tayang Hari Ini (Airing Today)' },
  { value: 'on_the_air_tv', label: 'Serial Sedang Berjalan (On The Air)' },
  { value: 'popular_tv', label: 'Serial TV Populer' },
  { value: 'top_rated_tv', label: 'Serial TV Rating Tertinggi' },
];

const ACCENT_DOT_BG: Record<AccentColor, string> = {
  primary: 'bg-primary',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  cyan: 'bg-cyan-500',
  violet: 'bg-violet-500',
  emerald: 'bg-emerald-500',
  blue: 'bg-blue-500',
};

const toDateTimeLocal = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const SectionEditorModal: React.FC<SectionEditorModalProps> = ({
  open,
  onOpenChange,
  pageKey,
  initialSection,
  nextSortOrder,
  onSave,
  isSaving = false,
}) => {
  const isEditing = Boolean(initialSection?.id);
  const [activeTab, setActiveTab] = useState<'appearance' | 'source' | 'preview'>('appearance');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [icon, setIcon] = useState('Film');
  const [accentColor, setAccentColor] = useState<string>('primary');
  const [layoutType, setLayoutType] = useState<LayoutType>('poster_row');
  const [sourceType, setSourceType] = useState<SourceType>('tmdb_discover');
  const [sourceConfig, setSourceConfig] = useState<SectionSourceConfig>({
    media_type: pageKey === 'tv' ? 'tv' : 'movie',
    sort_by: 'popularity.desc',
    max_items: 12,
  });
  const [manualItems, setManualItems] = useState<PageSectionItemInput[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [showViewAll, setShowViewAll] = useState(true);
  const [visibleOn, setVisibleOn] = useState<VisibleOn>('all');
  const [scheduleStart, setScheduleStart] = useState('');
  const [scheduleEnd, setScheduleEnd] = useState('');

  // Franchise search state
  const [franchiseQuery, setFranchiseQuery] = useState('');
  const [franchiseResults, setFranchiseResults] = useState<TMDBCollectionSearchResult[]>([]);
  const [searchingFranchise, setSearchingFranchise] = useState(false);

  // Quick chips editor helper
  const [newChipLabel, setNewChipLabel] = useState('');
  const [newChipGenreId, setNewChipGenreId] = useState('');
  const [newChipLang, setNewChipLang] = useState('');

  const { data: accountLists = [] } = useQuery({
    queryKey: ['tmdb-account-lists-admin'],
    queryFn: getAccountLists,
    enabled: open && sourceType === 'tmdb_list',
    staleTime: 10 * 60 * 1000,
  });

  const { data: supabaseCollections = [] } = useQuery({
    queryKey: ['supabase-collections-admin'],
    queryFn: getSharedCollectionsForAdmin,
    enabled: open && sourceType === 'supabase_collection',
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (!open) return;
    setActiveTab('appearance');
    setErrorMsg(null);
    setFranchiseQuery('');
    setFranchiseResults([]);

    if (initialSection) {
      setTitle(initialSection.title);
      setSlug(initialSection.slug);
      setSlugTouched(true);
      setSubtitle(initialSection.subtitle || '');
      setBadgeText(initialSection.badge_text || '');
      setIcon(initialSection.icon || 'Film');
      setAccentColor(initialSection.accent_color || 'primary');
      setLayoutType(initialSection.layout_type);
      setSourceType(initialSection.source_type);
      setSourceConfig(initialSection.source_config || { max_items: 12 });
      setManualItems(
        (initialSection.page_section_items || []).map((item, idx) => ({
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
        }))
      );
      setIsActive(initialSection.is_active);
      setShowViewAll(initialSection.show_view_all);
      setVisibleOn(initialSection.visible_on || 'all');
      setScheduleStart(toDateTimeLocal(initialSection.schedule_start));
      setScheduleEnd(toDateTimeLocal(initialSection.schedule_end));
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setSubtitle('');
      setBadgeText('');
      setIcon(pageKey === 'tv' ? 'Tv' : 'Film');
      setAccentColor('primary');
      setLayoutType('poster_row');
      setSourceType('tmdb_discover');
      setSourceConfig({
        media_type: pageKey === 'tv' ? 'tv' : 'movie',
        sort_by: 'popularity.desc',
        max_items: 12,
      });
      setManualItems([]);
      setIsActive(true);
      setShowViewAll(true);
      setVisibleOn('all');
      setScheduleStart('');
      setScheduleEnd('');
    }
  }, [open, initialSection, pageKey]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifySection(`${pageKey}-${val}`));
    }
  };

  const handleSearchFranchise = async () => {
    if (franchiseQuery.trim().length < 2) return;
    setSearchingFranchise(true);
    try {
      const results = await searchTMDBCollections(franchiseQuery);
      setFranchiseResults(results.slice(0, 6));
    } catch {
      setFranchiseResults([]);
    } finally {
      setSearchingFranchise(false);
    }
  };

  const handleAddQuickChip = () => {
    if (!newChipLabel.trim()) return;
    const chipMedia: 'movie' | 'tv' =
      sourceConfig.media_type === 'tv' || pageKey === 'tv' ? 'tv' : 'movie';
    const nextChip: QuickChipItem = {
      label: newChipLabel.trim(),
      icon: 'Sparkles',
      params: {
        media_type: chipMedia,
        with_genres: newChipGenreId ? [Number(newChipGenreId)] : undefined,
        with_original_language: newChipLang.trim() || undefined,
        sort_by: 'popularity.desc',
      },
    };
    const existing = sourceConfig.chips || [];
    setSourceConfig({ ...sourceConfig, chips: [...existing, nextChip] });
    setNewChipLabel('');
    setNewChipGenreId('');
    setNewChipLang('');
  };

  const handleRemoveQuickChip = (idx: number) => {
    const existing = sourceConfig.chips || [];
    setSourceConfig({ ...sourceConfig, chips: existing.filter((_, i) => i !== idx) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = sectionSchema.safeParse({ title, slug });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Periksa kembali input Anda');
      setActiveTab('appearance');
      return;
    }

    if (sourceType === 'manual_curated' && manualItems.length === 0) {
      setErrorMsg('Tambahkan minimal 1 film/serial pada tab Sumber Konten.');
      setActiveTab('source');
      return;
    }

    const input: PageSectionInput = {
      page_key: initialSection?.page_key || pageKey,
      slug: parsed.data.slug,
      title: parsed.data.title,
      subtitle: subtitle.trim() || null,
      badge_text: badgeText.trim() || null,
      icon,
      accent_color: accentColor,
      layout_type: layoutType,
      source_type: sourceType,
      source_config: sourceConfig,
      sort_order: initialSection ? initialSection.sort_order : nextSortOrder,
      is_active: isActive,
      show_view_all: layoutType === 'hero' || layoutType === 'quick_chips' ? false : showViewAll,
      visible_on: visibleOn,
      schedule_start: scheduleStart ? new Date(scheduleStart).toISOString() : null,
      schedule_end: scheduleEnd ? new Date(scheduleEnd).toISOString() : null,
    };

    try {
      await onSave({
        id: initialSection?.id,
        input,
        manualItems: sourceType === 'manual_curated' ? manualItems : undefined,
      });
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan section';
      setErrorMsg(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col max-h-[90vh]">
          <DialogHeader className="px-6 pt-6 pb-3 border-b border-border/60">
            <DialogTitle className="text-xl flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              {isEditing ? `Edit Section: ${initialSection?.title}` : 'Buat Section Baru'}
            </DialogTitle>
            <DialogDescription>
              Atur layout visual, filter sumber konten, dan lihat hasilnya langsung sebelum tayang di{' '}
              <strong className="uppercase">{pageKey}</strong>.
            </DialogDescription>
          </DialogHeader>

          {errorMsg && (
            <div className="mx-6 mt-3 px-3.5 py-2.5 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as typeof activeTab)}
            className="flex-1 flex flex-col overflow-hidden px-6 pt-4"
          >
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="appearance">1. Tampilan &amp; Layout</TabsTrigger>
              <TabsTrigger value="source">2. Sumber Konten</TabsTrigger>
              <TabsTrigger value="preview" className="gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                3. Live Preview
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-5">
              {/* TAB 1: APPEARANCE */}
              <TabsContent value="appearance" className="m-0 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sec-title">Judul Section *</Label>
                    <Input
                      id="sec-title"
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Contoh: Drakor Thriller Terbaik"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sec-slug">Slug URL (unik) *</Label>
                    <Input
                      id="sec-slug"
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(e.target.value.toLowerCase());
                      }}
                      placeholder="tv-drakor-thriller"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <Label htmlFor="sec-subtitle">Subtitle (Opsional)</Label>
                    <Input
                      id="sec-subtitle"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Kosongkan agar tampilan judul lebih minimalis"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Target Platform</Label>
                    <Select
                      value={visibleOn}
                      onValueChange={(v) => setVisibleOn(v as VisibleOn)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Desktop &amp; Mobile</SelectItem>
                        <SelectItem value="desktop">Hanya Desktop</SelectItem>
                        <SelectItem value="mobile">Hanya Mobile</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Layout Variant Picker */}
                <div className="space-y-2">
                  <Label>Varian Layout Visual</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {LAYOUT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setLayoutType(opt.value)}
                        className={cn(
                          'text-left p-3 rounded-xl border transition-all',
                          layoutType === opt.value
                            ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                            : 'border-border/70 bg-card hover:border-primary/40'
                        )}
                      >
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles & Schedule */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-border/70 bg-muted/20">
                    <div>
                      <p className="text-xs font-semibold">Publikasikan Section</p>
                      <p className="text-[11px] text-muted-foreground">
                        Matikan untuk simpan sebagai draft
                      </p>
                    </div>
                    <Switch checked={isActive} onCheckedChange={setIsActive} />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-border/70 bg-muted/20">
                    <div>
                      <p className="text-xs font-semibold">Tombol &quot;View All&quot;</p>
                      <p className="text-[11px] text-muted-foreground">
                        Izinkan user buka daftar penuh berhalaman
                      </p>
                    </div>
                    <Switch
                      checked={showViewAll}
                      onCheckedChange={setShowViewAll}
                      disabled={layoutType === 'hero' || layoutType === 'quick_chips'}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Jadwal Mulai Tayang (Opsional)</Label>
                    <Input
                      type="datetime-local"
                      value={scheduleStart}
                      onChange={(e) => setScheduleStart(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Jadwal Berakhir (Opsional)</Label>
                    <Input
                      type="datetime-local"
                      value={scheduleEnd}
                      onChange={(e) => setScheduleEnd(e.target.value)}
                    />
                  </div>
                </div>
              </TabsContent>

              {/* TAB 2: SOURCE */}
              <TabsContent value="source" className="m-0 space-y-5">
                {layoutType === 'quick_chips' ? (
                  <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
                    <div>
                      <h4 className="text-sm font-bold">Konfigurasi Quick Chips</h4>
                      <p className="text-xs text-muted-foreground">
                        Tambahkan tombol kategori cepat berdasarkan genre ID atau kode bahasa TMDB.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <Input
                        placeholder="Label chip (misal: Horor)"
                        value={newChipLabel}
                        onChange={(e) => setNewChipLabel(e.target.value)}
                      />
                      <Input
                        type="number"
                        placeholder="Genre ID (misal: 27)"
                        value={newChipGenreId}
                        onChange={(e) => setNewChipGenreId(e.target.value)}
                      />
                      <Input
                        placeholder="Bahasa (id / ko / ja)"
                        value={newChipLang}
                        onChange={(e) => setNewChipLang(e.target.value)}
                      />
                      <Button type="button" onClick={handleAddQuickChip} className="gap-1">
                        <Plus className="h-4 w-4" />
                        Tambah Chip
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(sourceConfig.chips || []).map((chip, idx) => (
                        <div
                          key={`${chip.label}-${idx}`}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background border border-border text-xs font-medium"
                        >
                          <span>{chip.label}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuickChip(idx)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label={`Hapus chip ${chip.label}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Source Type Cards */}
                    <div className="space-y-2">
                      <Label>Pilih Sumber Konten</Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {SOURCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSourceType(opt.value)}
                            className={cn(
                              'text-left p-3 rounded-xl border transition-all',
                              sourceType === opt.value
                                ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
                                : 'border-border/70 bg-card hover:border-primary/40'
                            )}
                          >
                            <p className="text-xs font-bold">{opt.label}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                              {opt.desc}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Max items */}
                    <div className="max-w-xs space-y-1.5">
                      <Label>Jumlah Item di Halaman (Preview Row)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={sourceConfig.max_items ?? 12}
                        onChange={(e) =>
                          setSourceConfig({
                            ...sourceConfig,
                            max_items: Math.max(1, Math.min(20, Number(e.target.value) || 12)),
                          })
                        }
                      />
                    </div>

                    {/* Specific source controls */}
                    {sourceType === 'tmdb_preset' && (
                      <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-4">
                        <Label>Preset TMDB</Label>
                        <Select
                          value={sourceConfig.preset || 'trending_all_week'}
                          onValueChange={(preset: TMDBPresetKey) =>
                            setSourceConfig({ ...sourceConfig, preset })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {TMDB_PRESETS.map((p) => (
                              <SelectItem key={p.value} value={p.value}>
                                {p.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {sourceType === 'tmdb_discover' && (
                      <DiscoverFilterBuilder value={sourceConfig} onChange={setSourceConfig} />
                    )}

                    {sourceType === 'tmdb_list' && (
                      <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/20 p-4">
                        <div className="space-y-2">
                          <Label>Pilih dari List Akun TMDB Kamu</Label>
                          {accountLists.length > 0 ? (
                            <Select
                              value={String(sourceConfig.list_id || sourceConfig.list_slug || '')}
                              onValueChange={(val) => {
                                const found = accountLists.find(
                                  (l) => String(l.id) === val || l.slug === val
                                );
                                setSourceConfig({
                                  ...sourceConfig,
                                  list_id: found ? found.id : undefined,
                                  list_slug: found?.slug || val,
                                });
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Pilih TMDB List..." />
                              </SelectTrigger>
                              <SelectContent>
                                {accountLists.map((list) => (
                                  <SelectItem key={String(list.id)} value={String(list.id)}>
                                    {list.name} ({list.item_count ?? 0} item)
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              List akun TMDB tidak ditemukan atau belum dimuat. Kamu tetap bisa ketik
                              slug secara manual di bawah.
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label>Atau Slug List TMDB Manual</Label>
                          <Input
                            value={sourceConfig.list_slug || ''}
                            onChange={(e) =>
                              setSourceConfig({
                                ...sourceConfig,
                                list_slug: e.target.value,
                                list_id: undefined,
                              })
                            }
                            placeholder="Contoh: enjun-choice, 250-letterbox, oscar-won"
                          />
                        </div>
                      </div>
                    )}

                    {sourceType === 'tmdb_collection' && (
                      <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/20 p-4">
                        <Label>Cari Franchise / Collection TMDB</Label>
                        <div className="flex gap-2">
                          <Input
                            value={franchiseQuery}
                            onChange={(e) => setFranchiseQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSearchFranchise();
                              }
                            }}
                            placeholder="Contoh: Harry Potter, Lord of the Rings, John Wick..."
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={handleSearchFranchise}
                            disabled={searchingFranchise}
                          >
                            {searchingFranchise ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Search className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        {franchiseResults.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {franchiseResults.map((col) => (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() =>
                                  setSourceConfig({ ...sourceConfig, collection_id: col.id })
                                }
                                className={cn(
                                  'flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors',
                                  sourceConfig.collection_id === col.id
                                    ? 'border-primary bg-primary/10'
                                    : 'border-border bg-background hover:border-primary/40'
                                )}
                              >
                                <div className="w-9 aspect-[2/3] rounded overflow-hidden bg-muted shrink-0">
                                  {col.poster_path ? (
                                    <img
                                      src={getImageUrl(col.poster_path, 'w92')}
                                      alt={col.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <Film className="h-3.5 w-3.5 text-muted-foreground/40" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold line-clamp-1">{col.name}</p>
                                  <p className="text-[10px] text-muted-foreground">ID: {col.id}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <Label>TMDB Collection ID Terpilih</Label>
                          <Input
                            type="number"
                            value={sourceConfig.collection_id ?? ''}
                            onChange={(e) =>
                              setSourceConfig({
                                ...sourceConfig,
                                collection_id: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            placeholder="Contoh: 1241 (Harry Potter)"
                          />
                        </div>
                      </div>
                    )}

                    {sourceType === 'supabase_collection' && (
                      <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-4">
                        <Label>Pilih Koleksi dari Database Supabase</Label>
                        <Select
                          value={sourceConfig.supabase_collection_id || ''}
                          onValueChange={(supabase_collection_id) =>
                            setSourceConfig({ ...sourceConfig, supabase_collection_id })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih koleksi..." />
                          </SelectTrigger>
                          <SelectContent>
                            {supabaseCollections.map((col) => (
                              <SelectItem key={col.id} value={col.id}>
                                {col.name} ({col.item_count} item)
                                {col.owner_name ? ` — @${col.owner_name}` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {sourceType === 'manual_curated' && (
                      <ManualItemsPicker items={manualItems} onChange={setManualItems} />
                    )}
                  </>
                )}
              </TabsContent>

              {/* TAB 3: LIVE PREVIEW */}
              <TabsContent value="preview" className="m-0">
                {layoutType === 'quick_chips' ? (
                  <div className="rounded-xl border border-border p-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Preview tombol Quick Chips ({sourceConfig.chips?.length || 0} chip):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(sourceConfig.chips || []).map((chip, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center px-3.5 py-2 rounded-lg bg-muted/60 text-xs font-medium"
                        >
                          {chip.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <SectionLivePreview
                    sourceType={sourceType}
                    sourceConfig={sourceConfig}
                    manualItems={manualItems}
                  />
                )}
              </TabsContent>
            </div>
          </Tabs>

          <DialogFooter className="px-6 py-4 border-t border-border/60 bg-muted/20 gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSaving} className="gap-2">
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Simpan Perubahan' : 'Buat Section'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
