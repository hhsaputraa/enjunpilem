import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  icon?: string;
  accentColor?: string;
  viewAllPath?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  viewAllPath,
}) => {
  return (
    <div className="flex items-end justify-between gap-4 mb-5 px-0.5">
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-foreground/80 mt-0.5 line-clamp-1">
            {subtitle}
          </p>
        )}
      </div>

      {viewAllPath && (
        <Link
          to={viewAllPath}
          className="shrink-0 inline-flex items-center gap-0.5 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group"
        >
          <span>Lihat semua</span>
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
};
