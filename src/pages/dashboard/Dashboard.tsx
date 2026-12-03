import { AlarmClock, BadgeIndianRupee, CalendarCheck2, CalendarClock, CalendarPlus, CalendarX2, CheckCheck, Receipt, UserPlus, UserRoundSearch, UserRoundX, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Chart, Ranked } from '@/components/charts/Charts';
import { QuickCustomer, RangePicker } from '@/components/forms/pickers';
import { Button, Card, Empty, ErrorState, LinkButton, Page, Skeleton, Status } from '@/components/ui/basics';
import { useAuth } from '@/hooks/auth';
import { useGet } from '@/hooks/data';
import { addDays, ago, cx, dayMonth, inr, longDate, time, today } from '@/utils/format';

const Kpi = ({ to, icon: I, label, value, sub, alert }: { to: string; icon: LucideIcon; label: string; value: ReactNode; sub?: string; alert?: boolean }) => (
  <Link to={to} className="card group flex flex-col justify-between gap-3 p-4 transition-colors hover:border-sage"><span className="flex items-center justify-between gap-2"><span className="text-[13px] font-semibold text-muted">{label}</span><I className={cx('size-[18px] shrink-0', alert ? 'text-danger' : 'text-gold')} aria-hidden /></span><span><span className="num block text-2xl leading-none font-extrabold text-brand-dark">{value}</span>{sub && <span className="mt-1.5 block text-xs text-muted">{sub}</span>}</span></Link>
);
const More = ({ to }: { to: string }) => <Link to={to} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-brand hover:underline">View all</Link>;
const WORDS: Record<string, string> = { created: 'created', updated: 'updated', status_changed: 'status changed', recorded: 'recorded', completed: 'completed', cancelled: 'cancelled', checked_in: 'checked in' };
export const actionText = (a: string) => { const [m, ...r] = a.split('.'); const w = r.join(' '); return w ? `${m[0].toUpperCase()}${m.slice(1)} ${(WORDS[w] ?? w).replace(/_/g, ' ')}` : m; };

function ApptRow({ a, day }: { a: any; day?: boolean }) {
  return <li><Link to={`/appointments?id=${a._id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-ivory"><span className="num w-[70px] shrink-0"><span className="block font-bold text-brand">{time(a.start)}</span>{day && <span className="text-xs text-muted">{dayMonth(a.start)}</span>}</span><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.customer?.name}</span><span className="block truncate text-xs text-muted">{a.services.map((s: any) => `${s.name}${s.staff ? ` with ${s.staff.name}` : ''}`).join(', ')}</span></span><Status value={a.status} /></Link></li>;
}

export default function Dashboard() {
  const { user, can } = useAuth(); const nav = useNavigate(); const t = today();
  const [r, setR] = useState({ from: addDays(t, -29), to: t }); const [add, setAdd] = useState(false);
  const q = useGet('/dashboard', r, { refetchInterval: 120_000 });
  if (q.error && !q.data) return <ErrorState error={q.error} retry={() => void q.refetch()} />;
  const d = q.data?.data; const k = d?.kpis;
  const n = (v: any) => v !== null && v !== undefined;
  const hour = Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }));
  const closed = d?.leadsByStatus?.reduce((a: number, x: any) => a + x.count, 0) ?? 0; const won = d?.leadsByStatus?.find((x: any) => x.status === 'Converted')?.count ?? 0;
  return (
    <Page wide title={`Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${user!.name.split(' ')[0]}`} sub={longDate(new Date())} actions={<>{can('billing.create') && <LinkButton to="/pos" variant="primary" icon={Receipt}>Create bill</LinkButton>}{can('appointments.create') && <LinkButton to="/appointments?new=1" icon={CalendarPlus}>Book appointment</LinkButton>}{can('customers.create') && <Button variant="secondary" icon={UserPlus} onClick={() => setAdd(true)}>Add customer</Button>}{can('leads.create') && <LinkButton to="/leads?new=1" icon={UserRoundSearch}>Create lead</LinkButton>}</>}>
      {!d ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-28 rounded-card" />)}</div> : <div className={cx('space-y-5 transition-opacity', q.isFetching && q.isPlaceholderData && 'opacity-60')}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {n(k.salesToday) && <Kpi to={`/invoices?from=${t}&to=${t}`} icon={BadgeIndianRupee} label="Sales today" value={inr(k.salesToday)} sub={`${k.billsToday} bill${k.billsToday === 1 ? '' : 's'}, net of refunds`} />}
          {n(k.appointmentsToday) && <Kpi to="/appointments" icon={CalendarCheck2} label="Appointments today" value={k.appointmentsToday} />}
          {n(k.completedVisits) && <Kpi to={`/visits?from=${t}&to=${t}&status=Completed`} icon={CheckCheck} label="Completed visits today" value={k.completedVisits} />}
          {n(k.newLeads) && <Kpi to={`/leads?from=${t}`} icon={UserRoundSearch} label="New leads today" value={k.newLeads} />}
          {n(k.followUpsDue) && <Kpi to={can('retention.view') ? '/retention?tab=follow-ups' : '/leads?due=true'} icon={AlarmClock} label="Follow-ups due" value={k.followUpsDue} alert={k.followUpsDue > 0} />}
          {n(k.upcoming) && <Kpi to="/appointments?view=list" icon={CalendarClock} label="Upcoming appointments" value={k.upcoming} />}
          {n(k.missed) && <Kpi to={`/appointments?view=list&status=No%20Show&from=${r.from}&to=${r.to}`} icon={CalendarX2} label="Missed appointments" value={k.missed} sub="In the selected period" />}
          {n(k.inactive) && <Kpi to={`/customers?inactiveDays=${k.inactiveDays}`} icon={UserRoundX} label="Inactive customers" value={k.inactive} sub={`No visit in ${k.inactiveDays} days`} />}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-extrabold">Performance</h2><RangePicker value={r} onChange={setR} /></div>
        <div className="grid gap-5 xl:grid-cols-3">
          {d.salesChart && <Card className="xl:col-span-2" title="Sales" action={<span className="num font-bold text-brand">{inr(d.salesChart.reduce((a: number, x: any) => a + x.net, 0))} net</span>}><Chart label="Net sales by day" type={d.salesChart.length > 14 ? 'line' : 'bar'} data={d.salesChart} x="period" y={[{ key: 'net', label: 'Net sales', format: 'money' }]} /></Card>}
          {d.today && <Card pad={false} title="Today's appointments" action={<More to="/appointments" />}>{d.today.length ? <ul className="max-h-[300px] divide-y divide-line overflow-y-auto">{d.today.map((a: any) => <ApptRow key={a._id} a={a} />)}</ul> : <Empty compact icon={CalendarCheck2} title="No appointments today" action={can('appointments.create') && <LinkButton size="sm" to="/appointments?new=1">Book one</LinkButton>} />}</Card>}
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {d.appointmentsByStatus && <Card title="Appointments by status">{d.appointmentsByStatus.length ? <Ranked rows={d.appointmentsByStatus.map((x: any) => ({ label: x.status, value: x.count })).sort((a: any, b: any) => b.value - a.value)} /> : <Empty compact title="No appointments in this period" />}</Card>}
          {d.leadsByStatus && <Card title="Lead conversion" action={closed > 0 && <span className="num font-bold text-brand">{Math.round((won / closed) * 100)}% converted</span>}>{closed ? <Ranked rows={d.leadsByStatus.map((x: any) => ({ label: x.status, value: x.count })).sort((a: any, b: any) => b.value - a.value)} /> : <Empty compact title="No leads in this period" />}</Card>}
          {d.topServices && <Card title="Top services" action={can('reports.view') && <More to="/reports?key=sales-service" />}>{d.topServices.length ? <Ranked rows={d.topServices.map((x: any) => ({ label: x.name, value: x.revenue, sub: `${x.qty} sold` }))} format={(v) => inr(v)} /> : <Empty compact title="No services billed yet" />}</Card>}
          {d.staff && <Card title="Staff performance" action={can('staff.view') && <More to="/staff" />}>{d.staff.length ? <Ranked rows={d.staff.map((x: any) => ({ label: x.name, value: x.revenue, sub: `${x.services} services`, id: x.staff }))} format={(v) => inr(v)} onRow={(id) => nav(`/staff?id=${id}`)} /> : <Empty compact title="No staff activity yet" />}</Card>}
          {d.followUps && <Card pad={false} title="Follow-ups due" action={<More to={can('retention.view') ? '/retention?tab=follow-ups' : '/leads?due=true'} />}>{d.followUps.length ? <ul className="divide-y divide-line">{d.followUps.map((f: any) => <li key={f.id}><Link to={f.kind === 'lead' ? `/leads?id=${f.id}` : f.customer ? `/customers/${f.customer}` : '/retention?tab=follow-ups'} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ivory"><span className="min-w-0"><span className="block truncate font-semibold">{f.title}</span><span className="text-xs text-muted">{f.kind === 'lead' ? `Lead, ${f.detail}` : f.detail}</span></span><span className={cx('num text-[13px] font-semibold', f.due < t ? 'text-danger' : 'text-gold-ink')}>{f.due < t ? dayMonth(f.due) : 'Today'}</span></Link></li>)}</ul> : <Empty compact icon={AlarmClock} title="Nothing due" />}</Card>}
          {d.upcoming && <Card pad={false} title="Upcoming appointments" action={<More to="/appointments?view=list" />}>{d.upcoming.length ? <ul className="divide-y divide-line">{d.upcoming.map((a: any) => <ApptRow key={a._id} a={a} day />)}</ul> : <Empty compact icon={CalendarClock} title="Nothing booked ahead" />}</Card>}
          {d.payments && <Card pad={false} title="Recent payments" action={<More to="/payments" />}>{d.payments.length ? <ul className="divide-y divide-line">{d.payments.map((p: any) => <li key={p._id}><Link to={`/invoices/${p.invoice?._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-ivory"><span className="min-w-0"><span className="block truncate font-semibold">{p.customer?.name}</span><span className="text-xs text-muted">{p.method}, {ago(p.date)}</span></span><span className="num font-bold">{inr(p.amount)}</span></Link></li>)}</ul> : <Empty compact title="No payments yet" />}</Card>}
          {d.recent && <Card pad={false} className="md:col-span-2" title="Recent activity" action={can('audit_logs.view') && <More to="/audit-logs" />}>{d.recent.length ? <ul className="divide-y divide-line">{d.recent.map((x: any) => <li key={x._id} className="flex items-center justify-between gap-3 px-5 py-3"><span className="min-w-0"><span className="block truncate font-medium">{actionText(x.action)} <span className="text-muted">{x.recordLabel}</span></span><span className="text-xs text-muted">{x.username?.split(' (')[0]}</span></span><span className="shrink-0 text-xs text-muted">{ago(x.createdAt)}</span></li>)}</ul> : <Empty compact title="No activity yet" />}</Card>}
        </div>
      </div>}
      {add && <QuickCustomer open onClose={() => setAdd(false)} onPick={(c) => nav(`/customers/${c._id}`)} />}
    </Page>
  );
}
