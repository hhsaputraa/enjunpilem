import { AdminGuard } from '@/components/AdminGuard';
import { AdminWorkspace } from '@/components/admin/AdminWorkspace';

const Admin = () => {
  return (
    <AdminGuard>
      <AdminWorkspace />
    </AdminGuard>
  );
};

export default Admin;
