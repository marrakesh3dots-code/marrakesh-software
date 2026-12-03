import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { inr, mins } from '@/utils/format';
import { Button, IconButton } from '../ui/basics';
import { canDo, ServicePicker, useServices, useStaff } from './pickers';

export type Line = { service: string; variant?: string | null; staff?: string | null; _id?: string; qty?: number };
export const lineInfo = (services: any[], l: Line) => { const s = services.find((x) => x._id === l.service); const v = s?.variants.find((x: any) => x._id === l.variant); return { s, v, name: s ? s.name + (v ? ` (${v.name})` : '') : '…', duration: v?.duration || s?.duration || 0, price: v?.price ?? s?.effectivePrice ?? null }; };

/** Services with a staff choice each, shared by bookings and visits. */
export function LineEditor({ lines, onChange, assign = true, errors = {} }: { lines: Line[]; onChange: (l: Line[]) => void; assign?: boolean; errors?: Record<string, string[]> }) {
  const [pick, set] = useState(false); const services = useServices().data?.data ?? []; const staff = useStaff().data?.data ?? [];
  const upd = (i: number, p: Partial<Line>) => onChange(lines.map((l, n) => (n === i ? { ...l, ...p } : l)));
  return (
    <div><p className="mb-1.5 text-[13px] font-semibold">Services</p>
      <ul className="space-y-2">{lines.map((l, i) => { const x = lineInfo(services, l); return <li key={i} className="rounded-[10px] border border-line p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate font-bold">{x.name}</p><p className="text-xs text-muted">{mins(x.duration)}{x.price !== null && ` · ${inr(x.price)}`}</p></div><IconButton icon={Trash2} label={`Remove ${x.name}`} onClick={() => onChange(lines.filter((_, n) => n !== i))} /></div>{assign && <select aria-label={`Staff for ${x.name}`} className="input mt-2" value={l.staff ?? ''} onChange={(e) => upd(i, { staff: e.target.value || null })}><option value="">Any staff (assign later)</option>{staff.filter((s) => canDo(s, l.service) || s._id === l.staff).map((s) => <option key={s._id} value={s._id}>{s.name}{s.designation ? `, ${s.designation}` : ''}</option>)}</select>}{Object.entries(errors).filter(([k]) => k.startsWith(`services.${i}.`)).map(([k, v]) => <p key={k} role="alert" className="mt-1 text-xs font-medium text-danger">{v[0]}</p>)}</li>; })}</ul>
      <Button className="mt-2" variant="quiet" icon={Plus} onClick={() => set(true)}>Add service</Button>{errors.services && <p role="alert" className="mt-1 text-xs font-medium text-danger">{errors.services[0]}</p>}
      <ServicePicker open={pick} onClose={() => set(false)} selected={lines.map((l) => l.service)} onAdd={(s, v) => onChange([...lines, { service: s._id, variant: v?._id ?? null, staff: null, qty: 1 }])} />
    </div>
  );
}
