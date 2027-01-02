import type { StreamingServer } from '@/services/streaming';
import { getMovieDetails, getTVDetails } from '@/services/tmdb';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

const STREAMING_ORIGINS: Record<StreamingServer, string> = {
  vidsrc: 'https://vidsrc.sh',
  vidrock: 'https://vidrock.net',
};

const preconnectedOrigins = new Set<string>();
let desktopChunkPrefetched = false;
let mobileChunkPrefetched = false;

const shouldSkipPrefetch = (): boolean => {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g';
};

export const preconnectStreamingServer = (server: StreamingServer): void => {
  if (typeof document === 'undefined' || !document.head) return;
  const origin = STREAMING_ORIGINS[server];
  if (!origin || preconnectedOrigins.has(origin)) return;

  const existing = document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`);
  if (existing) {
    preconnectedOrigins.add(origin);
    return;
  }

  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = origin;
  link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
  preconnectedOrigins.add(origin);
};

export const prefetchWatchChunk = (isMobile: boolean): void => {
  if (shouldSkipPrefetch()) return;

  if (isMobile) {
    if (mobileChunkPrefetched) return;
    mobileChunkPrefetched = true;
    void import('@/components/mobile/pages/MobileWatch').catch(() => {
      mobileChunkPrefetched = false;
    });
    return;
  }

  if (desktopChunkPrefetched) return;
  desktopChunkPrefetched = true;
  void import('@/pages/Watch').catch(() => {
    desktopChunkPrefetched = false;
  });
};

export const prefetchWatchMedia = (type: 'movie' | 'tv', id: string | number): void => {
  if (shouldSkipPrefetch()) return;
  const strId = String(id);
  if (!strId) return;

  prefetchWatchChunk(false);
  void (type === 'movie' ? getMovieDetails(strId) : getTVDetails(strId)).catch(() => {
    // Ignore background prefetch errors
  });
};
