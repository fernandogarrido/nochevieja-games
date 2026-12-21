'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import HostApp from '@/host/HostApp';

function EventPage() {
  const id = useSearchParams().get('id') ?? '';
  return <HostApp key={id} eventId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh grid place-items-center text-white/60">Cargando…</div>}>
      <EventPage />
    </Suspense>
  );
}
