import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Layers,
  LayoutGrid,
  Library,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import {
  allAdminSectionsQueryKey,
  pageSectionsQueryKey,
  useAdminDashboardStats,
  useAllAdminSections,
} from '@/hooks/usePageSections';
import {
  createPageSection,
  deletePageSection,
  duplicateSectionToPage,
  reorderPageSections,
  resetPageToDefaults,
  slugifySection,
  toggleSectionActive,
  updatePageSection,
} from '@/services/cms';
import { getAccountLists } from '@/services/tmdb';
import {
  PageKey,
  PageSection,
  PageSectionInput,
  PageSectionItemInput,
  SectionTemplate,
} from '@/types/cms';
import { AdminNavView, AdminSidebar } from './AdminSidebar';
import { AdminAnalyticsChart } from './AdminAnalyticsChart';
import { ContentDataTable, StatusFilter } from './ContentDataTable';
import { SectionEditorModal } from './SectionEditorModal';
import { TemplateLibraryModal } from './TemplateLibraryModal';
import { SectionLivePreview } from './SectionLivePreview';
import { cn } from '@/lib/utils';

interface AdminWorkspaceProps {
  isMobileShell?: boolean;
}

const PAGE_LINKS: Record<PageKey, { label: string; path: string }> = {
  home: { label: 'Beranda', path: '/' },
  movies: { label: 'Movies', path: '/navmovies' },
  tv: { label: 'TV Shows', path: '/navtvshows' },
};

const VIEW_TITLES: Record<AdminNavView, { title: string; desc: string }> = {
  overview: {
    title: 'Dashboard Overview',
    desc: 'Ringkasan performa katalog, analitik aktivitas, dan seluruh section aktif.',
  },
  home: {
    title: 'Halaman Beranda',
    desc: 'Atur urutan dan variasi layout untuk rute utama (/).',
  },
  movies: {
    title: 'Halaman Movies',
    desc: 'Kelola kurasi film, franchise, dan filter genre pada /navmovies.',
  },
  tv: {
    title: 'Halaman TV Shows',
    desc: 'Kelola serial TV, K-Drama, anime, dan network pada /navtvshows.',
  },
  tools: {
    title: 'Tools & Import',
    desc: 'Sinkronisasi TMDB list, importer Streamlit, dan reset Starter Pack.',
  },
};

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({ isMobileShell = false }) => {
  const { user } = useAuth();
  const { data: profile } = useUserProfile(user?.id);
  const { isDbAdmin, dbReady, refetch: refetchAdmin } = useIsAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeView, setActiveView] = useState<AdminNavView>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [previewSection, setPreviewSection] = useState<PageSection | null>(null);
  const [deletingSection, setDeletingSection] = useState<PageSection | null>(null);
  const [resetTarget, setResetTarget] = useState<PageKey | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const currentPageKey: PageKey =
    activeView === 'movies' || activeView === 'tv' || activeView === 'home'
      ? activeView
      : 'home';

  const {
    sections: allSections,
    isLoading: sectionsLoading,
  } = useAllAdminSections();

  const { data: dashboardStats, isLoading: statsLoading } = useAdminDashboardStats();

  const { data: tmdbLists = [] } = useQuery({
    queryKey: ['admin-tools-tmdb-lists'],
    queryFn: getAccountLists,
    enabled: activeView === 'tools',
    staleTime: 10 * 60 * 1000,
  });

  const canMutate = dbReady && isDbAdmin;

  const invalidateAllPages = () => {
    queryClient.invalidateQueries({ queryKey: allAdminSectionsQueryKey });
    (['home', 'movies', 'tv'] as PageKey[]).forEach((key) => {
      queryClient.invalidateQueries({ queryKey: pageSectionsQueryKey(key, true) });
      queryClient.invalidateQueries({ queryKey: pageSectionsQueryKey(key, false) });
    });
    queryClient.invalidateQueries({ queryKey: ['cms-section-by-slug'] });
    queryClient.invalidateQueries({ queryKey: ['cms-admin-dashboard-stats'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      id?: string;
      input: PageSectionInput;
      manualItems?: PageSectionItemInput[];
    }) => {
      if (payload.id) {
        return updatePageSection(payload.id, payload.input, payload.manualItems);
      }
      return createPageSection(payload.input, payload.manualItems);
    },
    onSuccess: (saved) => {
      invalidateAllPages();
      toast({
        title: 'Berhasil disimpan',
        description: `Section "${saved.title}" telah diperbarui.`,
      });
    },
    onError: (err) => {
      toast({
        title: 'Gagal menyimpan',
        description:
          err instanceof Error
            ? err.message
            : 'Pastikan migration & akses admin DB sudah aktif.',
        variant: 'destructive',
      });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (ordered: PageSection[]) => {
      await reorderPageSections(ordered.map((s) => s.id));
    },
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: allAdminSectionsQueryKey });
      const prev = queryClient.getQueryData(allAdminSectionsQueryKey);
      const pageKeyToUpdate = ordered[0]?.page_key;
      if (pageKeyToUpdate) {
        queryClient.setQueryData(
          allAdminSectionsQueryKey,
          (
            old:
              | { sections: PageSection[]; isUsingFallback: boolean; dbReady: boolean }
              | undefined
          ) => {
            if (!old) return old;
            const others = old.sections.filter((s) => s.page_key !== pageKeyToUpdate);
            return { ...old, sections: [...others, ...ordered] };
          }
        );
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(allAdminSectionsQueryKey, ctx.prev);
      }
      toast({
        title: 'Gagal mengubah urutan',
        description: 'Periksa koneksi atau status izin admin di database.',
        variant: 'destructive',
      });
    },
    onSettled: () => {
      invalidateAllPages();
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ section, nextActive }: { section: PageSection; nextActive: boolean }) => {
      await toggleSectionActive(section.id, nextActive);
    },
    onSuccess: (_data, vars) => {
      invalidateAllPages();
      toast({
        title: vars.nextActive ? 'Section dipublikasikan' : 'Section dijadikan draft',
        description: vars.section.title,
      });
    },
    onError: (err) => {
      toast({
        title: 'Gagal mengubah status',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: async ({ section, targetPage }: { section: PageSection; targetPage: PageKey }) => {
      const targetCount = allSections.filter((s) => s.page_key === targetPage).length;
      return duplicateSectionToPage(section, targetPage, targetCount);
    },
    onSuccess: (created) => {
      invalidateAllPages();
      toast({
        title: 'Section diduplikat',
        description: `"${created.title}" ditambahkan ke ${PAGE_LINKS[created.page_key].label}.`,
      });
    },
    onError: (err) => {
      toast({
        title: 'Gagal menduplikat',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (section: PageSection) => deletePageSection(section.id),
    onSuccess: (_data, section) => {
      invalidateAllPages();
      setDeletingSection(null);
      toast({
        title: 'Section dihapus',
        description: `"${section.title}" berhasil dihapus.`,
      });
    },
    onError: (err) => {
      toast({
        title: 'Gagal menghapus',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    },
  });

  const resetMutation = useMutation({
    mutationFn: (pageKey: PageKey) => resetPageToDefaults(pageKey),
    onSuccess: (_data, pageKey) => {
      invalidateAllPages();
      setResetTarget(null);
      toast({
        title: 'Reset berhasil',
        description: `Halaman ${PAGE_LINKS[pageKey].label} dikembalikan ke Starter Pack default.`,
      });
    },
    onError: (err) => {
      toast({
        title: 'Gagal mereset halaman',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    },
  });

  const counts = useMemo(
    () => ({
      all: allSections.length,
      home: allSections.filter((s) => s.page_key === 'home').length,
      movies: allSections.filter((s) => s.page_key === 'movies').length,
      tv: allSections.filter((s) => s.page_key === 'tv').length,
    }),
    [allSections]
  );

  // Scope sections by current sidebar view
  const scopedSections = useMemo(() => {
    if (activeView === 'home' || activeView === 'movies' || activeView === 'tv') {
      return allSections
        .filter((s) => s.page_key === activeView)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    return allSections;
  }, [allSections, activeView]);

  // Apply search + status filter
  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSections.filter((sec) => {
      if (statusFilter === 'published' && !sec.is_active) return false;
      if (statusFilter === 'draft' && sec.is_active) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.slug.toLowerCase().includes(q) ||
        sec.layout_type.toLowerCase().includes(q) ||
        sec.source_type.toLowerCase().includes(q) ||
        sec.page_key.toLowerCase().includes(q)
      );
    });
  }, [scopedSections, searchQuery, statusFilter]);

  const canReorderTable =
    (activeView === 'home' || activeView === 'movies' || activeView === 'tv') &&
    searchQuery.trim() === '' &&
    statusFilter === 'all';

  const activeSectionsCount = scopedSections.filter((s) => s.is_active).length;
  const activeRatio =
    scopedSections.length > 0
      ? Math.round((activeSectionsCount / scopedSections.length) * 100)
      : 0;

  const handleApplyTemplate = async (template: SectionTemplate) => {
    const targetKey = currentPageKey;
    const nextOrder = allSections.filter((s) => s.page_key === targetKey).length;
    const suffix = Math.random().toString(36).slice(2, 6);
    const input: PageSectionInput = {
      page_key: targetKey,
      slug: slugifySection(`${targetKey}-${template.data.slugBase}-${suffix}`),
      title: template.data.title,
      subtitle: template.data.subtitle,
      badge_text: template.data.badge_text,
      icon: template.data.icon,
      accent_color: template.data.accent_color,
      layout_type: template.data.layout_type,
      source_type: template.data.source_type,
      source_config: template.data.source_config,
      sort_order: nextOrder,
      is_active: template.data.is_active,
      show_view_all: template.data.show_view_all,
      visible_on: template.data.visible_on,
      schedule_start: template.data.schedule_start,
      schedule_end: template.data.schedule_end,
    };

    await saveMutation.mutateAsync({ input });
    setTemplateOpen(false);
  };

  const adminSetupSql = `INSERT INTO public.admin_users (user_id, role)\nVALUES ('${user?.id || 'YOUR-USER-UUID'}', 'super_admin')\nON CONFLICT (user_id) DO NOTHING;`;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(adminSetupSql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      toast({ title: 'Salin manual dari kotak kode di atas' });
    }
  };

  const handleSelectNav = (view: AdminNavView) => {
    setActiveView(view);
    setSidebarOpen(false);
  };

  const kpiCards = [
    {
      label: activeView === 'overview' ? 'Section Tayang' : `Aktif (${PAGE_LINKS[currentPageKey].label})`,
      value: `${activeSectionsCount}`,
      sub: `dari ${scopedSections.length} total (${activeRatio}%)`,
      icon: Layers,
    },
    {
      label: 'Total Pengguna',
      value: statsLoading ? '—' : String(dashboardStats?.totalUsers ?? 0),
      sub: 'Akun terdaftar di platform',
      icon: Users,
    },
    {
      label: 'Koleksi Komunitas',
      value: statsLoading ? '—' : String(dashboardStats?.sharedCollectionsCount ?? 0),
      sub: 'Koleksi dibagikan publik',
      icon: Library,
    },
    {
      label: 'Aktivitas Tontonan',
      value: statsLoading ? '—' : String(dashboardStats?.recentWatchesCount ?? 0),
      sub: 'Riwayat 14 hari terakhir',
      icon: Activity,
    },
  ];

  const avatarUrl =
    profile?.avatar_url ||
    (user as { user_metadata?: { avatar_url?: string } } | null)?.user_metadata?.avatar_url;

  return (
    <div className="min-h-screen w-full flex bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        <AdminSidebar
          activeView={activeView}
          onSelectView={handleSelectNav}
          onOpenTemplates={() => setTemplateOpen(true)}
          counts={counts}
          dbConnected={canMutate}
          canMutate={canMutate}
          userEmail={user?.email}
          userAvatar={avatarUrl}
        />
      </aside>

      {/* Mobile / Tablet Drawer Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-[270px]">
          <AdminSidebar
            activeView={activeView}
            onSelectView={handleSelectNav}
            onOpenTemplates={() => {
              setSidebarOpen(false);
              setTemplateOpen(true);
            }}
            counts={counts}
            dbConnected={canMutate}
            canMutate={canMutate}
            userEmail={user?.email}
            userAvatar={avatarUrl}
          />
        </SheetContent>
      </Sheet>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar with Global Search */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden h-9 w-9 rounded-lg shrink-0"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari section, slug, layout, atau sumber..."
                className="pl-9 pr-8 h-9 bg-slate-100/80 dark:bg-zinc-800/70 border-transparent focus-visible:bg-white dark:focus-visible:bg-zinc-900 focus-visible:border-blue-500/50 focus-visible:ring-blue-500/20 rounded-xl text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />

            {activeView !== 'tools' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canMutate}
                  onClick={() => setTemplateOpen(true)}
                  className="hidden sm:inline-flex h-9 rounded-xl border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 gap-1.5 text-xs font-medium"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />
                  Template
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={!canMutate}
                  onClick={() => {
                    setEditingSection(null);
                    setEditorOpen(true);
                  }}
                  className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm gap-1.5 text-xs font-semibold px-3.5"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden xs:inline">Buat Section</span>
                </Button>
              </>
            )}
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main
          className={cn(
            'flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-[1440px] w-full mx-auto',
            isMobileShell && 'pb-24 pb-safe-bottom'
          )}
        >
          {/* Page Heading Row */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                {VIEW_TITLES[activeView].title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                {VIEW_TITLES[activeView].desc}
              </p>
            </div>

            {(activeView === 'home' || activeView === 'movies' || activeView === 'tv') && (
              <Link to={PAGE_LINKS[activeView].path} className="self-start sm:self-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-xl border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 gap-1.5 text-xs font-medium"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  Buka {PAGE_LINKS[activeView].label}
                </Button>
              </Link>
            )}
          </div>

          {/* Setup Helper Banner (only shown if SQL migration or admin_users row is missing) */}
          {!canMutate && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/20 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1 min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-zinc-100">
                    {!dbReady
                      ? 'Migration Supabase CMS Belum Dijalankan (Mode Read-Only)'
                      : 'Akun Anda Belum Terdaftar di Tabel public.admin_users'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Jalankan SQL berikut di Supabase SQL Editor untuk mengaktifkan hak simpan/edit:
                  </p>
                  <div className="relative">
                    <pre className="text-[11px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 overflow-x-auto font-mono text-slate-800 dark:text-zinc-200">
                      {adminSetupSql}
                    </pre>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleCopySql}
                      className="absolute top-2 right-2 h-7 px-2.5 text-xs gap-1"
                    >
                      {copiedSql ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedSql ? 'Disalin' : 'Copy'}
                    </Button>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      refetchAdmin();
                      invalidateAllPages();
                    }}
                    className="gap-1.5 text-xs rounded-lg bg-white dark:bg-zinc-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Cek Ulang Status Database
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* 4 KPI Metric Cards */}
          {activeView !== 'tools' && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                        {card.label}
                      </span>
                      <span className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <div>
                      <p className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-zinc-100">
                        {card.value}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                        {card.sub}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Clean Analytics Line Chart (Overview) */}
          {activeView === 'overview' && (
            <AdminAnalyticsChart
              series={dashboardStats?.chartSeries || []}
              allSections={allSections}
              isLoading={statsLoading}
              onSelectPage={(page) => setActiveView(page)}
            />
          )}

          {/* Organized Content Management Data Table */}
          {activeView !== 'tools' && (
            <>
              {sectionsLoading ? (
                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-12 rounded-xl bg-slate-100 dark:bg-zinc-800/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <ContentDataTable
                  sections={visibleSections}
                  totalCount={scopedSections.length}
                  showPageColumn={activeView === 'overview'}
                  canReorder={canReorderTable}
                  disabled={!canMutate}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  onReorder={(ordered) => reorderMutation.mutate(ordered)}
                  onToggleActive={(section, nextActive) =>
                    toggleMutation.mutate({ section, nextActive })
                  }
                  onEdit={(section) => {
                    setEditingSection(section);
                    setEditorOpen(true);
                  }}
                  onPreview={(section) => setPreviewSection(section)}
                  onDuplicate={(section, targetPage) =>
                    duplicateMutation.mutate({ section, targetPage })
                  }
                  onDelete={(section) => setDeletingSection(section)}
                />
              )}
            </>
          )}

          {/* Tools & Import View */}
          {activeView === 'tools' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <RefreshCw className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base">
                        Import Collection (Streamlit)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Sinkronkan daftar film ke koleksi TMDB atau Supabase.
                      </p>
                    </div>
                  </div>
                  <Link to="/import-collection" className="block">
                    <Button
                      variant="outline"
                      className="w-full rounded-xl border-slate-200 dark:border-zinc-700 gap-2"
                    >
                      <ExternalLink className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      Buka Halaman Import Collection
                    </Button>
                  </Link>
                </div>

                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <RotateCcw className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base">
                        Reset ke Starter Pack Default
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Kembalikan susunan section halaman ke preset bawaan EnjunPilem.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['home', 'movies', 'tv'] as PageKey[]).map((pKey) => (
                      <Button
                        key={pKey}
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canMutate || resetMutation.isPending}
                        onClick={() => setResetTarget(pKey)}
                        className="rounded-xl text-xs border-slate-200 dark:border-zinc-700"
                      >
                        Reset {PAGE_LINKS[pKey].label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base">
                      TMDB Account Lists ({tmdbLists.length})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      List akun TMDB yang siap dipilih sebagai sumber konten di Section Editor.
                    </p>
                  </div>
                </div>
                {tmdbLists.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4">
                    Belum ada list TMDB yang terdeteksi dari token saat ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    {tmdbLists.map((list) => (
                      <div
                        key={String(list.id)}
                        className="p-3.5 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/40"
                      >
                        <p className="text-sm font-semibold truncate">{list.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                          ID {list.id} • {list.item_count ?? 0} item
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <SectionEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        pageKey={editingSection?.page_key || currentPageKey}
        initialSection={editingSection}
        nextSortOrder={
          allSections.filter(
            (s) => s.page_key === (editingSection?.page_key || currentPageKey)
          ).length
        }
        onSave={async (payload) => {
          await saveMutation.mutateAsync(payload);
        }}
        isSaving={saveMutation.isPending}
      />

      <TemplateLibraryModal
        open={templateOpen}
        onOpenChange={setTemplateOpen}
        pageKey={currentPageKey}
        onSelectTemplate={handleApplyTemplate}
        isSubmitting={saveMutation.isPending}
      />

      <Dialog
        open={Boolean(previewSection)}
        onOpenChange={(open) => !open && setPreviewSection(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Preview: {previewSection?.title}</DialogTitle>
          </DialogHeader>
          {previewSection && (
            <SectionLivePreview
              sourceType={previewSection.source_type}
              sourceConfig={previewSection.source_config}
              manualItems={previewSection.page_section_items?.map((item, idx) => ({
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
              }))}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deletingSection)}
        onOpenChange={(open) => !open && setDeletingSection(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus section &quot;{deletingSection?.title}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              Section ini dan item manual di dalamnya akan dihapus permanen dari halaman{' '}
              <strong>{deletingSection ? PAGE_LINKS[deletingSection.page_key].label : ''}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deletingSection && deleteMutation.mutate(deletingSection)}
            >
              Ya, Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => !open && setResetTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Reset halaman {resetTarget ? PAGE_LINKS[resetTarget].label : ''} ke default?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Semua section kustom pada halaman ini akan diganti dengan Starter Pack bawaan EnjunPilem.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => resetTarget && resetMutation.mutate(resetTarget)}>
              Ya, Reset Default
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
