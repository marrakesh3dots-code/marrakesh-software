import { Gem, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CustomerPicker, type Cust } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Empty, Notice, Page, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, Input, SearchBox, Seg, Textarea } from '@/components/ui/form';
import { Dialog, Tabs } from '@/components/ui/overlay';
import { useAuth } from '@/hooks/auth';
import { useGet, useListState, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { LOYALTY_TYPES } from '@/utils/constants';
import { cx, date, dateTime, inr, phone, uid } from '@/utils/format';

export function AdjustPoints({ customer, onClose }: { customer?: Cust; onClose: () => void }) {
  const [key] = useState(uid()); const [c, setC] = useState<Cust | null>(customer ?? null); const [kind, setKind] = useState<'add' | 'remove'>('add'); const [n, setN] = useState(''); const [reason, setReason] = useState('');
  const m = useSave(() => api.post('/loyalty/adjust', { customer: c!._id, points: (kind === 'add' ? 1 : -1) * Number(n), reason, idempotencyKey: key }), { done: onClose });
  return <Dialog open size="sm" onClose={onClose} title="Adjust points" desc="Recorded in the points ledger and audit log." onSubmit={(e) => { e.preventDefault(); m.mutate(undefined as any); }} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={m.isPending} disabled={!c || !(Number(n) > 0) || !reason.trim()}>Save adjustment</Button></>}><div className="space-y-4"><CustomerPicker value={c} onChange={setC} /><div className="flex items-end gap-3"><Seg label="Adjustment" value={kind} onChange={setKind} options={[{ value: 'add', label: 'Add' }, { value: 'remove', label: 'Remove' }]} /><Input wrap="flex-1" label="Points" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, ''))} /></div><Textarea label="Reason" required rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></div></Dialog>;
}
export default function Loyalty() {
  const { user, can } = useAuth(); const nav = useNavigate(); const [tab, setTab] = useState('ledger'); const [adj, setAdj] = useState(false); const l = useListState({ type: '', from: '', to: '' }); const b = useListState({}); const q = useGet<any[]>(tab === 'ledger' ? '/loyalty/transactions' : null, l.params); const bal = useGet<any[]>(tab === 'balances' ? '/loyalty/balances' : null, b.params); const s = useGet('/loyalty/summary').data?.data;
  return (
    <Page title="Loyalty points" sub={user!.app.loyaltyEnabled ? `1 point = ${inr(user!.app.pointValue)}` : undefined} actions={can('loyalty.adjust') && <Button icon={Plus} onClick={() => setAdj(true)}>Adjust points</Button>}>
      {!user!.app.loyaltyEnabled && <div className="mb-4"><Notice>Loyalty is switched off. {can('settings.manage') && <Link to="/settings?tab=loyalty" className="font-bold underline">Set it up in Settings</Link>}</Notice></div>}
      {s && <div className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line lg:grid-cols-4">{[['Outstanding', s.outstanding], ['Earned', s.earned], ['Redeemed', s.redeemed], ['Expired', s.expired]].map(([k, v]) => <div key={k} className="bg-white p-4"><p className="text-xs font-semibold text-muted">{k}</p><p className="num text-xl font-extrabold text-brand-dark">{Number(v).toLocaleString('en-IN')}</p></div>)}</div>}
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'ledger', label: 'Transactions' }, { key: 'balances', label: 'Customer balances' }]}>
        {tab === 'ledger' ? <><Filters><FilterSelect label="All types" value={l.s.type} onChange={(v) => l.set({ type: v })} options={LOYALTY_TYPES} /><input type="date" aria-label="From" className="input w-auto grow sm:grow-0" value={l.s.from} onChange={(e) => l.set({ from: e.target.value })} /><input type="date" aria-label="To" className="input w-auto grow sm:grow-0" value={l.s.to} onChange={(e) => l.set({ to: e.target.value })} /></Filters><DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} onPage={(page) => l.set({ page })} onRow={(r) => nav(r.invoice && can('invoices.view') ? `/invoices/${r.invoice._id}` : `/customers/${r.customer?._id}?tab=loyalty`)} empty={<Empty icon={Gem} title="No point transactions" />} cols={[{ key: 'c', header: 'Customer', mobile: 'title', cell: (r) => <><p className="font-bold">{r.customer?.name}</p><p className="text-xs text-muted">{r.customer?.code}</p></> }, { key: 't', header: 'Type', cell: (r) => <Status value={r.type} /> }, { key: 'd', header: 'Date', cell: (r) => dateTime(r.createdAt) }, { key: 'x', header: 'Details', cell: (r) => r.reason ?? r.invoice?.number ?? '—' }, { key: 'u', header: 'By', cell: (r) => r.username }, { key: 'p', header: 'Points', right: true, mobile: 'corner', cell: (r) => <b className={cx(r.points < 0 ? 'text-danger' : 'text-brand')}>{r.points > 0 && '+'}{r.points}</b> }, { key: 'b', header: 'Balance', right: true, cell: (r) => r.balanceAfter }]} /></> : <><Filters><SearchBox value={b.s.q} onChange={(v) => b.set({ q: v })} placeholder="Search customers" /></Filters><DataTable rows={bal.data?.data} meta={bal.data?.meta} loading={bal.isFetching} error={bal.error} onPage={(page) => b.set({ page })} onRow={(r) => nav(`/customers/${r._id}?tab=loyalty`)} empty={<Empty icon={Gem} title="No balances yet" />} cols={[{ key: 'c', header: 'Customer', mobile: 'title', cell: (r) => <><p className="font-bold">{r.name}</p><p className="num text-xs text-muted">{phone(r.phone)}</p></> }, { key: 'v', header: 'Visits', right: true, cell: (r) => r.visitCount }, { key: 'l', header: 'Last visit', cell: (r) => date(r.lastVisitAt) }, { key: 'b', header: 'Points', right: true, mobile: 'corner', cell: (r) => <b>{r.loyaltyBalance}</b> }]} /></>}
      </Tabs>{adj && <AdjustPoints onClose={() => setAdj(false)} />}
    </Page>
  );
}
