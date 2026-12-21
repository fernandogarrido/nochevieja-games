import 'server-only';
import { EventEmitter } from 'node:events';

const g = globalThis as unknown as { __ngBus?: EventEmitter };
export const bus: EventEmitter = (g.__ngBus ??= (() => {
  const e = new EventEmitter();
  e.setMaxListeners(500);
  return e;
})());

export function notify(eventId: string) {
  bus.emit(`change:${eventId}`);
}
