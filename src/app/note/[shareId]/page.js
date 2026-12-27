import NoteShareClient from '@/components/NoteShareClient';

export default async function ShareNotePage({ params }) {
  const { shareId } = await params;
  return <NoteShareClient shareId={shareId} />;
}
