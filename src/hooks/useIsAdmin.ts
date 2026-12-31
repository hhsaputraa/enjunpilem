import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { checkIsAdmin } from '@/services/cms';

export const useIsAdmin = () => {
  const { user, loading: authLoading } = useAuth();

  const query = useQuery({
    queryKey: ['is-admin', user?.id],
    queryFn: () => checkIsAdmin(user?.id),
    enabled: !authLoading,
    staleTime: 5 * 60 * 1000,
  });

  return {
    isAdmin: query.data?.isAdmin ?? false,
    isDbAdmin: query.data?.isDbAdmin ?? false,
    isEnvAdmin: query.data?.isEnvAdmin ?? false,
    dbReady: query.data?.dbReady ?? true,
    isLoading: authLoading || query.isLoading,
    refetch: query.refetch,
  };
};
