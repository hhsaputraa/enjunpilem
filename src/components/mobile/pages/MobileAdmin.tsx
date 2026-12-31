import React from 'react';
import { AdminGuard } from '@/components/AdminGuard';
import { AdminWorkspace } from '@/components/admin/AdminWorkspace';

export const MobileAdmin: React.FC = () => {
  return (
    <AdminGuard>
      <AdminWorkspace isMobileShell />
    </AdminGuard>
  );
};
