import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Chart } from '@/components/charts/Charts';
import { RangePicker } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Empty, ErrorState, Page, SkeletonList } from '@/components/ui/basics';
import { SearchBox } from '@/components/ui/form';
import { useCan } from '@/hooks/auth';
import { useGet, useListState } from '@/hooks/data';
import { download } from '@/services/api';
import { addDays, cx, date, inr, phone, today } from '@/utils/format';

const show = (v: any, f: string) => (v === null || v === undefined || v === '' ? '—' : f === 'money' ? inr(v) : f === 'percent' ? `${v}%` : f === 'date' ? date(v) : f === 'number' ? Number(v).toLocaleString('en-IN') : /^\+91\d{10}$/.test(v) ? phone(v) : String(v));
export default function Reports() {
  const can = useCan(); const [sp, setSp] = useSearchParams(); const t = today(); const [r, setR] = useState({ from: addDays(t, -29), to: t }); const l = useListState({}); const [busy, setBusy] = useState('');
  const cat = useGet<any[]>('/reports').data?.data ?? []; const key = sp.get('key') ?? cat[0]?.key; const params = { ...r, q: l.params.q, sort: l.s.sort, order: l.s.order }; const q = useGet(key ? `/reports/${key}` : null, params); const d = q.data?.data; const groups = [...new Set(cat.map((c) => c.group))]; const [page, setPage] = useState(1);
  const pick = (k: string) => { setSp({ key: k }); setPage(1); l.set({ q: '', sort: '', order: '' }); };
  const exp = async (type: 'csv' | 'pdf') => { setBusy(type); try { await download(`/reports/${key}/export`, `${key}-${r.from}-to-${r.to}.${type}`, { ...params, type }); } catch (e: any) { toast.error(e.message); } setBusy(''); };
  const size = 50; const rows = d?.rows ?? [];
  return (
    <Page wide title="Reports & analytics" actions={d && <><Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print</Button>{can('reports.export') && <><Button variant="secondary" icon={FileSpreadsheet} loading={busy === 'csv'} onClick={() => void exp('csv')}>CSV / Excel</Button><Button variant="secondary" icon={FileDown} loading={busy === 'pdf'} onClick={() => void exp('pdf')}>PDF</Button></>}</>}>
      <div className="grid items-start gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <div className="no-print lg:hidden"><select aria-label="Report" className="input" value={key} onChange={(e) => pick(e.target.value)}>{groups.map((g) => <optgroup key={g} label={g}>{cat.filter((c) => c.group === g).map((c) => <option key={c.key} value={c.key}>{c.title}</option>)}</optgroup>)}</select></div>
        <nav aria-label="Reports" className="card no-print sticky top-20 hidden max-h-[calc(100dvh-110px)] overflow-y-auto p-2 lg:block">{groups.map((g) => <div key={g} className="mb-2"><p className="px-3 py-1.5 text-xs font-bold text-gold-ink">{g}</p>{cat.filter((c) => c.group === g).map((c) => <button key={c.key} type="button" aria-current={c.key === key ? 'page' : undefined} onClick={() => pick(c.key)} className={cx('block min-h-9 w-full rounded-lg px-3 py-1.5 text-left text-[13px] font-medium', c.key === key ? 'bg-brand text-white' : 'hover:bg-brand-soft')}>{c.title}</button>)}</div>)}</nav>
        <div className="min-w-0 space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-extrabold">{d?.title}</h2><div className="no-print"><RangePicker value={r} onChange={(x) => { setR(x); setPage(1); }} /></div></div>
          {q.error ? <Card><ErrorState error={q.error} retry={() => void q.refetch()} /></Card> : !d || d.key !== key ? <Card><SkeletonList /></Card> : <div className={cx('space-y-5', q.isFetching && 'opacity-60')}>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-3 xl:flex">{d.summary.map((s: any) => <div key={s.label} className="flex-1 bg-white p-4"><p className="text-xs font-semibold text-muted">{s.label}</p><p className="num text-xl font-extrabold text-brand-dark">{show(s.value, s.format)}</p></div>)}</div>
            {d.chart && rows.length > 0 && <Card><Chart label={d.title} type={d.chart.type} x={d.chart.x} y={d.chart.y} data={d.chart.type === 'line' ? rows : rows.slice(0, 20)} />{d.chart.type === 'bar' && rows.length > 20 && <p className="mt-2 text-xs text-muted">First 20 of {rows.length} shown</p>}</Card>}
            <div className="no-print flex"><SearchBox value={l.s.q} onChange={(v) => { l.set({ q: v }); setPage(1); }} placeholder="Search in this report" className="max-w-sm" /></div>
            <DataTable rows={rows.slice((page - 1) * size, page * size)} rowKey={(_, i) => String(i)} meta={{ page, limit: size, total: rows.length, pages: Math.ceil(rows.length / size) }} onPage={setPage} sort={l.s.sort} order={l.s.order} onSort={l.toggleSort} empty={<Empty title="No records in this period" />} cols={d.columns.map((c: any, i: number) => ({ key: c.key, header: c.label, sort: c.key, right: ['money', 'number', 'percent'].includes(c.format), mobile: i === 0 ? 'title' : undefined, cell: (x: any) => (i === 0 ? <b>{show(x[c.key], c.format)}</b> : show(x[c.key], c.format)) }))} />
          </div>}
        </div>
      </div>
    </Page>
  );
}
