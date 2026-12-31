import {
  Award,
  Calendar,
  Clapperboard,
  Compass,
  Crown,
  Film,
  Flame,
  Gem,
  Ghost,
  Globe,
  Heart,
  Layers,
  LucideIcon,
  Play,
  Popcorn,
  Radio,
  Rocket,
  Shield,
  Smile,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  Trophy,
  Tv,
  Wand2,
  Zap,
} from 'lucide-react';
import { TMDBMediaItem } from '@/types/tmdb';

export const CMS_ICON_MAP: Record<string, LucideIcon> = {
  Film,
  Tv,
  Star,
  Flame,
  Trophy,
  Zap,
  TrendingUp,
  Ticket,
  Sparkles,
  Heart,
  Clapperboard,
  Award,
  Calendar,
  Compass,
  Ghost,
  Rocket,
  Smile,
  Globe,
  Wand2,
  Gem,
  Crown,
  Radio,
  Shield,
  Popcorn,
  Play,
  Layers,
};

export const CMS_ICON_NAMES = Object.keys(CMS_ICON_MAP);

export const getCmsIcon = (iconName?: string | null): LucideIcon => {
  if (!iconName) return Film;
  return CMS_ICON_MAP[iconName] || Film;
};

export interface AccentStyle {
  iconBg: string;
  bar: string;
  badge: string;
  ring: string;
  text: string;
}

export const ACCENT_COLOR_MAP: Record<string, AccentStyle> = {
  primary: {
    iconBg: 'bg-primary/10 text-primary',
    bar: 'bg-primary',
    badge: 'bg-primary/15 text-primary border-primary/30',
    ring: 'ring-primary/30',
    text: 'text-primary',
  },
  amber: {
    iconBg: 'bg-amber-500/15 text-amber-500',
    bar: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
    ring: 'ring-amber-500/30',
    text: 'text-amber-500',
  },
  rose: {
    iconBg: 'bg-rose-500/15 text-rose-500',
    bar: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
    ring: 'ring-rose-500/30',
    text: 'text-rose-500',
  },
  sky: {
    iconBg: 'bg-sky-500/15 text-sky-500',
    bar: 'bg-sky-500',
    badge: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
    ring: 'ring-sky-500/30',
    text: 'text-sky-500',
  },
  cyan: {
    iconBg: 'bg-cyan-500/15 text-cyan-500',
    bar: 'bg-cyan-500',
    badge: 'bg-cyan-500/15 text-cyan-500 border-cyan-500/30',
    ring: 'ring-cyan-500/30',
    text: 'text-cyan-500',
  },
  violet: {
    iconBg: 'bg-violet-500/15 text-violet-500',
    bar: 'bg-violet-500',
    badge: 'bg-violet-500/15 text-violet-500 border-violet-500/30',
    ring: 'ring-violet-500/30',
    text: 'text-violet-500',
  },
  emerald: {
    iconBg: 'bg-emerald-500/15 text-emerald-500',
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    ring: 'ring-emerald-500/30',
    text: 'text-emerald-500',
  },
  blue: {
    iconBg: 'bg-blue-500/15 text-blue-500',
    bar: 'bg-blue-500',
    badge: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    ring: 'ring-blue-500/30',
    text: 'text-blue-500',
  },
};

export const getAccentStyle = (color?: string | null): AccentStyle => {
  if (!color) return ACCENT_COLOR_MAP.primary;
  return ACCENT_COLOR_MAP[color] || ACCENT_COLOR_MAP.primary;
};

/**
 * Null-safe helpers sesuai aturan Data & API Null Safety di AGENTS.md.
 */
export const getSafeYear = (item?: Partial<TMDBMediaItem> | null): string => {
  const raw = item?.release_date || item?.first_air_date;
  if (!raw || typeof raw !== 'string') return '';
  const year = raw.split('-')[0];
  return /^\d{4}$/.test(year) ? year : '';
};

export const getSafeRating = (item?: Partial<TMDBMediaItem> | null): string => {
  return typeof item?.vote_average === 'number' && !Number.isNaN(item.vote_average)
    ? item.vote_average.toFixed(1)
    : '0.0';
};

export const getSafeTitle = (item?: Partial<TMDBMediaItem> | null): string => {
  return item?.title || item?.name || 'Tanpa Judul';
};

export const getSafeMediaType = (item?: Partial<TMDBMediaItem> | null): 'movie' | 'tv' => {
  if (item?.media_type === 'tv' || item?.media_type === 'movie') return item.media_type;
  return item?.first_air_date && !item?.release_date ? 'tv' : 'movie';
};
