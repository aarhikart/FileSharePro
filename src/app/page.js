import { getSessionUser } from '@/lib/auth';
import LandingPage from '@/components/LandingPage';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialUser = await getSessionUser();
  return <LandingPage initialUser={initialUser} />;
}
