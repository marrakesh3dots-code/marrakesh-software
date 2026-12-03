import { CalendarClock, MessageCircle, Phone, Receipt } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, ErrorState, Info, SkeletonList, Status } from '@/components/ui/basics';
import { Drawer, useConfirm } from '@/components/ui/overlay';
import { useCan } from '@/hooks/auth';
import { useGet, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { EDITABLE, NEXT } from '@/utils/constants';
import { dateTime, inr, longDate, mins, phone, time, today } from '@/utils/format';
import { Compose } from '../retention/Retention';
import { EditForm } from './BookingForm';

const VERB: Record<string, string> = { Confirmed: 'Confirm', 'Pending Confirmation': 'Mark pending', 'Checked In': 'Check in', 'In Progress': 'Start service', Completed: 'Complete', 'No Show': 'No-show' };
export function AppointmentDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const can = useCan(); const nav = useNavigate(); const ask = useConfirm(); const q = useGet(`/appointments/${id}`, undefined, { keep: false }); const a = q.data?.data;
  const [edit, setEdit] = useState(false); const [msg, setMsg] = useState(false);
  const set = useSave((v: { status: string; reason?: string }) => api.post(`/appointments/${id}/status`, v));
  const cancel = async () => { const reason = await ask({ title: 'Cancel this appointment?', confirm: 'Cancel appointment', danger: true, reason: 'Why is it cancelled?' }); if (reason !== null) set.mutate({ status: 'Cancelled', reason }); };
  const go = async (s: string) => { if (s === 'No Show' && (await ask({ title: 'Mark as no-show?', text: 'This counts as a missed appointment for the customer.', confirm: 'Mark no-show' })) === null) return; set.mutate({ status: s }); };
  const past = a && new Date(a.start) < new Date();
  const next = a ? (NEXT[a.status] ?? []).filter((s) => (s !== 'No Show' || past) && (s !== 'Checked In' || a.date === today())) : [];
  const [main, ...rest] = next; const billed = a?.visit?.invoice;
  return (
    <Drawer open onClose={onClose} title={a ? (a.customer?.name ?? 'Appointment') : 'Appointment'} desc={a ? `${a.code}, ${a.source}` : undefined}
      footer={a && <>{can('appointments.cancel') && !['Completed', 'Cancelled', 'No Show'].includes(a.status) && <Button variant="ghost" className="mr-auto text-danger" onClick={() => void cancel()}>Cancel</Button>}{can('appointments.edit') && EDITABLE.includes(a.status) && <Button variant="secondary" icon={CalendarClock} onClick={() => setEdit(true)}>Edit or reschedule</Button>}{can('appointments.edit') && rest.map((s) => <Button key={s} variant="secondary" loading={set.isPending && set.variables?.status === s} onClick={() => void go(s)}>{VERB[s]}</Button>)}{can('appointments.edit') && main && <Button loading={set.isPending && set.variables?.status === main} onClick={() => void go(main)}>{VERB[main]}</Button>}{can('billing.create') && a.visit && !billed && a.visit.status !== 'Cancelled' && <Button icon={Receipt} variant={main ? 'secondary' : 'primary'} onClick={() => nav(`/pos?visit=${a.visit._id}`)}>Create bill</Button>}</>}>
      {q.error ? <ErrorState error={q.error} /> : !a ? <SkeletonList /> : <div className="space-y-5">
        <div className="rounded-xl bg-ivory p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-extrabold text-brand-dark">{time(a.start)} to {time(a.end)}</p><Status value={a.status} /></div><p className="text-muted">{longDate(a.start)}</p></div>
        {a.customer?.phone && <div className="flex flex-wrap gap-2"><Link to={`/customers/${a.customer._id}`} className="inline-flex min-h-10 items-center rounded-[10px] bg-brand-soft px-3.5 font-semibold text-brand">Open profile</Link><a href={`tel:${a.customer.phone}`} className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-brand-soft px-3.5 font-semibold text-brand"><Phone className="size-4" />{phone(a.customer.phone)}</a>{can('retention.send') && <Button variant="quiet" icon={MessageCircle} onClick={() => setMsg(true)}>Send reminder</Button>}</div>}
        <div><h3 className="mb-2 font-bold">Services</h3><ul className="divide-y divide-line rounded-[10px] border border-line">{a.services.map((s: any) => <li key={s._id} className="flex items-center justify-between gap-3 px-3.5 py-2.5"><span className="min-w-0"><span className="block font-semibold">{s.name}{s.variantName && ` (${s.variantName})`}</span><span className="text-xs text-muted">{time(s.start)}, {mins(s.duration)}, {s.staff?.name ?? 'unassigned'}</span></span>{s.price !== undefined && s.price !== null && <span className="num">{inr(s.price)}</span>}</li>)}</ul></div>
        <dl className="grid grid-cols-2 gap-4">{a.visit && <Info label="Visit"><Link className="font-semibold text-brand underline" to={`/visits?id=${a.visit._id}`}>{a.visit.code}</Link></Info>}{a.lead && <Info label="Lead"><Link className="font-semibold text-brand underline" to={`/leads?id=${a.lead._id}`}>{a.lead.code}</Link></Info>}<Info label="Booked by">{a.createdBy?.name}</Info>{a.cancelReason && <Info label="Cancelled because">{a.cancelReason}</Info>}</dl>
        {a.notes && <div><p className="eyebrow mb-1">Notes</p><p className="whitespace-pre-line">{a.notes}</p></div>}
        <details><summary className="min-h-9 cursor-pointer font-bold">History</summary><ol className="mt-2 space-y-2">{a.history.map((h: any, i: number) => <li key={i} className="text-[13px]"><b>{h.action}</b>{h.detail && `, ${h.detail}`} <span className="text-muted">{h.user}, {dateTime(h.at)}</span></li>)}</ol></details>
      </div>}
      {edit && a && <EditForm a={a} onClose={() => setEdit(false)} />}{msg && a && <Compose customer={a.customer} appointment={id} prefer="Appointment reminder" onClose={() => setMsg(false)} />}
    </Drawer>
  );
}
