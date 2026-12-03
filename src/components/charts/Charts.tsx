import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART } from '@/utils/constants';
import { cx, dayMonth, inr } from '@/utils/format';
import { Empty } from '../ui/basics';

type Y = { key: string; label: string; format: string };
const show = (v: any, f: string) => (f === 'money' ? inr(Number(v)) : f === 'percent' ? `${v}%` : Number(v).toLocaleString('en-IN'));
const tick = (v: any) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? dayMonth(v) : /^\d{4}-\d{2}$/.test(v) ? new Date(`${v}-15`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) : String(v).length > 14 ? `${String(v).slice(0, 13)}…` : v);
const Tip = ({ active, payload, label, y }: any) => (active && payload?.length ? <div className="rounded-lg border border-line bg-white px-3 py-2 shadow-pop"><p className="text-xs font-semibold text-muted">{tick(label)}</p>{payload.map((p: any) => { const s = y.find((k: Y) => k.key === p.dataKey); return <p key={p.dataKey} className="num flex items-center gap-2 font-bold"><span className="size-2 rounded-full" style={{ background: p.color }} />{show(p.value, s.format)}{y.length > 1 && <span className="font-medium text-muted">{s.label}</span>}</p>; })}</div> : null);
export const Legend = ({ y }: { y: Y[] }) => (y.length > 1 ? <ul className="mb-2 flex flex-wrap gap-4 text-[13px]">{y.map((s, i) => <li key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: CHART[i] }} />{s.label}</li>)}</ul> : null);

export function Chart({ type, data, x, y, height = 260, label }: { type: 'bar' | 'line'; data: any[]; x: string; y: Y[]; height?: number; label: string }) {
  if (!data.length) return <Empty compact title="No data in this period" />;
  const money = y[0].format === 'money';
  const axes = [
    <CartesianGrid key="g" vertical={false} stroke="#eeefe9" />,
    <XAxis key="x" dataKey={x} tickFormatter={tick} tickLine={false} axisLine={{ stroke: '#d9dbd3' }} tick={{ fontSize: 11, fill: '#656d67' }} minTickGap={18} />,
    <YAxis key="y" width={money ? 58 : 34} tickLine={false} axisLine={false} allowDecimals={money} tick={{ fontSize: 11, fill: '#656d67' }} tickFormatter={(v) => (money ? (Math.abs(v) >= 100_000 ? `₹${+(v / 100_000).toFixed(1)}k` : `₹${Math.round(v / 100)}`) : v)} />,
    <Tooltip key="t" content={<Tip y={y} />} cursor={type === 'bar' ? { fill: '#f3f5f1' } : { stroke: '#a8b9a6' }} />,
  ];
  return (
    <figure aria-label={label}><Legend y={y} />
      <ResponsiveContainer width="100%" height={height}>
        {type === 'line' && data.length > 1
          ? <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>{axes}{y.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} stroke={CHART[i]} strokeWidth={2} fill={CHART[i]} fillOpacity={0.08} dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />)}</AreaChart>
          : <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>{axes}{y.map((s, i) => <Bar key={s.key} dataKey={s.key} fill={CHART[i]} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />)}</BarChart>}
      </ResponsiveContainer>
    </figure>
  );
}
/** Ranked horizontal bars in one hue, each labelled with its value. */
export function Ranked({ rows, format = (n) => String(n), onRow }: { rows: { label: string; value: number; sub?: string; id?: string }[]; format?: (n: number) => string; onRow?: (id: string) => void }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <ul className="space-y-3">{rows.map((r) => <li key={r.id ?? r.label} className={cx(onRow && 'cursor-pointer')} onClick={onRow && r.id ? () => onRow(r.id!) : undefined}><div className="mb-1 flex items-baseline justify-between gap-3"><span className="min-w-0 truncate font-medium">{r.label}{r.sub && <span className="ml-2 text-xs text-muted">{r.sub}</span>}</span><span className="num font-bold">{format(r.value)}</span></div><div className="h-1.5 rounded-full bg-[#eef0ea]"><div className="h-full rounded-full" style={{ width: `${Math.max(1, (Math.max(0, r.value) / max) * 100)}%`, background: CHART[0] }} /></div></li>)}</ul>;
}
