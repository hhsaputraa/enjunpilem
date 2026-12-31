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
  Monitor,
  Pencil,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { PageKey, PageSection } from '@/types/cms';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface SortableSectionListProps {
  sections: PageSection[];
  disabled?: boolean;
  onReorder: (orderedSections: PageSection[]) => void;
  onToggleActive: (section: PageSection, nextActive: boolean) => void;
  onEdit: (section: PageSection) => void;
  onPreview: (section: PageSection) => void;
  onDuplicate: (section: PageSection, targetPage: PageKey) => void;
  onDelete: (section: PageSection) => void;
}

const LAYOUT_LABELS: Record<PageSection['layout_type'], string> = {
  hero: 'Hero Banner',
  poster_row: 'Poster Row',
  ranked_top10: 'Top 10 Ranked',
  backdrop_row: 'Backdrop 16:9',
  featured_spotlight: 'Spotlight',
  bento_showcase: 'Bento Grid',
  quick_chips: 'Quick Chips',
};

const SOURCE_LABELS: Record<PageSection['source_type'], string> = {
  tmdb_preset: 'TMDB Preset',
  tmdb_discover: 'TMDB Discover',
  tmdb_list: 'TMDB List',
  tmdb_collection: 'TMDB Franchise',
  supabase_collection: 'Koleksi DB',
  manual_curated: 'Kurasi Manual',
};

interface SortableRowProps {
  section: PageSection;
  index: number;
  disabled?: boolean;
  onToggleActive: (section: PageSection, nextActive: boolean) => void;
  onEdit: (section: PageSection) => void;
  onPreview: (section: PageSection) => void;
  onDuplicate: (section: PageSection, targetPage: PageKey) => void;
  onDelete: (section: PageSection) => void;
}

const SortableSectionCard: React.FC<SortableRowProps> = ({
  section,
  index,
  disabled,
  onToggleActive,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 sm:px-4 rounded-xl border bg-card transition-all',
        isDragging ? 'shadow-xl border-primary z-30 opacity-95' : 'border-border/70 hover:border-border',
        !section.is_active && 'opacity-60 bg-muted/20'
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          disabled={disabled}
          aria-label={`Ubah urutan ${section.title}`}
          className="cursor-grab active:cursor-grabbing p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 shrink-0 touch-none"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {/* Order Index */}
        <span className="text-xs font-semibold tabular-nums text-muted-foreground w-5 text-center shrink-0">
          {index + 1}
        </span>

        {/* Info — clean single metadata line, zero badge clutter */}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-sm sm:text-[15px] text-foreground truncate">
            {section.title}
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/75">{LAYOUT_LABELS[section.layout_type]}</span>
            <span className="opacity-40">•</span>
            <span>{SOURCE_LABELS[section.source_type]}</span>
            {section.visible_on !== 'all' && (
              <>
                <span className="opacity-40">•</span>
                <span className="inline-flex items-center gap-1">
                  {section.visible_on === 'desktop' ? (
                    <Monitor className="h-3 w-3" />
                  ) : (
                    <Smartphone className="h-3 w-3" />
                  )}
                  {section.visible_on}
                </span>
              </>
            )}
            <span className="opacity-40 hidden md:inline">•</span>
            <span className="hidden md:inline font-mono text-[11px] opacity-70 truncate max-w-[220px]">
              {section.slug}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between sm:justify-end gap-1.5 pl-9 sm:pl-0 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-border/50">
        <div className="flex items-center gap-2 mr-1">
          <span className="text-[11px] text-muted-foreground">
            {section.is_active ? 'Aktif' : 'Draft'}
          </span>
          <Switch
            checked={section.is_active}
            disabled={disabled}
            onCheckedChange={(checked) => onToggleActive(section, checked)}
            aria-label={`Aktifkan ${section.title}`}
          />
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl"
          onClick={() => onPreview(section)}
          title="Preview konten"
          aria-label={`Preview ${section.title}`}
        >
          <Eye className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl"
          disabled={disabled}
          onClick={() => onEdit(section)}
          title="Edit section"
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
              className="h-9 w-9 rounded-xl"
              disabled={disabled}
              title="Duplikat ke halaman"
              aria-label={`Duplikat ${section.title}`}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-xs">Duplikat ke Halaman</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onDuplicate(section, 'home')}>
              Beranda (/)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDuplicate(section, 'movies')}>
              Movies (/navmovies)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDuplicate(section, 'tv')}>
              TV Shows (/navtvshows)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
          disabled={disabled}
          onClick={() => onDelete(section)}
          title="Hapus section"
          aria-label={`Hapus ${section.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export const SortableSectionList: React.FC<SortableSectionListProps> = ({
  sections,
  disabled,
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

  if (sections.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2">
        <p className="font-bold text-base">Belum ada section di halaman ini</p>
        <p className="text-sm text-muted-foreground">
          Klik tombol &quot;Buat Section&quot; atau &quot;Dari Template&quot; untuk mulai mengisi halaman.
        </p>
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5">
          {sections.map((section, idx) => (
            <SortableSectionCard
              key={section.id}
              section={section}
              index={idx}
              disabled={disabled}
              onToggleActive={onToggleActive}
              onEdit={onEdit}
              onPreview={onPreview}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
