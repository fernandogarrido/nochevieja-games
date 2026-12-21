import ModApp from './ModApp';

export const metadata = { title: 'Moderación · NOCHEVIEJA GAMES' };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ invite?: string }> }) {
  const { id } = await params;
  const { invite } = await searchParams;
  return <ModApp eventId={id} invite={invite ?? null} />;
}
