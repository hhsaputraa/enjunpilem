import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { useToast } from '@/hooks/use-toast';

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { toast } = useToast();

  const loading = authLoading || adminLoading;

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) {
      toast({
        title: 'Akses ditolak',
        description: 'Halaman Admin Studio hanya dapat diakses oleh akun admin.',
        variant: 'destructive',
      });
      navigate('/', { replace: true });
    }
  }, [loading, user, isAdmin, navigate, toast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground">Memverifikasi akses admin...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 p-6 text-center">
        <ShieldAlert className="h-10 w-10 text-destructive" />
        <h2 className="text-lg font-bold">Akses Terbatas</h2>
        <p className="text-sm text-muted-foreground">Mengalihkan kembali ke beranda...</p>
      </div>
    );
  }

  return <>{children}</>;
};
