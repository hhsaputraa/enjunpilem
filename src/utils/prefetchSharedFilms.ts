import type { QueryClient } from '@tanstack/react-query';

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

let desktopPrefetched = false;
let mobilePrefetched = false;

const shouldSkipPrefetch = (): boolean => {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as NavigatorWithConnection).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
};

export const prefetchSharedFilmsRoute = (
  queryClient: QueryClient,
  target: 'desktop' | 'mobile'
): void => {
  if (shouldSkipPrefetch()) return;

  if (target === 'desktop') {
    if (desktopPrefetched) return;
    desktopPrefetched = true;
    void import('@/pages/SharedFilms');
  } else {
    if (mobilePrefetched) return;
    mobilePrefetched = true;
    void import('@/components/mobile/pages/MobileSharedFilms');
  }

  void import('@/services/sharedCollections').then(({ fetchSharedCollections }) => {
    void queryClient.prefetchQuery({
      queryKey: ['shared-collections'] as const,
      queryFn: fetchSharedCollections,
      staleTime: 5 * 60 * 1000,
    });
  });
};
