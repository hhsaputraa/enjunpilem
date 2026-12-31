import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QuickChipItem } from '@/types/cms';
import { buildDiscoverUrl } from '@/components/sections/QuickChipsSection';

interface MobileQuickChipsProps {
  title: string;
  accentColor?: string;
  chips: QuickChipItem[];
}

export const MobileQuickChips: React.FC<MobileQuickChipsProps> = ({ chips }) => {
  const navigate = useNavigate();

  if (!chips || chips.length === 0) return null;

  return (
    <section>
      <div
        className="flex items-center gap-2 overflow-x-auto scrollbar-hide px-4 pb-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {chips.map((chip, idx) => (
          <button
            key={`${chip.label}-${idx}`}
            type="button"
            onClick={() => navigate(buildDiscoverUrl(chip))}
            className="px-3.5 py-2 min-h-[38px] rounded-lg bg-muted/65 active:bg-foreground active:text-background text-xs font-medium text-foreground/90 transition-colors flex-shrink-0 whitespace-nowrap"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
};
