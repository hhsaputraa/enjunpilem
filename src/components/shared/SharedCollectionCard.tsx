import React, { memo, useMemo, useState } from 'react';
import { Check, ChevronRight, Film, Link2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  EnrichedSharedCollection,
  formatRelativeSharedDate,
} from '@/services/sharedCollections';
import { SharedPosterMosaic } from '@/components/shared/SharedPosterMosaic';
import { cn } from '@/lib/utils';

export interface SharedCollectionCardProps {
  collection: EnrichedSharedCollection;
  matchedItemTitle?: string | null;
  variant: 'grid' | 'list' | 'mobile';
  priority?: boolean;
  onSelect: (collection: EnrichedSharedCollection) => void;
  onCuratorClick?: (curatorName: string) => void;
  onCopyLink: (collection: EnrichedSharedCollection) => void;
  isCopied?: boolean;
}

const CuratorAvatar: React.FC<{
  src: string | null;
  alt: string;
  initial: string;
  sizeClass: string;
  sizePx: number;
}> = memo(({ src, alt, initial, sizeClass, sizePx }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);

  return (
    <span
      className={cn(
        'relative flex shrink-0 overflow-hidden rounded-full border border-border/60',
        sizeClass
      )}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          width={sizePx}
          height={sizePx}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="aspect-square h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full text-[10px] font-bold bg-primary/10 text-primary">
          {initial}
        </span>
      )}
    </span>
  );
});
CuratorAvatar.displayName = 'CuratorAvatar';

const formatMediaBreakdown = (collection: EnrichedSharedCollection): string => {
  const { movieCount, tvCount, itemCount } = collection;
  if (movieCount > 0 && tvCount > 0) {
    return `${movieCount} Film · ${tvCount} Serial`;
  }
  if (movieCount > 0) {
    return `${movieCount} Film`;
  }
  if (tvCount > 0) {
    return `${tvCount} Serial`;
  }
  return `${itemCount} Judul`;
};

const formatPreviewLine = (titles: string[], totalCount: number): string => {
  if (!titles || titles.length === 0) return '';
  const shown = titles.slice(0, 3);
  const extra = Math.max(0, totalCount - shown.length);
  return extra > 0 ? `${shown.join(', ')} +${extra} lainnya` : shown.join(', ');
};

export const SharedCollectionCard: React.FC<SharedCollectionCardProps> = memo(
  ({
    collection,
    matchedItemTitle = null,
    variant,
    priority = false,
    onSelect,
    onCuratorClick,
    onCopyLink,
    isCopied = false,
  }) => {
    const relativeDate = useMemo(
      () => formatRelativeSharedDate(collection.createdAtMs || collection.created_at),
      [collection.createdAtMs, collection.created_at]
    );
    const mediaBreakdown = formatMediaBreakdown(collection);
    const previewLine = formatPreviewLine(collection.previewTitles, collection.itemCount);
    const avatarInitial = (collection.ownerName?.[0] || 'P').toUpperCase();

    const handleKeyOpen = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(collection);
      }
    };

    const handleCurator = (e: React.MouseEvent) => {
      e.stopPropagation();
      onCuratorClick?.(collection.ownerName);
    };

    const handleCopy = (e: React.MouseEvent) => {
      e.stopPropagation();
      onCopyLink(collection);
    };

    // ─── DESKTOP LIST VARIANT ─────────────────────────────────────────────────
    if (variant === 'list') {
      return (
        <article className="group flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-3.5 transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-sm [content-visibility:auto] [contain-intrinsic-size:124px]">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelect(collection)}
            onKeyDown={handleKeyOpen}
            className="flex flex-1 min-w-0 items-center gap-4 cursor-pointer focus-visible:outline-none"
          >
            <SharedPosterMosaic
              posters={collection.previewPosters}
              totalCount={collection.itemCount}
              title={collection.name}
              compact
              priority={priority}
              className="w-36 sm:w-44 shrink-0"
            />

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                  {collection.name}
                </h3>

                {collection.avgRating !== null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                    <Star className="h-3 w-3 fill-current" />
                    {collection.avgRating.toFixed(1)}
                  </span>
                )}

                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {mediaBreakdown}
                </span>
              </div>

              {collection.description ? (
                <p className="text-xs sm:text-sm text-muted-foreground line-clamp-1">
                  {collection.description}
                </p>
              ) : previewLine ? (
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {previewLine}
                </p>
              ) : null}

              {matchedItemTitle && (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-[11px] font-medium text-primary">
                  <Film className="h-3 w-3 shrink-0" />
                  <span className="truncate max-w-[260px]">Berisi: {matchedItemTitle}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={handleCurator}
                  className="inline-flex items-center gap-1.5 hover:text-primary transition-colors font-medium"
                  title={`Lihat semua koleksi @${collection.ownerName}`}
                >
                  <CuratorAvatar
                    src={collection.ownerAvatar}
                    alt={collection.ownerName}
                    initial={avatarInitial}
                    sizeClass="h-5 w-5"
                    sizePx={20}
                  />
                  <span>@{collection.ownerName}</span>
                </button>
                {relativeDate && (
                  <>
                    <span className="opacity-40">•</span>
                    <span>{relativeDate}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              aria-label={`Salin link ${collection.name}`}
              className={cn(
                'h-8 gap-1.5 rounded-lg text-xs font-medium',
                isCopied && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              )}
            >
              {isCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{isCopied ? 'Tersalin' : 'Salin Link'}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onSelect(collection)}
              aria-label={`Buka koleksi ${collection.name}`}
              className="h-8 w-8 rounded-lg text-muted-foreground group-hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </article>
      );
    }

    // ─── GRID (DESKTOP) & MOBILE CARD VARIANTS ───────────────────────────────
    const isMobileVariant = variant === 'mobile';

    return (
      <article
        className={cn(
          'group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground transition-[border-color,box-shadow,transform] duration-200',
          isMobileVariant
            ? 'active:scale-[0.99] [content-visibility:auto] [contain-intrinsic-size:310px]'
            : 'hover:border-primary/40 hover:shadow-md [content-visibility:auto] [contain-intrinsic-size:340px]'
        )}
      >
        {/* Main clickable area */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelect(collection)}
          onKeyDown={handleKeyOpen}
          className={cn(
            'flex flex-1 flex-col cursor-pointer focus-visible:outline-none',
            isMobileVariant ? 'p-3 pb-2.5 space-y-2.5' : 'p-3.5 pb-3 space-y-3'
          )}
        >
          <SharedPosterMosaic
            posters={collection.previewPosters}
            totalCount={collection.itemCount}
            title={collection.name}
            priority={priority}
          />

          <div className="flex flex-1 flex-col space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3
                className={cn(
                  'font-semibold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-1',
                  isMobileVariant ? 'text-[15px]' : 'text-base'
                )}
              >
                {collection.name}
              </h3>

              {collection.avgRating !== null && (
                <span className="inline-flex items-center gap-1 shrink-0 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  <Star className="h-3 w-3 fill-current" />
                  {collection.avgRating.toFixed(1)}
                </span>
              )}
            </div>

            {collection.description ? (
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                {collection.description}
              </p>
            ) : previewLine ? (
              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-1">
                {previewLine}
              </p>
            ) : null}

            {matchedItemTitle && (
              <div className="pt-0.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-[11px] font-medium text-primary max-w-full">
                  <Film className="h-3 w-3 shrink-0" />
                  <span className="truncate">Berisi: {matchedItemTitle}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Clean Single-Row Footer (Real Data Only) */}
        <div
          className={cn(
            'mt-auto flex items-center justify-between gap-2 border-t border-border/50 bg-muted/20',
            isMobileVariant ? 'px-3 py-2' : 'px-3.5 py-2.5'
          )}
        >
          <div className="flex items-center gap-1.5 min-w-0 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={handleCurator}
              className="inline-flex items-center gap-1.5 min-w-0 hover:text-primary transition-colors font-medium text-foreground/90"
              title={`Filter koleksi dari @${collection.ownerName}`}
            >
              <CuratorAvatar
                src={collection.ownerAvatar}
                alt={collection.ownerName}
                initial={avatarInitial}
                sizeClass="h-6 w-6"
                sizePx={24}
              />
              <span className="truncate">@{collection.ownerName}</span>
            </button>

            {relativeDate && (
              <>
                <span className="opacity-40 shrink-0">•</span>
                <span className="shrink-0 text-[11px]">{relativeDate}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {mediaBreakdown}
            </span>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              aria-label={`Salin link ${collection.name}`}
              title="Salin link koleksi"
              className={cn(
                'rounded-lg border border-border/60 bg-background/80 hover:bg-accent hover:text-primary transition-colors',
                isMobileVariant ? 'h-9 w-9' : 'h-8 w-8',
                isCopied && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              )}
            >
              {isCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </article>
    );
  }
);

SharedCollectionCard.displayName = 'SharedCollectionCard';
