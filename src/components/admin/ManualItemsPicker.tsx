import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Film,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { searchContent, getImageUrl } from '@/services/tmdb';
import { PageSectionItemInput } from '@/types/cms';
import { TMDBMediaItem } from '@/types/tmdb';
import { getSafeMediaType, getSafeRating, getSafeTitle, getSafeYear } from '@/lib/cmsIcons';

interface ManualItemsPickerProps {
  items: PageSectionItemInput[];
  onChange: (next: PageSectionItemInput[]) => void;
}

export const ManualItemsPicker: React.FC<ManualItemsPickerProps> = ({ items, onChange }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TMDBMediaItem[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchContent(trimmed);
        const filtered = (res || []).filter(
          (r: TMDBMediaItem) =>
            (r.media_type === 'movie' || r.media_type === 'tv') && (r.poster_path || r.backdrop_path)
        );
        setResults(filtered.slice(0, 8));
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const handleAdd = (media: TMDBMediaItem) => {
    const mediaType = getSafeMediaType(media);
    const exists = items.some(
      (i) => i.media_id === Number(media.id) && i.media_type === mediaType
    );
    if (exists) return;

    const newItem: PageSectionItemInput = {
      media_id: Number(media.id),
      media_type: mediaType,
      title: getSafeTitle(media),
      poster_path: media.poster_path ?? null,
      backdrop_path: media.backdrop_path ?? null,
      overview: media.overview || '',
      release_date: media.release_date || media.first_air_date || null,
      vote_average: typeof media.vote_average === 'number' ? media.vote_average : null,
      custom_tagline: null,
      custom_badge: null,
      sort_order: items.length,
    };

    onChange([...items, newItem]);
  };

  const handleRemove = (index: number) => {
    const next = items
      .filter((_, i) => i !== index)
      .map((item, idx) => ({ ...item, sort_order: idx }));
    onChange(next);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const clone = [...items];
    const [moved] = clone.splice(index, 1);
    clone.splice(target, 0, moved);
    onChange(clone.map((item, idx) => ({ ...item, sort_order: idx })));
  };

  const handleUpdateField = (
    index: number,
    field: 'custom_badge' | 'custom_tagline',
    val: string
  ) => {
    const next = items.map((item, idx) =>
      idx === index ? { ...item, [field]: val.trim() ? val : null } : item
    );
    onChange(next);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border/60 bg-muted/20 p-4">
      <div className="space-y-2">
        <Label>Cari Film atau Serial TV di TMDB</Label>
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik judul film / serial... (min. 2 huruf)"
            className="pl-9"
          />
          {searching && (
            <Loader2 className="h-4 w-4 text-primary animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
          )}
        </div>

        {/* Search Results */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 max-h-60 overflow-y-auto pr-1">
            {results.map((media) => {
              const mediaType = getSafeMediaType(media);
              const added = items.some(
                (i) => i.media_id === Number(media.id) && i.media_type === mediaType
              );
              return (
                <div
                  key={`${mediaType}-${media.id}`}
                  className="flex items-center gap-2.5 p-2 rounded-xl bg-background border border-border/60"
                >
                  <div className="w-10 aspect-[2/3] rounded-md overflow-hidden bg-muted shrink-0">
                    {media.poster_path ? (
                      <img
                        src={getImageUrl(media.poster_path, 'w92')}
                        alt={getSafeTitle(media)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="h-4 w-4 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold line-clamp-1">{getSafeTitle(media)}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="uppercase font-bold text-primary">{mediaType}</span>
                      {getSafeYear(media) && <span>• {getSafeYear(media)}</span>}
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {getSafeRating(media)}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={added ? 'secondary' : 'default'}
                    disabled={added}
                    onClick={() => handleAdd(media)}
                    className="h-8 px-2.5 text-xs shrink-0"
                  >
                    {added ? 'Ada' : <Plus className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Curated Items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Daftar Kurasi Terpilih ({items.length})</Label>
          <span className="text-[11px] text-muted-foreground">
            Atur urutan &amp; custom badge/tagline untuk Hero atau Spotlight
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            Belum ada film/serial dipilih. Gunakan kolom pencarian di atas untuk menambahkan.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {items.map((item, idx) => (
              <div
                key={`${item.media_type}-${item.media_id}`}
                className="p-3 rounded-xl bg-background border border-border/70 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-extrabold text-muted-foreground w-5 text-center">
                    {idx + 1}
                  </span>
                  <div className="w-9 aspect-[2/3] rounded overflow-hidden bg-muted shrink-0">
                    {item.poster_path ? (
                      <img
                        src={getImageUrl(item.poster_path, 'w92')}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Film className="h-3.5 w-3.5 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold line-clamp-1">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground uppercase">
                      {item.media_type} {item.release_date ? `• ${item.release_date.split('-')[0]}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      aria-label="Geser naik"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={idx === items.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      aria-label="Geser turun"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleRemove(idx)}
                      aria-label="Hapus item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-8">
                  <Input
                    value={item.custom_badge || ''}
                    onChange={(e) => handleUpdateField(idx, 'custom_badge', e.target.value)}
                    placeholder="Custom badge (opsional, misal: WAJIB TONTON)"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={item.custom_tagline || ''}
                    onChange={(e) => handleUpdateField(idx, 'custom_tagline', e.target.value)}
                    placeholder="Custom tagline/deskripsi singkat (opsional)"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
