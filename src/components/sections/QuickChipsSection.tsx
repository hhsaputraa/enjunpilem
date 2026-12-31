import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QuickChipItem } from '@/types/cms';

interface QuickChipsSectionProps {
  title: string;
  subtitle?: string | null;
  accentColor?: string;
  chips: QuickChipItem[];
}

export const buildDiscoverUrl = (chip: QuickChipItem): string => {
  if (chip.slug) {
    return `/detail-list-collection?section=${encodeURIComponent(chip.slug)}`;
  }
  const encoded = encodeURIComponent(JSON.stringify(chip.params));
  return `/detail-list-collection?discover=${encoded}&title=${encodeURIComponent(chip.label)}`;
};

export const QuickChipsSection: React.FC<QuickChipsSectionProps> = ({ chips }) => {
  const navigate = useNavigate();

  if (!chips || chips.length === 0) return null;

  return (
    <section className="mb-10">
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {chips.map((chip, idx) => (
          <button
            key={`${chip.label}-${idx}`}
            type="button"
            onClick={() => navigate(buildDiscoverUrl(chip))}
            className="px-4 py-2 rounded-lg flex-shrink-0 bg-muted/60 hover:bg-foreground hover:text-background text-sm font-medium text-foreground/90 transition-colors whitespace-nowrap"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
};
