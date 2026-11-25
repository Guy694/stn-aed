import { redirect } from 'next/navigation';

// Citizens land straight on the map: no splash delay in an emergency.
export default function Home() {
  redirect('/map');
}
