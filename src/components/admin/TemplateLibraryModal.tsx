import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { SECTION_TEMPLATES } from '@/config/defaultPageSections';
import { PageKey, SectionTemplate } from '@/types/cms';
import { cn } from '@/lib/utils';

interface TemplateLibraryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pageKey: PageKey;
  onSelectTemplate: (template: SectionTemplate) => void;
  isSubmitting?: boolean;
}

const CATEGORIES = ['Semua', 'Trending', 'Genre', 'Regional', 'Studio & Network', 'Kurasi'] as const;

const LAYOUT_LABEL: Record<string, string> = {
  hero: 'Hero Carousel',
  poster_row: 'Poster Row',
  ranked_top10: 'Top 10 Ranked',
  backdrop_row: 'Backdrop 16:9',
  featured_spotlight: 'Spotlight',
  bento_showcase: 'Bento Grid',
  quick_chips: 'Quick Chips',
};

export const TemplateLibraryModal: React.FC<TemplateLibraryModalProps> = ({
  open,
  onOpenChange,
  pageKey,
  onSelectTemplate,
  isSubmitting = false,
}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Semua');

  const filtered = SECTION_TEMPLATES.filter((tpl) =>
    category === 'Semua' ? true : tpl.category === category
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Tambah dari Template</DialogTitle>
          <DialogDescription>
            Pilih preset siap pakai untuk halaman <strong className="uppercase">{pageKey}</strong>.
          </DialogDescription>
        </DialogHeader>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap',
                category === cat
                  ? 'bg-foreground text-background'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1 flex-1">
          {filtered.map((tpl) => {
            const recommended = tpl.recommendedPages.includes(pageKey);

            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between p-4 rounded-xl border border-border/70 bg-card hover:border-foreground/30 transition-colors gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="font-medium">
                      {LAYOUT_LABEL[tpl.data.layout_type] || tpl.data.layout_type}
                    </span>
                    {recommended && (
                      <span className="text-primary font-semibold">Direkomendasikan</span>
                    )}
                  </div>
                  <h4 className="font-semibold text-sm text-foreground">{tpl.name}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={isSubmitting}
                  onClick={() => onSelectTemplate(tpl)}
                  className="w-full gap-1.5 rounded-lg"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambahkan
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
