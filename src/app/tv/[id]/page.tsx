import TvApp from './TvApp';

export const metadata = { title: 'Pantalla TV · NOCHEVIEJA GAMES' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TvApp eventId={id} />;
}
