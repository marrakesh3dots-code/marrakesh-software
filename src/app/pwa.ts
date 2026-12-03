import { toast } from 'sonner';

let deferred: any = null;
const subs = new Set<() => void>();
export const install = {
  get ready() { return !!deferred; },
  subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  async prompt() { await deferred?.prompt(); await deferred?.userChoice; deferred = null; subs.forEach((f) => f()); },
};
export function registerPwa() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; subs.forEach((f) => f()); });
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  let updating = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then((r) => {
    const offer = (w: ServiceWorker) => toast('A new version is ready', { duration: Infinity, action: { label: 'Update', onClick: () => { updating = true; w.postMessage('update'); } } });
    if (r.waiting && navigator.serviceWorker.controller) offer(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    setInterval(() => void r.update().catch(() => {}), 30 * 60_000);
  }).catch(() => {});
}
const key = (s: string) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export async function pushSubscribe(vapid: string) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked in this browser');
  const r = await navigator.serviceWorker.ready;
  return (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(vapid) })).toJSON();
}
export const pushSupported = () => import.meta.env.PROD && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
