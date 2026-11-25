import { redirect } from 'next/navigation';

// Admin and staff share one home page.
export default function AdminHome() {
  redirect('/staff');
}
