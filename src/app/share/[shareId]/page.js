import SharePageClient from '@/components/SharePageClient';

export default async function SharePage({ params }) {
  const { shareId } = await params;
  return <SharePageClient shareId={shareId} />;
}
