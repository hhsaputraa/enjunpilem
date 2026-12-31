import React from 'react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Copy,
  Eye,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { PageKey, PageSection } from '@/types/cms';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

export type StatusFilter = 'all' | 'published' | 'draft';

interface ContentDataTableProps {
  sections: PageSection[];
  totalCount: number;
  showPageColumn?: boolean;
  canReorder?: boolean;
  disabled?: boolean;
  statusFilter: StatusFilter;
  onStatusFilterChange: (next: StatusFilter) => void;
  onReorder: (orderedSections: PageSection[]) => void;
  onToggleActive: (section: PageSection, nextActive: boolean) => void;
  onEdit: (section: PageSection) => void;
  onPreview: (section: PageSection) => void;
  onDuplicate: (section: PageSection, targetPage: PageKey) => void;
  onDelete: (section: PageSection) => void;
}

const LAYOUT_LABELS: Record<PageSection['layout_type'], string> = {
  hero: 'Hero Carousel',
  poster_row: 'Poster Row',
  ranked_top10: 'Top 10 Ranked',
  backdrop_row: 'Backdrop 16:9',
  featured_spotlight: 'Spotlight',
  bento_showcase: 'Bento Grid',
  quick_chips: 'Quick Chips',
};

const PAGE_LABELS: Record<PageKey, string> = {
  home: 'Beranda',
  movies: 'Movies',
  tv: 'TV Shows',
};

const summarizeSource = (section: PageSection): { primary: string; detail: string } => {
  const cfg = section.source_config || {};
  switch (section.source_type) {
    case 'tmdb_preset':
      return { primary: 'TMDB Preset', detail: (cfg.preset || 'trending').replace(/_/g, ' ') };
    case 'tmdb_discover': {
      const parts: string[] = [cfg.media_type === 'tv' ? 'TV' : 'Movie'];
      if (cfg.with_original_language) parts.push(`lang:${cfg.with_original_language}`);
      if (cfg.with_genres?.length) parts.push(`${cfg.with_genres.length} genre`);
      if (cfg.with_networks?.length) parts.push(`${cfg.with_networks.length} network`);
      if (cfg.with_companies?.length) parts.push(`${cfg.with_companies.length} studio`);
      return { primary: 'TMDB Discover', detail: parts.join(' • ') };
    }
    case 'tmdb_list':
      return { primary: 'TMDB List', detail: cfg.list_slug || String(cfg.list_id || '-') };
    case 'tmdb_collection':
      return { primary: 'Franchise', detail: `Collection #${cfg.collection_id || '-'}` };
    case 'supabase_collection':
      return { primary: 'Koleksi DB', detail: 'Supabase Collection' };
    case 'manual_curated':
      return {
        primary: 'Kurasi Manual',
        detail: `${section.page_section_items?.length ?? 0} judul`,
      };
    default:
      return { primary: section.source_type, detail: '-' };
  }
};

const getSectionStatus = (
  section: PageSection
): { label: string; dot: string; badge: string } => {
  if (!section.is_active) {
    return {
      label: 'Draft',
      dot: 'bg-slate-400',
      badge:
        'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
    };
  }
  const now = Date.now();
  if (section.schedule_start && new Date(section.schedule_start).getTime() > now) {
    return {
      label: 'Scheduled',
      dot: 'bg-blue-500',
      badge:
        'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-900',
    };
  }
  return {
    label: 'Published',
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-900',
  };
};

interface SortableTableRowProps {
  section: PageSection;
  index: number;
  showPageColumn: boolean;
  canReorder: boolean;
  disabled: boolean;
  onToggleActive: (section: PageSection, nextActive: boolean) => void;
  onEdit: (section: PageSection) => void;
  onPreview: (section: PageSection) => void;
  onDuplicate: (section: PageSection, targetPage: PageKey) => void;
  onDelete: (section: PageSection) => void;
}

const SortableTableRow: React.FC<SortableTableRowProps> = ({
  section,
  index,
  showPageColumn,
  canReorder,
  disabled,
  onToggleActive,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    disabled: disabled || !canReorder,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const source = summarizeSource(section);
  const status = getSectionStatus(section);

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={cn(
        'border-slate-100 dark:border-zinc-800/80 hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors',
        isDragging && 'bg-blue-50/70 dark:bg-blue-950/30 shadow-md relative z-20'
      )}
    >
      {/* Drag / Index */}
      <TableCell className="w-[68px] py-3.5 pl-4">
        <div className="flex items-center gap-1.5">
          {canReorder && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              disabled={disabled}
              aria-label={`Ubah urutan ${section.title}`}
              className="cursor-grab active:cursor-grabbing p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-30 touch-none"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <span className="text-xs font-semibold tabular-nums text-slate-400 dark:text-zinc-500">
            {index + 1}
          </span>
        </div>
      </TableCell>

      {/* Title & Slug */}
      <TableCell className="py-3.5 max-w-[280px]">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-slate-900 dark:text-zinc-100 truncate">
            {section.title}
          </p>
          <p className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 truncate mt-0.5">
            {section.slug}
          </p>
        </div>
      </TableCell>

      {/* Page */}
      {showPageColumn && (
        <TableCell className="py-3.5 whitespace-nowrap">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
            {PAGE_LABELS[section.page_key]}
          </span>
        </TableCell>
      )}

      {/* Layout */}
      <TableCell className="py-3.5 whitespace-nowrap">
        <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
          {LAYOUT_LABELS[section.layout_type]}
        </span>
      </TableCell>

      {/* Source */}
      <TableCell className="py-3.5 whitespace-nowrap hidden lg:table-cell">
        <div>
          <p className="text-xs font-medium text-slate-800 dark:text-zinc-200">{source.primary}</p>
          <p className="text-[11px] text-slate-400 dark:text-zinc-500 capitalize truncate max-w-[180px]">
            {source.detail}
          </p>
        </div>
      </TableCell>

      {/* Status Badge */}
      <TableCell className="py-3.5 whitespace-nowrap">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border',
            status.badge
          )}
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', status.dot)} />
          {status.label}
        </span>
      </TableCell>

      {/* Toggle Active */}
      <TableCell className="py-3.5">
        <Switch
          checked={section.is_active}
          disabled={disabled}
          onCheckedChange={(checked) => onToggleActive(section, checked)}
          aria-label={`Aktifkan ${section.title}`}
        />
      </TableCell>

      {/* Actions */}
      <TableCell className="py-3.5 pr-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            onClick={() => onPreview(section)}
            title="Preview"
            aria-label={`Preview ${section.title}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            onClick={() => onEdit(section)}
            title="Edit"
            aria-label={`Edit ${section.title}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100"
                aria-label={`Aksi lainnya untuk ${section.title}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">Duplikat ke Halaman</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onDuplicate(section, 'home')} className="gap-2">
                <Copy className="h-3.5 w-3.5" />
                Beranda (/)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDuplicate(section, 'movies')} className="gap-2">
                <Copy className="h-3.5 w-3.5" />
                Movies (/navmovies)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDuplicate(section, 'tv')} className="gap-2">
                <Copy className="h-3.5 w-3.5" />
                TV Shows (/navtvshows)
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(section)}
                className="gap-2 text-destructive focus:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Section
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  );
};

export const ContentDataTable: React.FC<ContentDataTableProps> = ({
  sections,
  totalCount,
  showPageColumn = false,
  canReorder = false,
  disabled = false,
  statusFilter,
  onStatusFilterChange,
  onReorder,
  onToggleActive,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(sections, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      sort_order: idx,
    }));
    onReorder(reordered);
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Table Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
            Manajemen Konten Section
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            {canReorder
              ? 'Seret ikon grip di sisi kiri baris untuk mengubah urutan tayang secara langsung.'
              : 'Pilih halaman spesifik (Beranda / Movies / TV Shows) tanpa pencarian untuk drag-and-drop urutan.'}
          </p>
        </div>

        {/* Status Filter Segmented Control */}
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-zinc-800/80 self-start">
          {(
            [
              { key: 'all', label: 'Semua' },
              { key: 'published', label: 'Published' },
              { key: 'draft', label: 'Draft' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onStatusFilterChange(item.key)}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-medium transition-all',
                statusFilter === item.key
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table Body */}
      {sections.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
            Tidak ada section yang cocok
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Ubah kata kunci pencarian, reset filter status, atau buat section baru.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sections.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70 dark:bg-zinc-900/60 border-slate-100 dark:border-zinc-800 hover:bg-slate-50/70">
                    <TableHead className="pl-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      #
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Section
                    </TableHead>
                    {showPageColumn && (
                      <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Halaman
                      </TableHead>
                    )}
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Layout
                    </TableHead>
                    <TableHead className="hidden lg:table-cell text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Sumber Konten
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Tayang
                    </TableHead>
                    <TableHead className="pr-4 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sections.map((section, idx) => (
                    <SortableTableRow
                      key={section.id}
                      section={section}
                      index={idx}
                      showPageColumn={showPageColumn}
                      canReorder={canReorder}
                      disabled={disabled}
                      onToggleActive={onToggleActive}
                      onEdit={onEdit}
                      onPreview={onPreview}
                      onDuplicate={onDuplicate}
                      onDelete={onDelete}
                    />
                  ))}
                </TableBody>
              </Table>
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Table Footer */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 text-xs text-slate-500 dark:text-zinc-400">
        <span>
          Menampilkan <strong className="text-slate-700 dark:text-zinc-200">{sections.length}</strong> dari{' '}
          <strong className="text-slate-700 dark:text-zinc-200">{totalCount}</strong> section
        </span>
        <span className="hidden sm:inline">Sinkronisasi real-time via Supabase</span>
      </div>
    </div>
  );
};
