import StaffShell from '@/app/components/shell/StaffShell';

// Dashboard is for signed-in staff only (its API already requires a session).
export default function DashboardLayout({ children }) {
  return <StaffShell>{children}</StaffShell>;
}
