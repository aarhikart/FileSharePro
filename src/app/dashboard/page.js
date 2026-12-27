import { getSessionUser } from '@/lib/auth';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const initialUser = await getSessionUser();
  return <DashboardClient initialUser={initialUser} />;
}
