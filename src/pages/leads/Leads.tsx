import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, ArchiveRestore, CalendarPlus, MessageCircle, MoreHorizontal, Pencil, Phone, Plus, UserCheck, UserRoundSearch } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useServices } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Badge, Button, Empty, ErrorState, IconButton, Info, Notice, Page, SkeletonList, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, Input, SearchBox, Seg, Select, Textarea } from '@/components/ui/form';
import { Dialog, Drawer, Menu } from '@/components/ui/overlay';
import { useCan } from '@/hooks/auth';
import { fieldErrors, useGet, useListState, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { addDays, ago, cx, date, dateTime, inr, phone, today } from '@/utils/format';
import { LEAD_SOURCES, LEAD_STATUSES } from '@/utils/constants';
import { leadForm } from '@/validations';

export const useUsers = (on = true) => useGet<any[]>(on ? '/users/options' : null, undefined, { staleTime: 120_000 });
const FIELDS = ['name', 'phone', 'whatsapp', 'email', 'followUpDate', 'message', 'notes', 'campaign'];

function LeadForm({ lead, onClose, onDone }: { lead?: any; onClose: () => void; onDone: (id: string) => void }) {
  const can = useCan(); const services = useServices().data?.data ?? []; const users = useUsers().data?.data ?? [];
  const f = useForm<any>({ resolver: zodResolver(leadForm) as any, defaultValues: { name: lead?.name ?? '', phone: lead?.phone ?? '', whatsapp: lead?.whatsapp ?? '', email: lead?.email ?? '', source: lead?.source ?? 'Walk-in', campaign: lead?.campaign ?? '', service: lead?.service ?? '', message: lead?.message ?? '', assignedTo: lead?.assignedTo?._id ?? '', followUpDate: lead?.followUpDate ?? '', notes: lead?.notes ?? '' } });
  const save = useSave((v: any) => { const b = { ...v, interestedService: services.find((s) => s._id === v.service)?.name ?? lead?.interestedService ?? '' }; if (!can('leads.assign')) delete b.assignedTo; return lead ? api.patch(`/leads/${lead._id}`, b) : api.post('/leads', b); }, { done: (r) => { onDone(r.data._id); onClose(); }, onError: (e) => fieldErrors(e, f.setError, FIELDS) });
  const er: any = f.formState.errors; const r = (k: string) => ({ ...f.register(k), error: er[k]?.message });
  return (
    <Dialog open onClose={onClose} size="lg" title={lead ? 'Edit lead' : 'Create lead'} onSubmit={f.handleSubmit((v) => save.mutate(v))} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>{lead ? 'Save' : 'Create lead'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Name" required autoFocus {...r('name')} /><Input label="Mobile number" required type="tel" {...r('phone')} /><Select label="Source" options={LEAD_SOURCES} {...r('source')} /><Select label="Interested in" placeholder="Not decided" options={services.map((s) => ({ value: s._id, label: s.name }))} {...r('service')} /><Input label="Follow-up date" type="date" {...r('followUpDate')} />{can('leads.assign') && <Select label="Assigned to" placeholder="Unassigned" options={users.map((u) => ({ value: u._id, label: u.name }))} {...r('assignedTo')} />}<Input label="WhatsApp number" type="tel" hint="Only if different from the mobile" {...r('whatsapp')} /><Input label="Email" type="email" {...r('email')} /><Textarea wrap="sm:col-span-2" label="Message" {...r('message')} /><Input label="Campaign or source details" {...r('campaign')} /><Textarea label="Internal notes" rows={2} {...r('notes')} /></div>
    </Dialog>
  );
}
function ContactForm({ lead, onClose }: { lead: any; onClose: () => void }) {
  const [v, set] = useState({ channel: 'Phone', outcome: 'Spoke', note: '', followUpDate: lead.followUpDate ?? '', status: '', lostReason: '' });
  const save = useSave(() => api.post(`/leads/${lead._id}/contact`, { ...v, status: v.status || undefined }), { done: onClose });
  const t = today();
  return <Dialog open onClose={onClose} title={`Contact with ${lead.name}`} onSubmit={(e) => { e.preventDefault(); save.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Record contact</Button></>}><div className="grid gap-4 sm:grid-cols-2"><Select label="How" options={['Phone', 'WhatsApp', 'In person', 'Email', 'Other']} value={v.channel} onChange={(e) => set({ ...v, channel: e.target.value })} /><Select label="Outcome" options={['Spoke', 'No answer', 'Message left', 'Wrong number']} value={v.outcome} onChange={(e) => set({ ...v, outcome: e.target.value })} /><Textarea wrap="sm:col-span-2" label="Note" value={v.note} onChange={(e) => set({ ...v, note: e.target.value })} /><Select label="New status" placeholder={lead.status === 'New' ? 'Contacted (automatic)' : 'Keep current'} options={LEAD_STATUSES.filter((s) => !['New', 'Converted'].includes(s))} value={v.status} onChange={(e) => set({ ...v, status: e.target.value })} /><div><Input label="Next follow-up" type="date" min={t} value={v.followUpDate} onChange={(e) => set({ ...v, followUpDate: e.target.value })} /><div className="mt-2 flex gap-2">{[1, 3, 7].map((n) => <Button key={n} size="sm" variant="quiet" onClick={() => set({ ...v, followUpDate: addDays(t, n) })}>{n === 1 ? 'Tomorrow' : `${n} days`}</Button>)}</div></div>{v.status === 'Lost' && <Input wrap="sm:col-span-2" label="Why was it lost?" required value={v.lostReason} onChange={(e) => set({ ...v, lostReason: e.target.value })} />}</div></Dialog>;
}

function LeadDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const can = useCan(); const nav = useNavigate(); const q = useGet(`/leads/${id}`, undefined, { keep: false }); const l = q.data?.data;
  const [edit, setEdit] = useState(false); const [contact, setContact] = useState(false); const [lost, setLost] = useState<string | null>(null); const [note, setNote] = useState('');
  const patch = useSave((v: any) => api.patch(`/leads/${id}`, v));
  const addNote = useSave(() => api.post(`/leads/${id}/notes`, { text: note }), { done: () => setNote('') });
  const convert = useSave<"stay" | "book">(() => api.post(`/leads/${id}/convert`), { done: (r, then) => { const c = r.data.customer; if (then === 'book') nav(`/appointments?new=1&customer=${c._id}&lead=${id}${l.service ? `&service=${l.service}` : ''}`); else nav(`/customers/${c._id}`); } });
  const open = l && !['Converted', 'Lost'].includes(l.status);
  return (
    <Drawer open onClose={onClose} title={l ? l.name : 'Lead'} desc={l ? `${l.code}, ${l.source}, ${date(l.createdAt)}` : undefined} size="lg" footer={l && can('leads.edit') && <>{can('customers.create') && !l.customer && <Button variant="secondary" icon={UserCheck} loading={convert.isPending} onClick={() => convert.mutate('stay')}>Make customer</Button>}{can('appointments.create') && open && <Button icon={CalendarPlus} loading={convert.isPending} onClick={() => (l.customer ? nav(`/appointments?new=1&customer=${l.customer._id}&lead=${id}${l.service ? `&service=${l.service}` : ''}`) : convert.mutate('book'))}>Book appointment</Button>}</>}>
      {q.error ? <ErrorState error={q.error} /> : !l ? <SkeletonList /> : <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2"><Status value={l.status} />{l.archived && <Badge>Archived</Badge>}{l.contactAttempts > 0 && <span className="text-[13px] text-muted">{l.contactAttempts} contact attempt{l.contactAttempts > 1 ? 's' : ''}</span>}</div>
        <div className="flex flex-wrap gap-2"><a href={`tel:${l.phone}`} className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-brand-soft px-3.5 font-semibold text-brand"><Phone className="size-4" />{phone(l.phone)}</a><a href={`https://wa.me/${(l.whatsapp || l.phone).replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-[10px] bg-brand-soft px-3.5 font-semibold text-brand"><MessageCircle className="size-4" />WhatsApp</a>{can('leads.edit') && <><Button variant="secondary" size="sm" onClick={() => setContact(true)}>Record contact</Button><Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button></>}</div>
        {l.customer && <Notice tone="green">Linked to customer <Link className="font-bold underline" to={`/customers/${l.customer._id}`}>{l.customer.name}</Link> ({l.customer.code})</Notice>}
        {l.convertedInvoice && <Notice tone="green">Converted by <Link className="font-bold underline" to={`/invoices/${l.convertedInvoice._id}`}>{l.convertedInvoice.number}</Link> for {inr(l.convertedAmount)}</Notice>}
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Info label="Interested in">{l.interestedService}</Info><Info label="Assigned to">{l.assignedTo?.name ?? 'Unassigned'}</Info><Info label="Follow-up"><span className={cx(open && l.followUpDate && l.followUpDate <= today() && 'font-bold text-danger')}>{date(l.followUpDate)}</span></Info><Info label="Last contacted">{l.lastContactedAt && ago(l.lastContactedAt)}</Info><Info label="Email">{l.email}</Info><Info label="Campaign">{l.campaign}</Info>{l.lostReason && <Info label="Lost because">{l.lostReason}</Info>}</dl>
        {l.message && <div><p className="eyebrow mb-1">Message</p><p className="rounded-[10px] bg-ivory p-3 whitespace-pre-line">{l.message}</p></div>}{l.notes && <div><p className="eyebrow mb-1">Notes</p><p className="whitespace-pre-line">{l.notes}</p></div>}
        {can('leads.edit') && l.status !== 'Converted' && <Select label="Status" options={LEAD_STATUSES.filter((s) => s !== 'Converted')} hint="Becomes Converted automatically when the first bill is paid" value={l.status} disabled={patch.isPending} onChange={(e) => (e.target.value === 'Lost' ? setLost('') : patch.mutate({ status: e.target.value }))} />}
        {l.appointments.length > 0 && <div><h3 className="mb-2 font-bold">Appointments</h3><ul className="space-y-1.5">{l.appointments.map((a: any) => <li key={a._id}><Link to={`/appointments?id=${a._id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-[10px] border border-line px-3 hover:bg-ivory"><span>{dateTime(a.start)}</span><Status value={a.status} /></Link></li>)}</ul></div>}
        <div><h3 className="mb-2 font-bold">Activity</h3>{can('leads.edit') && <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) addNote.mutate(undefined as any); }}><input className="input" aria-label="Add a note" placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} /><Button type="submit" variant="secondary" loading={addNote.isPending}>Add</Button></form>}<ol className="space-y-3 border-l-2 border-line pl-4">{l.activities.map((a: any) => <li key={a._id} className="relative"><span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-gold" /><p className="whitespace-pre-line">{a.text}</p><p className="text-xs text-muted">{a.username}, {dateTime(a.createdAt)}</p></li>)}</ol></div>
      </div>}
      {edit && <LeadForm lead={l} onClose={() => setEdit(false)} onDone={() => {}} />}{contact && <ContactForm lead={l} onClose={() => setContact(false)} />}
      {lost !== null && <Dialog open size="sm" onClose={() => setLost(null)} title="Why was this lead lost?" onSubmit={(e) => { e.preventDefault(); patch.mutate({ status: 'Lost', lostReason: lost }, { onSuccess: () => setLost(null) }); }} footer={<Button type="submit" variant="danger" disabled={!lost.trim()} loading={patch.isPending}>Mark lost</Button>}><Input label="Reason" autoFocus value={lost} onChange={(e) => setLost(e.target.value)} /></Dialog>}
    </Drawer>
  );
}

export default function Leads() {
  const can = useCan(); const [sp, setSp] = useSearchParams(); const id = sp.get('id');
  const l = useListState({ status: '', source: '', assignedTo: '', due: sp.get('due') ?? '', archived: '', from: sp.get('from') ?? '' });
  const q = useGet<any[]>('/leads', l.params); const sum = useGet('/leads/summary').data?.data; const users = useUsers().data?.data ?? [];
  const open = (x: string | null) => setSp((p) => { if (x) p.set('id', x); else p.delete('id'); p.delete('new'); return p; }, { replace: true });
  const arch = useSave(({ id: i, archived }: any) => api.patch(`/leads/${i}`, { archived }));
  return (
    <Page title="Leads" sub="Enquiries from the website, phone, WhatsApp and walk-ins" actions={can('leads.create') && <Button icon={Plus} onClick={() => setSp({ new: '1' })}>Create lead</Button>}>
      <div className="mb-4 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"><Seg label="Status" value={l.s.due ? 'due' : l.s.status || 'all'} onChange={(v) => l.set(v === 'due' ? { due: 'true', status: '' } : { due: '', status: v === 'all' ? '' : v })} options={[{ value: 'all', label: 'All' }, { value: 'due', label: <>Follow-up due {sum?.due > 0 && <b>{sum.due}</b>}</> }, ...LEAD_STATUSES.map((s) => ({ value: s as string, label: <>{s} {sum?.byStatus[s] > 0 && <span className="num opacity-70">{sum.byStatus[s]}</span>}</> }))]} /></div>
      <Filters><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Search name or mobile" /><FilterSelect label="All sources" value={l.s.source} onChange={(v) => l.set({ source: v })} options={LEAD_SOURCES} /><FilterSelect label="Everyone" value={l.s.assignedTo} onChange={(v) => l.set({ assignedTo: v })} options={users.map((u) => ({ value: u._id, label: u.name }))} /><FilterSelect label="Active leads" value={l.s.archived} onChange={(v) => l.set({ archived: v })} options={[{ value: 'true', label: 'Archived leads' }]} />{l.s.from && <Button variant="quiet" size="sm" onClick={() => l.set({ from: '' })}>Since {date(l.s.from)} (clear)</Button>}</Filters>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} retry={() => void q.refetch()} onPage={(page) => l.set({ page })} onRow={(r) => open(r._id)} sort={l.s.sort} order={l.s.order} onSort={l.toggleSort}
        empty={<Empty icon={UserRoundSearch} title={l.s.q || l.s.status || l.s.source || l.s.due ? 'No leads match' : 'No leads yet'} text="Website enquiries appear here automatically." action={can('leads.create') && <Button icon={Plus} onClick={() => setSp({ new: '1' })}>Create lead</Button>} />}
        cols={[{ key: 'n', header: 'Name', sort: 'name', mobile: 'title', cell: (r) => <><p className="font-bold">{r.name}</p><p className="num text-xs text-muted">{phone(r.phone)} · {r.code}</p></> }, { key: 's', header: 'Status', sort: 'status', mobile: 'corner', cell: (r) => <Status value={r.status} /> }, { key: 'i', header: 'Interested in', cell: (r) => r.interestedService || '—' }, { key: 'src', header: 'Source', cell: (r) => r.source }, { key: 'a', header: 'Assigned to', cell: (r) => r.assignedTo?.name ?? '—' }, { key: 'f', header: 'Follow-up', sort: 'followUpDate', cell: (r) => <span className={cx(r.followUpDate && r.followUpDate <= today() && !['Converted', 'Lost'].includes(r.status) && 'font-bold text-danger')}>{date(r.followUpDate)}</span> }, { key: 'c', header: 'Received', sort: 'createdAt', cell: (r) => ago(r.createdAt) }]}
        actions={can('leads.edit') ? (r) => <Menu trigger={<IconButton icon={MoreHorizontal} label={`Actions for ${r.name}`} />} items={[{ label: 'Open', icon: UserRoundSearch, onSelect: () => open(r._id) }, { label: r.archived ? 'Restore' : 'Archive', icon: r.archived ? ArchiveRestore : Archive, onSelect: () => arch.mutate({ id: r._id, archived: !r.archived }) }]} /> : undefined} />
      {id && <LeadDetail key={id} id={id} onClose={() => open(null)} />}{sp.get('new') && can('leads.create') && <LeadForm onClose={() => setSp({}, { replace: true })} onDone={(x) => setTimeout(() => setSp({ id: x }, { replace: true }))} />}
    </Page>
  );
}
