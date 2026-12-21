import ContributeApp from './ContributeApp';

export const metadata = { title: 'Envía tus secretos · NOCHEVIEJA GAMES' };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ContributeApp code={code.toUpperCase()} />;
}
