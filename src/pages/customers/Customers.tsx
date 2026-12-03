import { Download, GitMerge, Plus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CustomerPicker, type Cust } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Avatar, Badge, Button, Empty, Notice, Page, SkeletonList, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, SearchBox, Textarea } from '@/components/ui/form';
import { Dialog } from '@/components/ui/overlay';
import { useAuth } from '@/hooks/auth';
import { useGet, useListState, useSave } from '@/hooks/data';
import { api, download } from '@/services/api';
import { CONSENT, TAGS } from '@/utils/constants';
import { date, phone, today } from '@/utils/format';
import { CustomerForm } from './CustomerForm';

const tagTone = (t: string) => (t === 'VIP' || t === 'Bridal' ? 'gold' : t === 'Inactive' ? 'red' : 'grey') as any;
export const Tags = ({ tags = [] }: { tags?: string[] }) => <span className="flex flex-wrap gap-1">{tags.map((t) => <Badge key={t} tone={tagTone(t)}>{t}</Badge>)}</span>;

export function MergeDialog({ first, onClose }: { first?: Cust; onClose: () => void }) {
  const [src, setSrc] = useState<Cust | null>(null); const [tgt, setTgt] = useState<Cust | null>(first ?? null); const [reason, setReason] = useState('');
  const dups = useGet<any[]>(first ? null : '/customers/duplicates');
  const m = useSave(() => api.post('/customers/merge', { source: src!._id, target: tgt!._id, reason }), { done: onClose });
  return (
    <Dialog open onClose={onClose} size="lg" title="Merge duplicate customers" desc="All history moves to the customer you keep. This cannot be undone." onSubmit={(e) => { e.preventDefault(); m.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" variant="danger" disabled={!src || !tgt || src._id === tgt._id || !reason.trim()} loading={m.isPending}>Merge customers</Button></>}>
      {!first && <div className="mb-5"><h3 className="mb-2 font-bold">Possible duplicates</h3>{dups.isPending ? <SkeletonList rows={2} /> : !dups.data?.data.length ? <p className="text-muted">None found</p> : <ul className="max-h-48 space-y-2 overflow-y-auto">{dups.data.data.map((g) => <li key={g.reason + g.customers[0]._id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line p-3"><span className="min-w-0"><span className="block text-xs text-muted">{g.reason}</span>{g.customers.map((c: any) => `${c.name} (${c.code})`).join(', ')}</span><Button size="sm" variant="secondary" onClick={() => { setTgt(g.customers[0]); setSrc(g.customers[1]); }}>Select</Button></li>)}</ul>}</div>}
      <div className="grid gap-4 sm:grid-cols-2"><CustomerPicker label="Keep this customer" value={tgt} onChange={setTgt} /><CustomerPicker label="Merge this one into it" value={src} onChange={setSrc} error={src && tgt && src._id === tgt._id ? 'Choose a different customer' : undefined} /></div>
      <Textarea wrap="mt-4" label="Reason" required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />{src && tgt && src._id !== tgt._id && <div className="mt-4"><Notice>Appointments, visits, invoices, payments and points of <b>{src.name}</b> will move to <b>{tgt.name}</b>.</Notice></div>}
    </Dialog>
  );
}

export default function Customers() {
  const { can, user } = useAuth(); const nav = useNavigate(); const [sp] = useSearchParams(); const [add, setAdd] = useState(false); const [merge, setMerge] = useState(false);
  const l = useListState({ tag: '', status: '', consent: '', inactiveDays: sp.get('inactiveDays') ?? '', hasPoints: '' });
  const q = useGet<any[]>('/customers', l.params); const rt = user!.app.retention;
  const exp = async () => { try { const { page: _p, limit: _l, ...f } = l.params as any; await download('/customers/export', `customers-${today()}.csv`, f); } catch (e: any) { toast.error(e.message); } };
  return (
    <Page title="Customers" sub={q.data ? `${q.data.meta.total} ${l.s.q || l.s.tag || l.s.inactiveDays ? 'matching' : 'in total'}` : undefined} actions={<>{can('customers.merge') && <Button variant="ghost" icon={GitMerge} onClick={() => setMerge(true)}>Duplicates</Button>}{can('customers.export') && <Button variant="secondary" icon={Download} onClick={() => void exp()}>Export</Button>}{can('customers.create') && <Button icon={Plus} onClick={() => setAdd(true)}>Add customer</Button>}</>}>
      <Filters><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Search name, mobile or ID" /><FilterSelect label="All tags" value={l.s.tag} onChange={(v) => l.set({ tag: v })} options={TAGS} /><FilterSelect label="Any last visit" value={l.s.inactiveDays} onChange={(v) => l.set({ inactiveDays: v })} options={[...new Set([rt.inactive1, rt.inactive2, rt.inactive3])].map((n) => ({ value: String(n), label: `Away ${n}+ days` }))} /><FilterSelect label="Any consent" value={l.s.consent} onChange={(v) => l.set({ consent: v })} options={CONSENT} /><FilterSelect label="Any points" value={l.s.hasPoints} onChange={(v) => l.set({ hasPoints: v })} options={[{ value: 'true', label: 'Has points' }]} /><FilterSelect label="Active" value={l.s.status} onChange={(v) => l.set({ status: v })} options={['Archived', 'Merged']} /></Filters>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} retry={() => void q.refetch()} onPage={(page) => l.set({ page })} onRow={(r) => nav(`/customers/${r._id}`)} sort={l.s.sort} order={l.s.order} onSort={l.toggleSort} empty={<Empty icon={UsersRound} title={l.s.q ? 'No customers match' : 'No customers yet'} action={can('customers.create') && <Button icon={Plus} onClick={() => setAdd(true)}>Add customer</Button>} />}
        cols={[{ key: 'n', header: 'Customer', sort: 'name', mobile: 'title', cell: (r) => <span className="flex items-center gap-3"><Avatar name={r.name} size="sm" /><span className="min-w-0"><span className="block truncate font-bold">{r.name}</span><span className="num text-xs text-muted">{phone(r.phone)}</span></span></span> }, { key: 'c', header: 'ID', mobile: 'corner', cell: (r) => <span className="num text-[13px] text-muted">{r.code}</span> }, { key: 't', header: 'Tags', cell: (r) => <Tags tags={r.tags} /> }, { key: 'v', header: 'Visits', sort: 'visitCount', right: true, cell: (r) => r.visitCount }, { key: 'l', header: 'Last visit', sort: 'lastVisitAt', cell: (r) => date(r.lastVisitAt) }, ...(can('loyalty.view') ? [{ key: 'p', header: 'Points', sort: 'loyaltyBalance', right: true, cell: (r: any) => r.loyaltyBalance }] : []), { key: 'm', header: 'Marketing', cell: (r) => <Status value={r.marketingConsent} /> }]} />
      {add && <CustomerForm onClose={() => setAdd(false)} onDone={(c) => nav(`/customers/${c._id}`)} />}{merge && <MergeDialog onClose={() => setMerge(false)} />}
    </Page>
  );
}
