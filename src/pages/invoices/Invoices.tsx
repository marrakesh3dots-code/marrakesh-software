import { FileText, Receipt } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DataTable } from '@/components/tables/DataTable';
import { Empty, LinkButton, Page, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, SearchBox } from '@/components/ui/form';
import { useCan } from '@/hooks/auth';
import { useGet, useListState } from '@/hooks/data';
import { INVOICE_STATUSES } from '@/utils/constants';
import { date, inr, phone } from '@/utils/format';

export default function Invoices() {
  const can = useCan(); const nav = useNavigate(); const [sp] = useSearchParams();
  const l = useListState({ status: sp.get('status') ?? '', from: sp.get('from') ?? '', to: sp.get('to') ?? '', outstanding: sp.get('outstanding') ?? '' }); const q = useGet<any[]>('/invoices', l.params);
  return (
    <Page title="Invoices" actions={can('billing.create') && <LinkButton variant="primary" icon={Receipt} to="/pos">Create bill</LinkButton>}>
      <Filters><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Invoice number, name or mobile" /><FilterSelect label="All statuses" value={l.s.status} onChange={(v) => l.set({ status: v, outstanding: '' })} options={INVOICE_STATUSES} /><FilterSelect label="Paid or due" value={l.s.outstanding} onChange={(v) => l.set({ outstanding: v, status: '' })} options={[{ value: 'true', label: 'Balance due' }]} /><input type="date" aria-label="From" className="input w-auto grow sm:grow-0" value={l.s.from} onChange={(e) => l.set({ from: e.target.value })} /><input type="date" aria-label="To" className="input w-auto grow sm:grow-0" value={l.s.to} onChange={(e) => l.set({ to: e.target.value })} /></Filters>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} retry={() => void q.refetch()} onPage={(page) => l.set({ page })} sort={l.s.sort} order={l.s.order} onSort={l.toggleSort} onRow={(r) => nav(r.status === 'Draft' ? `/pos?draft=${r._id}` : `/invoices/${r._id}`)} empty={<Empty icon={FileText} title="No invoices" action={can('billing.create') && <LinkButton variant="primary" to="/pos">Create bill</LinkButton>} />}
        cols={[{ key: 'n', header: 'Invoice', mobile: 'title', cell: (r) => <><p className="num font-bold">{r.number ?? 'Draft'}</p><p className="text-xs text-muted md:hidden">{r.customerSnapshot?.name}</p></> }, { key: 'c', header: 'Customer', mobile: 'hide', cell: (r) => <><p className="font-semibold">{r.customerSnapshot?.name}</p><p className="num text-xs text-muted">{phone(r.customerSnapshot?.phone)}</p></> }, { key: 'd', header: 'Date', sort: 'date', cell: (r) => date(r.date) }, { key: 't', header: 'Total', sort: 'total', right: true, cell: (r) => <b>{inr(r.total)}</b> }, { key: 'b', header: 'Due', sort: 'balance', right: true, cell: (r) => (['Issued', 'Partially Paid'].includes(r.status) ? <span className="font-bold text-danger">{inr(r.balance)}</span> : '—') }, { key: 's', header: 'Status', mobile: 'corner', cell: (r) => <Status value={r.status} /> }]} />
    </Page>
  );
}
