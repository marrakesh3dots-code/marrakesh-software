import { useEffect, useState } from 'react';
import { LineEditor, lineInfo, type Line } from '@/components/forms/LineEditor';
import { CustomerPicker, useServices, type Cust } from '@/components/forms/pickers';
import { Button, Notice, Skeleton } from '@/components/ui/basics';
import { Input, Select, Textarea } from '@/components/ui/form';
import { Drawer } from '@/components/ui/overlay';
import { useCan } from '@/hooks/auth';
import { useGet, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { APPT_SOURCES } from '@/utils/constants';
import { addDays, clock, cx, date, hhmm, mins, today } from '@/utils/format';

type Slot = { date: string; time: string; staff?: string };
/** Free start times. With one person chosen it shows theirs; otherwise times when anyone suitable is free. */
function Slots({ d, lines, value, onPick, exclude }: { d: string; lines: Line[]; value: string; onPick: (t: string) => void; exclude?: string }) {
  const services = useServices().data?.data ?? [];
  const infos = lines.map((l) => ({ l, ...lineInfo(services, l) })); const total = infos.reduce((a, x) => a + x.duration, 0);
  const q = useGet(lines.length && total ? '/appointments/availability' : null, { date: d, duration: total, services: [...new Set(lines.map((l) => l.service))].join(','), exclude });
  const ids = [...new Set(lines.map((l) => l.staff).filter(Boolean))] as string[];
  const data = q.data?.data;
  if (!lines.length) return <p className="text-[13px] text-muted">Add a service to see free times.</p>;
  if (!data) return <Skeleton className="h-24" />;
  if (data.closed) return <Notice>The salon is closed on this day.</Notice>;
  const chosen = data.staff.filter((s: any) => ids.includes(s._id)); const away = chosen.filter((s: any) => s.unavailable);
  if (away.length) return <Notice tone="red">{away.map((s: any) => s.unavailable).join('. ')}.</Notice>;
  // Several people: a time is offered when each is free for the whole booking; the server checks the exact parts.
  const pool = ids.length ? chosen : data.staff.filter((s: any) => s.eligible);
  const times: string[] = ids.length ? (chosen[0]?.slots ?? []).filter((t: string) => chosen.every((s: any) => s.slots.includes(t))) : [...new Set<string>(pool.flatMap((s: any) => s.slots))].sort();
  return <div><p className="mb-2 text-[13px] text-muted">{times.length ? `${times.length} start times free for ${mins(total)}` : 'No free time on this day. Try another day or staff member.'}</p><div className="grid max-h-48 grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-5">{times.map((t) => <button key={t} type="button" aria-pressed={t === value} onClick={() => onPick(t)} className={cx('num min-h-10 rounded-lg border text-[13px] font-semibold', t === value ? 'border-brand bg-brand text-white' : 'border-line hover:border-brand hover:bg-brand-soft')}>{clock(t)}</button>)}</div></div>;
}
const Dates = ({ d, time, onD, onT, lines, exclude, err }: any) => (
  <div className="space-y-3"><div className="grid grid-cols-2 gap-3"><Input label="Date" type="date" min={today()} value={d} onChange={(e) => onD(e.target.value)} error={err.date?.[0]} /><Input label="Start time" type="time" value={time} onChange={(e) => onT(e.target.value)} error={err.time?.[0]} /></div><div className="flex gap-1.5 overflow-x-auto">{Array.from({ length: 7 }, (_, i) => addDays(today(), i)).map((x, i) => <button key={x} type="button" onClick={() => onD(x)} className={cx('min-h-10 shrink-0 rounded-lg px-3 text-[13px] font-semibold', x === d ? 'bg-brand text-white' : 'bg-brand-soft text-brand')}>{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : new Date(`${x}T12:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</button>)}</div>{d && <Slots d={d} lines={lines} value={time} onPick={onT} exclude={exclude} />}</div>
);

export function BookingForm({ slot, customerId, leadId, serviceId, onClose, onDone }: { slot: Slot; customerId?: string; leadId?: string; serviceId?: string; onClose: () => void; onDone: (a: any) => void }) {
  const can = useCan(); const pre = useGet(customerId ? `/customers/${customerId}` : null).data?.data;
  const [c, setC] = useState<Cust | null>(null); const [lines, setLines] = useState<Line[]>(serviceId ? [{ service: serviceId, staff: slot.staff ?? null }] : []);
  const [d, setD] = useState(slot.date); const [time, setTime] = useState(slot.time); const [notes, setNotes] = useState(''); const [status, setStatus] = useState('Confirmed'); const [source, setSource] = useState(leadId ? 'Lead conversion' : 'Receptionist');
  const [err, setErr] = useState<Record<string, string[]>>({}); const [msg, setMsg] = useState('');
  useEffect(() => { if (pre) setC(pre); }, [pre]);
  useEffect(() => { if (c && !leadId && c.visitCount !== undefined) setSource(c.visitCount > 0 ? 'Repeat customer' : 'Receptionist'); }, [c, leadId]);
  const history = useGet<any[]>(c && can('appointments.view') ? '/appointments' : null, { customer: c?._id, limit: 4 }).data?.data;
  const save = useSave(() => api.post('/appointments', { customer: c?._id ?? '', lead: leadId, date: d, time, services: lines.map(({ service, variant, staff }) => ({ service, variant, staff })), notes, source, status }), { done: (r) => onDone(r.data), onError: (e) => { setErr(e.details ?? {}); setMsg(e.message); return true; } });
  const submit = () => { const x: Record<string, string[]> = {}; if (!c) x.customer = ['Choose a customer']; if (!lines.length) x.services = ['Add at least one service']; if (!time) x.time = ['Choose a time']; if (!d) x.date = ['Choose a date']; setErr(x); setMsg(''); if (!Object.keys(x).length) save.mutate(undefined as any); };
  return (
    <Drawer open onClose={onClose} title="Book appointment" size="md" onSubmit={(e) => { e.preventDefault(); submit(); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Book appointment</Button></>}>
      <div className="space-y-5">{msg && <div role="alert"><Notice tone="red">{msg}</Notice></div>}
        <CustomerPicker value={c} onChange={setC} autoFocus={!customerId} error={err.customer?.[0]} />
        {c && !!history?.length && <div className="rounded-[10px] bg-ivory p-3 text-[13px]"><p className="mb-1 font-semibold">Recent bookings</p>{history.map((a) => <p key={a._id} className="flex justify-between gap-3 py-0.5"><span className="truncate">{date(a.start)}, {a.services.map((s: any) => `${s.name}${s.staff ? ` with ${s.staff.name}` : ''}`).join(', ')}</span><span className={cx('shrink-0', a.status === 'No Show' ? 'font-semibold text-danger' : 'text-muted')}>{a.status}</span></p>)}</div>}
        <LineEditor lines={lines} onChange={(l) => setLines(l.map((x) => (x.staff === null && slot.staff && lines.length < l.length && x === l[l.length - 1] ? { ...x, staff: slot.staff } : x)))} assign={can('appointments.assign_staff')} errors={err} />
        <Dates d={d} time={time} onD={setD} onT={setTime} lines={lines} err={err} />
        <div className="grid gap-4 sm:grid-cols-2"><Select label="Status" options={['Confirmed', 'Pending Confirmation', 'Requested']} value={status} onChange={(e) => setStatus(e.target.value)} /><Select label="Source" options={APPT_SOURCES} value={source} onChange={(e) => setSource(e.target.value)} /></div>
        <Textarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Drawer>
  );
}
export function EditForm({ a, onClose }: { a: any; onClose: () => void }) {
  const can = useCan(); const [lines, setLines] = useState<Line[]>(a.services.map((s: any) => ({ service: s.service, variant: s.variant ?? null, staff: s.staff?._id ?? null })));
  const [d, setD] = useState(a.date); const [time, setTime] = useState(hhmm(a.start)); const [notes, setNotes] = useState(a.notes ?? ''); const [err, setErr] = useState<Record<string, string[]>>({}); const [msg, setMsg] = useState('');
  const save = useSave(() => api.put(`/appointments/${a._id}`, { date: d, time, services: lines.map(({ service, variant, staff }) => ({ service, variant, staff })), notes }), { done: onClose, onError: (e) => { setErr(e.details ?? {}); setMsg(e.message); return true; } });
  const moved = d !== a.date || time !== hhmm(a.start);
  return <Drawer open onClose={onClose} title={`Edit ${a.code}`} onSubmit={(e) => { e.preventDefault(); setErr({}); setMsg(''); save.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending} disabled={!lines.length || !time}>{moved ? 'Reschedule' : 'Save'}</Button></>}><div className="space-y-5">{msg && <div role="alert"><Notice tone="red">{msg}</Notice></div>}<LineEditor lines={lines} onChange={setLines} assign={can('appointments.assign_staff')} errors={err} /><Dates d={d} time={time} onD={setD} onT={setTime} lines={lines} exclude={a._id} err={err} /><Textarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div></Drawer>;
}
