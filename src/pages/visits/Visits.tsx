import { CheckCircle2, Circle, Footprints, PlayCircle, Plus, Receipt, Star } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LineEditor, type Line } from '@/components/forms/LineEditor';
import { CustomerPicker, useStaff, type Cust } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Empty, ErrorState, Info, Notice, Page, SkeletonList, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, Input, SearchBox, Textarea } from '@/components/ui/form';
import { Dialog, Drawer, useConfirm } from '@/components/ui/overlay';
import { useAuth, useCan } from '@/hooks/auth';
import { useGet, useListState, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { addDays, cx, date, inr, mins, time, today } from '@/utils/format';

function WalkIn({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const [c, setC] = useState<Cust | null>(null); const [lines, setLines] = useState<Line[]>([]); const [notes, setNotes] = useState(''); const [err, setErr] = useState<any>({});
  const save = useSave(() => api.post('/visits', { customer: c?._id, services: lines.map(({ service, variant, staff }) => ({ service, variant, staff })), notes }), { done: (r) => onDone(r.data._id), onError: (e) => { if (e.code === 'VISIT_OPEN') { onDone(e.details.visit); return; } setErr(e.details); } });
  return <Drawer open onClose={onClose} title="Start walk-in visit" onSubmit={(e) => { e.preventDefault(); if (!c) return setErr({ customer: ['Choose a customer'] }); if (!lines.length) return setErr({ services: ['Add at least one service'] }); setErr({}); save.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Start visit</Button></>}><div className="space-y-5"><CustomerPicker value={c} onChange={setC} autoFocus error={err.customer?.[0]} /><LineEditor lines={lines} onChange={setLines} errors={err} /><Textarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div></Drawer>;
}
function EditServices({ v, onClose }: { v: any; onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>(v.services.map((s: any) => ({ _id: s._id, service: s.service, variant: s.variant ?? null, staff: s.staff?._id ?? null, qty: s.qty })));
  const save = useSave(() => api.patch(`/visits/${v._id}`, { services: lines }), { done: onClose });
  return <Dialog open onClose={onClose} title="Edit services" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!lines.length} loading={save.isPending}>Save</Button></>}><LineEditor lines={lines} onChange={setLines} /></Dialog>;
}
function After({ v }: { v: any }) {
  const [next, setNext] = useState(v.nextVisitDate ?? ''); const [rating, setRating] = useState(v.feedback?.rating ?? 0); const [comment, setComment] = useState(v.feedback?.comment ?? ''); const [notes, setNotes] = useState(v.notes ?? '');
  const save = useSave(() => api.patch(`/visits/${v._id}`, { nextVisitDate: next || null, notes, ...(rating ? { feedback: { rating, comment } } : {}) }));
  return <div className="space-y-4 rounded-xl border border-line p-4"><h3 className="font-bold">After the visit</h3><div><Input label="Next recommended visit" type="date" min={today()} value={next} onChange={(e) => setNext(e.target.value)} /><div className="mt-2 flex flex-wrap gap-2">{[14, 30, 45, 90].map((n) => <Button key={n} size="sm" variant="quiet" onClick={() => setNext(addDays(today(), n))}>{n} days</Button>)}</div></div><div><p className="mb-1 text-[13px] font-semibold">Customer feedback</p><div className="flex" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="grid size-11 place-items-center"><Star className={cx('size-6', n <= rating ? 'fill-gold text-gold' : 'text-[#c9ccc4]')} /></button>)}</div>{rating > 0 && <Input aria-label="Feedback comment" placeholder="Comment" value={comment} onChange={(e) => setComment(e.target.value)} />}</div><Textarea label="Notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /><Button loading={save.isPending} onClick={() => save.mutate(undefined as any)}>Save</Button></div>;
}
function VisitDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { can, user } = useAuth(); const nav = useNavigate(); const ask = useConfirm(); const q = useGet(`/visits/${id}`, undefined, { keep: false }); const v = q.data?.data; const [edit, setEdit] = useState(false);
  const line = useSave((x: { l: string; status: string }) => api.post(`/visits/${id}/lines/${x.l}/status`, { status: x.status }), { quiet: true });
  const done = useSave(() => api.post(`/visits/${id}/complete`)); const cancel = useSave((reason: string) => api.post(`/visits/${id}/cancel`, { reason }));
  const live = v && ['Open', 'In Progress'].includes(v.status); const mine = (s: any) => can('visits.edit') || (can('visits.update_own') && s.staff?._id === user!.staff?._id);
  return (
    <Drawer open onClose={onClose} title={v ? v.customer?.name : 'Visit'} desc={v ? `${v.code}, ${date(v.date)}` : undefined} footer={v && can('visits.edit') && <>{!v.invoice && v.status !== 'Cancelled' && <Button variant="ghost" className="mr-auto text-danger" onClick={() => void ask({ title: 'Cancel this visit?', danger: true, confirm: 'Cancel visit', reason: true }).then((r) => r !== null && cancel.mutate(r))}>Cancel visit</Button>}{live && <Button variant="secondary" loading={done.isPending} onClick={() => done.mutate(undefined as any)}>Complete visit</Button>}{can('billing.create') && !v.invoice && v.status !== 'Cancelled' && <Button icon={Receipt} onClick={() => nav(`/pos?visit=${id}`)}>Create bill</Button>}</>}>
      {q.error ? <ErrorState error={q.error} /> : !v ? <SkeletonList /> : <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2"><Status value={v.status} />{v.paymentStatus && <Status value={v.paymentStatus} />}</div>
        <div><div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Services</h3>{live && !v.invoice && can('visits.edit') && <Button size="sm" variant="ghost" onClick={() => setEdit(true)}>Edit</Button>}</div><ul className="space-y-2">{v.services.map((s: any) => <li key={s._id} className="flex items-center gap-3 rounded-[10px] border border-line p-3">{s.status === 'Completed' ? <CheckCircle2 className="size-5 shrink-0 text-brand" /> : s.status === 'In Progress' ? <PlayCircle className="size-5 shrink-0 text-gold" /> : <Circle className="size-5 shrink-0 text-[#c9ccc4]" />}<span className="min-w-0 flex-1"><span className="block font-semibold">{s.name}{s.variantName && ` (${s.variantName})`}{s.qty > 1 && ` × ${s.qty}`}</span><span className="text-xs text-muted">{s.staff?.name ?? 'Unassigned'}, {mins(s.duration)}{s.completedAt && `, done ${time(s.completedAt)}`}</span></span>{live && mine(s) && s.status !== 'Completed' && <Button size="sm" variant="quiet" loading={line.isPending && line.variables?.l === s._id} onClick={() => line.mutate({ l: s._id, status: s.status === 'Pending' ? 'In Progress' : 'Completed' })}>{s.status === 'Pending' ? 'Start' : 'Done'}</Button>}</li>)}</ul></div>
        <dl className="grid grid-cols-2 gap-4">{v.appointment && <Info label="Appointment"><Link className="font-semibold text-brand underline" to={`/appointments?id=${v.appointment._id}`}>{v.appointment.code}</Link></Info>}{v.invoice && <Info label="Invoice"><Link className="font-semibold text-brand underline" to={`/invoices/${v.invoice._id}`}>{v.invoice.number}</Link></Info>}{v.invoice && <Info label="Bill amount">{inr(v.billAmount)}</Info>}{v.invoice && <Info label="Points">{v.pointsEarned} earned, {v.pointsRedeemed} used</Info>}<Info label="Started">{time(v.startedAt)}</Info>{v.completedAt && <Info label="Completed">{time(v.completedAt)}</Info>}</dl>
        {v.status === 'Completed' && !v.invoice && can('billing.create') && <Notice>This visit has not been billed.</Notice>}{v.status !== 'Cancelled' && can('visits.edit') && <After key={v.updatedAt} v={v} />}{v.notes && !can('visits.edit') && <Info label="Notes">{v.notes}</Info>}
      </div>}{edit && <EditServices v={v} onClose={() => setEdit(false)} />}
    </Drawer>
  );
}
export default function Visits() {
  const can = useCan(); const [sp, setSp] = useSearchParams(); const [walk, setWalk] = useState(false); const staff = useStaff().data?.data ?? [];
  const l = useListState({ status: sp.get('status') ?? '', staff: '', from: sp.get('from') ?? '', to: sp.get('to') ?? '', unbilled: '' }); const q = useGet<any[]>('/visits', l.params);
  const open = (x: string | null) => setSp(x ? { id: x } : {}, { replace: true }); const id = sp.get('id'); const money = can('invoices.view');
  return (
    <Page title="Customer visits" sub="Service sessions from check-in to bill" actions={can('visits.create') && <Button icon={Plus} onClick={() => setWalk(true)}>Walk-in visit</Button>}>
      <Filters><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Visit ID" className="max-w-60" /><FilterSelect label="All statuses" value={l.s.status} onChange={(v) => l.set({ status: v })} options={['Open', 'In Progress', 'Completed', 'Cancelled']} />{can('visits.view') && <FilterSelect label="All staff" value={l.s.staff} onChange={(v) => l.set({ staff: v })} options={staff.map((s) => ({ value: s._id, label: s.name }))} />}<FilterSelect label="Billed or not" value={l.s.unbilled} onChange={(v) => l.set({ unbilled: v })} options={[{ value: 'true', label: 'Not billed' }]} /><input type="date" aria-label="From" className="input w-auto grow sm:grow-0" value={l.s.from} onChange={(e) => l.set({ from: e.target.value })} /><input type="date" aria-label="To" className="input w-auto grow sm:grow-0" value={l.s.to} onChange={(e) => l.set({ to: e.target.value })} /></Filters>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} retry={() => void q.refetch()} onPage={(page) => l.set({ page })} onRow={(r) => open(r._id)} empty={<Empty icon={Footprints} title="No visits" text="Visits start when a customer is checked in, walks in, or is billed." />}
        cols={[{ key: 'c', header: 'Customer', mobile: 'title', cell: (r) => <><p className="font-bold">{r.customer?.name}</p><p className="text-xs text-muted">{r.code}{r.appointment && ` · ${r.appointment.code}`}</p></> }, { key: 'st', header: 'Status', mobile: 'corner', cell: (r) => <Status value={r.status} /> }, { key: 'd', header: 'Date', cell: (r) => `${date(r.date)}, ${time(r.startedAt)}` }, { key: 's', header: 'Services', cell: (r) => r.services.map((s: any) => s.name).join(', ') }, { key: 'w', header: 'Staff', cell: (r) => [...new Set(r.services.map((s: any) => s.staff?.name).filter(Boolean))].join(', ') || '—' }, ...(money ? [{ key: 'b', header: 'Bill', right: true, cell: (r: any) => (r.invoice ? inr(r.billAmount) : '—') }, { key: 'p', header: 'Payment', cell: (r: any) => <Status value={r.paymentStatus} /> }] : [])]} />
      {id && <VisitDetail key={id} id={id} onClose={() => open(null)} />}{walk && <WalkIn onClose={() => setWalk(false)} onDone={(x) => { setWalk(false); setTimeout(() => open(x)); }} />}
    </Page>
  );
}
