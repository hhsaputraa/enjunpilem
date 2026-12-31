import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getGenres } from '@/services/tmdb';
import { DiscoverParams, SectionSourceConfig } from '@/types/cms';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface DiscoverFilterBuilderProps {
  value: SectionSourceConfig;
  onChange: (next: SectionSourceConfig) => void;
}

const LANGUAGE_OPTIONS = [
  { value: 'all', label: 'Semua Bahasa / Negara' },
  { value: 'id', label: 'Indonesia (id)' },
  { value: 'ko', label: 'Korea (ko)' },
  { value: 'ja', label: 'Jepang / Anime (ja)' },
  { value: 'en', label: 'Inggris / Hollywood (en)' },
  { value: 'th', label: 'Thailand (th)' },
  { value: 'hi', label: 'India / Bollywood (hi)' },
  { value: 'zh', label: 'Mandarin / China (zh)' },
  { value: 'es', label: 'Spanyol (es)' },
  { value: 'fr', label: 'Prancis (fr)' },
];

const MOVIE_STUDIOS = [
  { id: 41077, name: 'A24' },
  { id: 10342, name: 'Studio Ghibli' },
  { id: 3, name: 'Pixar' },
  { id: 420, name: 'Marvel Studios' },
  { id: 3172, name: 'Blumhouse' },
  { id: 174, name: 'Warner Bros.' },
  { id: 2, name: 'Walt Disney' },
  { id: 521, name: 'DreamWorks' },
];

const TV_NETWORKS = [
  { id: 213, name: 'Netflix' },
  { id: 49, name: 'HBO' },
  { id: 2552, name: 'Apple TV+' },
  { id: 2739, name: 'Disney+' },
  { id: 1024, name: 'Prime Video' },
  { id: 866, name: 'tvN (Korea)' },
  { id: 174, name: 'AMC' },
  { id: 88, name: 'FX' },
];

const SORT_OPTIONS: Array<{ value: NonNullable<DiscoverParams['sort_by']>; label: string }> = [
  { value: 'popularity.desc', label: 'Paling Populer' },
  { value: 'vote_average.desc', label: 'Rating Tertinggi' },
  { value: 'primary_release_date.desc', label: 'Rilis Terbaru (Film)' },
  { value: 'first_air_date.desc', label: 'Tayang Terbaru (TV)' },
  { value: 'revenue.desc', label: 'Box Office / Pendapatan Tertinggi' },
];

export const DiscoverFilterBuilder: React.FC<DiscoverFilterBuilderProps> = ({
  value,
  onChange,
}) => {
  const mediaType: 'movie' | 'tv' = value.media_type === 'tv' ? 'tv' : 'movie';

  const { data: genres = [] } = useQuery({
    queryKey: ['tmdb-genres', mediaType],
    queryFn: () => getGenres(mediaType),
    staleTime: 60 * 60 * 1000,
  });

  const selectedGenres = value.with_genres || [];
  const selectedCompanies = value.with_companies || [];
  const selectedNetworks = value.with_networks || [];

  const toggleNumberInList = (
    key: 'with_genres' | 'with_companies' | 'with_networks',
    id: number
  ) => {
    const current = value[key] || [];
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    onChange({
      ...value,
      [key]: next.length > 0 ? next : undefined,
    });
  };

  return (
    <div className="space-y-5 rounded-2xl border border-border/60 bg-muted/20 p-4">
      {/* Row 1: Media Type & Sort */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Tipe Media</Label>
          <Select
            value={mediaType}
            onValueChange={(nextType: 'movie' | 'tv') =>
              onChange({
                ...value,
                media_type: nextType,
                with_genres: undefined,
                with_networks: nextType === 'tv' ? value.with_networks : undefined,
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="movie">Film (Movie)</SelectItem>
              <SelectItem value="tv">Serial TV (TV Series)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Urutkan Berdasarkan</Label>
          <Select
            value={value.sort_by || 'popularity.desc'}
            onValueChange={(sort_by: NonNullable<DiscoverParams['sort_by']>) =>
              onChange({ ...value, sort_by })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Row 2: Language & Rating & Vote Count */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Bahasa / Negara Asal</Label>
          <Select
            value={value.with_original_language || 'all'}
            onValueChange={(lang) =>
              onChange({
                ...value,
                with_original_language: lang === 'all' ? undefined : lang,
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Min. Rating TMDB (0–9)</Label>
          <Input
            type="number"
            min={0}
            max={9.5}
            step={0.1}
            placeholder="Contoh: 7.2"
            value={value.vote_average_gte ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                vote_average_gte: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </div>

        <div className="space-y-2">
          <Label>Min. Jumlah Vote</Label>
          <Input
            type="number"
            min={0}
            step={50}
            placeholder="Contoh: 200"
            value={value.vote_count_gte ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                vote_count_gte: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </div>
      </div>

      {/* Row 3: Year Range */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Dari Tahun (Opsional)</Label>
          <Input
            type="number"
            min={1920}
            max={2030}
            placeholder="Contoh: 2015"
            value={value.year_gte ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                year_gte: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </div>
        <div className="space-y-2">
          <Label>Sampai Tahun (Opsional)</Label>
          <Input
            type="number"
            min={1920}
            max={2030}
            placeholder="Contoh: 2026"
            value={value.year_lte ?? ''}
            onChange={(e) =>
              onChange({
                ...value,
                year_lte: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </div>
      </div>

      {/* Row 4: Genres Multi-Select */}
      <div className="space-y-2">
        <Label>Genre (pilih 1 atau lebih)</Label>
        <div className="flex flex-wrap gap-1.5">
          {genres.map((genre) => {
            const active = selectedGenres.includes(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => toggleNumberInList('with_genres', genre.id)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-background text-muted-foreground border-border hover:text-foreground'
                )}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 5: Studio / Network Quick Presets */}
      {mediaType === 'tv' ? (
        <div className="space-y-2">
          <Label>Platform / Network TV (Opsional)</Label>
          <div className="flex flex-wrap gap-1.5">
            {TV_NETWORKS.map((net) => {
              const active = selectedNetworks.includes(net.id);
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() => toggleNumberInList('with_networks', net.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                    active
                      ? 'bg-cyan-500 text-black font-bold border-cyan-500'
                      : 'bg-background text-muted-foreground border-border hover:text-foreground'
                  )}
                >
                  {net.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <Label>Studio / Production House (Opsional)</Label>
          <div className="flex flex-wrap gap-1.5">
            {MOVIE_STUDIOS.map((studio) => {
              const active = selectedCompanies.includes(studio.id);
              return (
                <button
                  key={studio.id}
                  type="button"
                  onClick={() => toggleNumberInList('with_companies', studio.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                    active
                      ? 'bg-amber-500 text-black font-bold border-amber-500'
                      : 'bg-background text-muted-foreground border-border hover:text-foreground'
                  )}
                >
                  {studio.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
