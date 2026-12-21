import { bus } from '@/server/bus';
import { hasRole } from '@/server/auth';
import { getEvent } from '@/server/store';
import { handle, loadEvent } from '@/server/http';
import { hostLive, publicLive } from '@/server/live';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Server-Sent Events: la tele y los móviles reciben la proyección pública; el presentador, la completa. */
export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const event = loadEvent(id);
  const wantsHost = new URL(req.url).searchParams.get('role') === 'host';
  const isHost = wantsHost && (await hasRole(event, 'host'));
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let pending: NodeJS.Timeout | null = null;
      let closed = false;
      const send = () => {
        pending = null;
        if (closed) return;
        const ev = getEvent(id);
        if (!ev) return;
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(isHost ? hostLive(ev) : publicLive(ev))}\n\n`));
        } catch {
          cleanup();
        }
      };
      const onChange = () => {
        if (!pending) pending = setTimeout(send, 25);
      };
      const ping = setInterval(() => {
        try {
          controller.enqueue(enc.encode(`: ping\n\n`));
        } catch {
          cleanup();
        }
      }, 15000);
      cleanup = () => {
        if (closed) return;
        closed = true;
        bus.off(`change:${id}`, onChange);
        clearInterval(ping);
        if (pending) clearTimeout(pending);
        try {
          controller.close();
        } catch {}
      };
      bus.on(`change:${id}`, onChange);
      req.signal.addEventListener('abort', () => cleanup());
      controller.enqueue(enc.encode(`retry: 2000\n\n`));
      send();
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});
