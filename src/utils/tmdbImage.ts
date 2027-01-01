import { tmdbConfig } from '@/config/env';

export type TMDBImageSize =
  | 'w92'
  | 'w185'
  | 'w300'
  | 'w342'
  | 'w500'
  | 'w780'
  | 'w1280'
  | 'original';

const IMAGE_BASE_URL = tmdbConfig.imageBaseUrl;

export const getImageUrl = (path: string, size: TMDBImageSize = 'w500'): string => {
  if (!path) return '/placeholder.svg';
  return `${IMAGE_BASE_URL}/${size}${path}`;
};

export const getResponsiveImageUrl = (path: string): string => {
  if (!path) return '/placeholder.svg';
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const size: TMDBImageSize = isMobile ? 'w185' : 'w342';
  return `${IMAGE_BASE_URL}/${size}${path}`;
};
