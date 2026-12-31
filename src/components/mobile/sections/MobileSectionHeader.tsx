import React from 'react';
import { ChevronRight } from 'lucide-react';

interface MobileSectionHeaderProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  onViewAll?: () => void;
}

export const MobileSectionHeader: React.FC<MobileSectionHeaderProps> = ({
  title,
  subtitle,
  onViewAll,
}) => {
  return (
    <div className="flex items-end justify-between gap-2 px-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-foreground line-clamp-1">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-muted-foreground/80 line-clamp-1 mt-0.5">{subtitle}</p>
        )}
      </div>

      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground hover:text-foreground shrink-0 py-1"
        >
          <span>Lihat semua</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
