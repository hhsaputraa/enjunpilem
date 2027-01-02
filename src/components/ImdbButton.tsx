import React from 'react';
import { ExternalLink } from 'lucide-react';
import { buildImdbUrl } from '@/utils/imdb';
import { cn } from '@/lib/utils';

interface ImdbButtonProps {
  imdbId?: string | null;
  title?: string;
  variant?: 'default' | 'overlay';
  className?: string;
}

export const ImdbButton: React.FC<ImdbButtonProps> = ({
  imdbId,
  title,
  variant = 'default',
  className,
}) => {
  const imdbUrl = buildImdbUrl(imdbId);
  if (!imdbUrl) return null;

  return (
    <a
      href={imdbUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={title ? `Buka ${title} di IMDb` : 'Buka di IMDb'}
      title="Lihat di IMDb"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        variant === 'overlay'
          ? 'border-white/30 bg-black/40 backdrop-blur-sm text-white hover:bg-white/10'
          : 'border-amber-500/35 bg-amber-400/10 text-foreground hover:bg-amber-400/20 hover:border-amber-500/50',
        className
      )}
    >
      <span className="inline-flex items-center rounded-[4px] bg-[#F5C518] px-1.5 py-[2px] text-[11px] font-black leading-none tracking-tight text-black">
        IMDb
      </span>
      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
    </a>
  );
};
