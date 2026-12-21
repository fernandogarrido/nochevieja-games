import HostApp from '@/host/HostApp';

export const metadata = { title: 'Panel del presentador · NOCHEVIEJA GAMES' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HostApp eventId={id} />;
}
