import StaffShell from '@/app/components/shell/StaffShell';

// Every /admin/* page uses the shared staff shell. Per-module access is
// enforced by the nested layouts (aed, dental, health-stations, users, ...).
export default function AdminLayout({ children }) {
  return <StaffShell>{children}</StaffShell>;
}
