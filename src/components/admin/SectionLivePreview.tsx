import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Film, Loader2, RefreshCw, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resolveSourceConfig } from '@/services/sectionResolver';
import { getImageUrl } from '@/services/tmdb';
import { PageSectionItemInput, SectionSourceConfig, SourceType } from '@/types/cms';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';

interface SectionLivePreviewProps {
  sourceType: SourceType;
  sourceConfig: SectionSourceConfig;
  manualItems?: PageSectionItemInput[];
}

export const SectionLivePreview: React.FC<SectionLivePreviewProps> = ({
  sourceType,
  sourceConfig,
  manualItems = [],
}) => {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: [
      'admin-live-preview',
      sourceType,
      JSON.stringify(sourceConfig),
      manualItems.map((m) => `${m.media_type}:${m.media_id}`).join(','),
    ],
    queryFn: () =>
      resolveSourceConfig(sourceType, sourceConfig, manualItems, 1, { applyLimit: true }),
    staleTime: 60 * 1000,
  });

  const items = data?.items || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold">Live Preview Hasil Konten</h4>
          <p className="text-xs text-muted-foreground">
            Menampilkan {items.length} item yang akan muncul di halaman user.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="text-xs">Mengambil data dari sumber...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-1">
          <Film className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-sm font-semibold">Tidak ada hasil ditemukan</p>
          <p className="text-xs text-muted-foreground">
            Coba longgarkan filter rating/vote atau periksa slug/ID sumber konten.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-[380px] overflow-y-auto pr-1">
          {items.slice(0, 15).map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className="rounded-xl overflow-hidden border border-border/60 bg-card flex flex-col"
            >
              <div className="relative aspect-[2/3] bg-muted">
                {item.poster_path ? (
                  <img
                    src={getImageUrl(item.poster_path, 'w300')}
                    alt={getSafeTitle(item)}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Film className="h-6 w-6 text-muted-foreground/40" />
                  </div>
                )}
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white uppercase">
                  {getSafeMediaType(item)}
                </span>
                <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-amber-400">
                  <Star className="h-2.5 w-2.5 fill-current" />
                  {getSafeRating(item)}
                </span>
              </div>
              <div className="p-2">
                <p className="text-xs font-semibold line-clamp-1">{getSafeTitle(item)}</p>
                <p className="text-[10px] text-muted-foreground">{getSafeYear(item) || '—'}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
