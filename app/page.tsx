import { redirect } from 'next/navigation';
import { isSignedIn } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function Home() {
  redirect((await isSignedIn()) ? '/app' : '/login');
}
