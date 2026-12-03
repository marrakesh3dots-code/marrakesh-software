const TZ = 'Asia/Kolkata';
export const inr = (p?: number | null, o: { compact?: boolean } = {}) => {
  if (p === null || p === undefined) return '—';
  const v = p / 100;
  if (o.compact && Math.abs(v) >= 100_000) return `₹${(v / 100_000).toFixed(v >= 1_000_000 ? 1 : 2)}L`;
  return `${v < 0 ? '−' : ''}₹${Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`;
};
/** "1,234.50" typed by a person to paise; null when blank or invalid. */
export const toPaise = (s: string | number | null | undefined): number | null => {
  const t = String(s ?? '').replace(/[,₹\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
};
export const fromPaise = (p?: number | null) => (p === null || p === undefined ? '' : String(p / 100));

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
export const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const asDate = (d: string | Date) => (typeof d === 'string' && d.length === 10 ? new Date(`${d}T12:00:00+05:30`) : new Date(d));
export const date = (d?: string | Date | null) => (d ? asDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '—');
export const dayMonth = (d: string | Date) => asDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: TZ });
export const longDate = (d: string | Date) => asDate(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
export const time = (d?: string | Date | null) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }).toUpperCase() : '—');
export const dateTime = (d?: string | Date | null) => (d ? `${date(d)}, ${time(d)}` : '—');
export const hhmm = (d: string | Date) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
export const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
/** A local Date whose clock reads salon time, for the calendar on devices in other time zones. */
export const salonLocal = (d: string | Date) => new Date(new Date(d).toLocaleString('en-US', { timeZone: TZ }));
export const localYmd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const phone = (p?: string | null) => { if (!p) return '—'; const m = /^\+91(\d{5})(\d{5})$/.exec(p); return m ? `${m[1]} ${m[2]}` : p; };
export const ago = (d: string | Date) => {
  const s = (Date.now() - +new Date(d)) / 1000;
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return s < 7 * 86400 ? `${Math.floor(s / 86400)} d ago` : date(d);
};
export const mins = (n?: number) => (!n ? '—' : n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`);
export const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
export const uid = () => crypto.randomUUID();
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function periods() {
  const t = today();
  return [
    { key: 'today', label: 'Today', from: t, to: t }, { key: 'yesterday', label: 'Yesterday', from: addDays(t, -1), to: addDays(t, -1) },
    { key: '7', label: 'Last 7 days', from: addDays(t, -6), to: t }, { key: '30', label: 'Last 30 days', from: addDays(t, -29), to: t }, { key: 'month', label: 'This month', from: `${t.slice(0, 8)}01`, to: t },
  ];
}
