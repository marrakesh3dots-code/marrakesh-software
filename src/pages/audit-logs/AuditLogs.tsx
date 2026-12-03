import { ScrollText } from 'lucide-react';
import { useState } from 'react';
import { DataTable } from '@/components/tables/DataTable';
import { Empty, Info, Page } from '@/components/ui/basics';
import { Filters, FilterSelect, SearchBox } from '@/components/ui/form';
import { Drawer } from '@/components/ui/overlay';
import { useGet, useListState } from '@/hooks/data';
import { dateTime, inr } from '@/utils/format';
import { actionText } from '../dashboard/Dashboard';
import { useUsers } from '../leads/Leads';

const MONEY = /^(total|amount|price|discount|balance|promoPrice|unitPrice|billAmount)$/;
const val = (k: string, v: any) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'number' && MONEY.test(k) ? inr(v) : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v));
function Values({ title, data }: { title: string; data: any }) {
  if (!data || !Object.keys(data).length) return null;
  return <div><h3 className="mb-2 font-bold">{title}</h3><dl className="divide-y divide-line rounded-[10px] border border-line">{Object.entries(data).map(([k, v]) => <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 px-3 py-2 text-[13px]"><dt className="text-muted">{k}</dt><dd className="[overflow-wrap:anywhere] whitespace-pre-wrap">{val(k, v)}</dd></div>)}</dl></div>;
}
export default function AuditLogs() {
  const users = useUsers().data?.data ?? []; const [x, setX] = useState<any>(null); const l = useListState({ module: '', user: '', from: '', to: '' }); const q = useGet<any[]>('/audit-logs', { ...l.params, limit: 30 });
  return (
    <Page title="Audit logs" sub="A permanent record of important actions">
      <Filters><SearchBox value={l.s.q} onChange={(v) => l.set({ q: v })} placeholder="Search action, record or reason" /><FilterSelect label="All modules" value={l.s.module} onChange={(v) => l.set({ module: v })} options={q.data?.meta.modules ?? []} /><FilterSelect label="All users" value={l.s.user} onChange={(v) => l.set({ user: v })} options={users.map((u) => ({ value: u._id, label: u.name }))} /><input type="date" aria-label="From" className="input w-auto grow sm:grow-0" value={l.s.from} onChange={(e) => l.set({ from: e.target.value })} /><input type="date" aria-label="To" className="input w-auto grow sm:grow-0" value={l.s.to} onChange={(e) => l.set({ to: e.target.value })} /></Filters>
      <DataTable rows={q.data?.data} meta={q.data?.meta} loading={q.isFetching} error={q.error} onPage={(page) => l.set({ page })} onRow={setX} empty={<Empty icon={ScrollText} title="No entries match" />} cols={[{ key: 'a', header: 'Action', mobile: 'title', cell: (r) => <b>{actionText(r.action)}</b> }, { key: 'r', header: 'Record', cell: (r) => r.recordLabel || '—' }, { key: 'm', header: 'Module', cell: (r) => r.module }, { key: 'u', header: 'User', cell: (r) => r.username?.split(' (')[0] }, { key: 'x', header: 'Reason', cell: (r) => r.reason || '—' }, { key: 'd', header: 'When', cell: (r) => dateTime(r.createdAt) }]} />
      {x && <Drawer open onClose={() => setX(null)} title={actionText(x.action)} desc={dateTime(x.createdAt)}><div className="space-y-5"><dl className="grid grid-cols-2 gap-4"><Info label="User">{x.username}</Info><Info label="Module">{x.module}</Info><Info label="Record">{x.recordLabel}</Info><Info label="IP address">{x.ip}</Info>{x.reason && <div className="col-span-2"><Info label="Reason">{x.reason}</Info></div>}</dl><Values title="Before" data={x.old} /><Values title="After" data={x.new} /></div></Drawer>}
    </Page>
  );
}
