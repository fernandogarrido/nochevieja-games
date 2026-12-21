import PlayApp from './PlayApp';

export const metadata = { title: 'Concursante · NOCHEVIEJA GAMES' };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayApp code={code.toUpperCase()} />;
}
