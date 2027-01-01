import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  duplicateSharedCollection,
  DuplicateSharedCollectionInput,
  fetchSharedCollectionById,
  fetchSharedCollections,
} from '@/services/sharedCollections';

export const SHARED_COLLECTIONS_QUERY_KEY = ['shared-collections'] as const;

export const useSharedCollections = (enabled: boolean = true) => {
  return useQuery({
    queryKey: SHARED_COLLECTIONS_QUERY_KEY,
    queryFn: fetchSharedCollections,
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useSharedCollectionById = (collectionId: string | null, enabled: boolean) => {
  return useQuery({
    queryKey: ['shared-collection', collectionId],
    queryFn: () => fetchSharedCollectionById(collectionId || ''),
    enabled: Boolean(collectionId && enabled),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useDuplicateSharedCollection = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: DuplicateSharedCollectionInput) => duplicateSharedCollection(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collections'] });
    },
  });
};
