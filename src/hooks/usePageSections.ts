import { useQuery } from '@tanstack/react-query';
import {
  getAdminDashboardStats,
  getAllPageSectionsAdmin,
  getPageSections,
  getSectionBySlug,
} from '@/services/cms';
import { PageKey, PageSection } from '@/types/cms';

export const pageSectionsQueryKey = (pageKey: PageKey, includeInactive = false) =>
  ['cms-page-sections', pageKey, includeInactive ? 'admin' : 'public'] as const;

export const allAdminSectionsQueryKey = ['cms-page-sections', 'all', 'admin'] as const;

export const useAllAdminSections = () => {
  const query = useQuery({
    queryKey: allAdminSectionsQueryKey,
    queryFn: getAllPageSectionsAdmin,
    staleTime: 30 * 1000,
  });

  return {
    ...query,
    sections: query.data?.sections ?? [],
    isUsingFallback: query.data?.isUsingFallback ?? false,
    dbReady: query.data?.dbReady ?? true,
  };
};

export const useAdminDashboardStats = () => {
  return useQuery({
    queryKey: ['cms-admin-dashboard-stats'],
    queryFn: getAdminDashboardStats,
    staleTime: 60 * 1000,
  });
};

export const usePageSections = (
  pageKey: PageKey,
  options?: { includeInactive?: boolean; platform?: 'desktop' | 'mobile' }
) => {
  const includeInactive = options?.includeInactive ?? false;
  const platform = options?.platform;

  const query = useQuery({
    queryKey: pageSectionsQueryKey(pageKey, includeInactive),
    queryFn: () => getPageSections(pageKey, { includeInactive }),
    staleTime: includeInactive ? 30 * 1000 : 3 * 60 * 1000,
  });

  const rawSections = query.data?.sections ?? [];
  const filteredSections: PageSection[] = platform
    ? rawSections.filter(
        (sec) => sec.visible_on === 'all' || sec.visible_on === platform
      )
    : rawSections;

  return {
    ...query,
    sections: filteredSections,
    isUsingFallback: query.data?.isUsingFallback ?? false,
    dbReady: query.data?.dbReady ?? true,
  };
};

export const useSectionBySlug = (slug: string | null) => {
  return useQuery({
    queryKey: ['cms-section-by-slug', slug],
    queryFn: () => (slug ? getSectionBySlug(slug) : null),
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
  });
};
