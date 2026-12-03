import { CreditCard } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RangePicker } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Empty, LinkButton, Page } from '@/components/ui/basics';
import { Filters, FilterSelect, SearchBox, Seg } from '@/components/ui/form';
import { useGet, useListState } from '@/hooks/data';
import { METHODS } from '@/utils/constants';
import { addDays, dateTime, inr, today } from '@/utils/format';

export default function Payments() {
  const nav = useNavigate(); const t = today(); const [r, setR] = useState({ from: addDays(t, -29), to: t }); const l = useListState({ method: '', type: 'payments' }); const q = useGet<any[]>('/payments', { ...l.params, ...r }); const totals: any[] = q.data?.meta.totals ?? []; const sum = totals.reduce((a, x) => a + x.amount, 0); const refunds = l.s.type === 'refunds';
  return (
    <Page title="Payments" sub="Money received and returned" actions={<LinkButton to="/invoices?outstanding=true">Outstanding invoices</LinkButton>}>
      <Filters><Seg label="Type" value={l.s.type} onChange={(v) => l.set({ type: v })} options={[{ value: 'payments', label: 'Received' }, { value: 'refunds', label: 'Refunds' }]} /><RangePicker value={r} onChange={(v) => { setR(v); l.set({}); }} /><FilterSelect label="All methods" value={l.s.method} onChange={(v) => l.set({ method: v })} options={METHODS} /><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Payment ID or reference" /></Filters>
      <div className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 lg:grid-cols-6"><div className="bg-white p-4"><p className="text-xs font-semibold text-muted">{refunds ? 'Refunded' : 'Received'}</p><p className="num text-xl font-extrabold text-brand-dark">{inr(sum)}</p></div>{METHODS.map((m) => { const x = totals.find((z) => z.method === m); return <div key={m} className="bg-white p-4"><p className="text-xs font-semibold text-muted">{m}</p><p className="num text-lg font-bold">{inr(x?.amount ?? 0)}</p><p className="text-xs text-muted">{x?.count ?? 0} entries</p></div>; })}</div>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} retry={() => void q.refetch()} onPage={(page) => l.set({ page })} sort={l.s.sort} order={l.s.order} onSort={l.toggleSort} onRow={(x) => x.invoice && nav(`/invoices/${x.invoice._id}`)} empty={<Empty icon={CreditCard} title={refunds ? 'No refunds in this period' : 'No payments in this period'} />}
        cols={[{ key: 'c', header: 'Customer', mobile: 'title', cell: (x) => <><p className="font-bold">{x.customer?.name}</p><p className="text-xs text-muted">{x.number}</p></> }, { key: 'd', header: 'Date', sort: 'date', cell: (x) => dateTime(x.date) }, { key: 'm', header: 'Method', cell: (x) => `${x.method}${x.reference ? `, ${x.reference}` : ''}` }, { key: 'i', header: 'Invoice', cell: (x) => x.invoice?.number }, ...(refunds ? [{ key: 'r', header: 'Reason', cell: (x: any) => x.reason }] : []), { key: 'b', header: 'By', cell: (x) => x.createdByName }, { key: 'a', header: 'Amount', sort: 'amount', right: true, mobile: 'corner', cell: (x) => <b>{inr(x.amount)}</b> }]} />
    </Page>
  );
}
