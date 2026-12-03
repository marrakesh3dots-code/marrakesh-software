import { Check as Tick, Plus, Search, UserPlus, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { fieldErrors, useDebounced, useGet, useSave } from '@/hooks/data';
import { useCan } from '@/hooks/auth';
import { api } from '@/services/api';
import { cx, inr, mins, periods, phone } from '@/utils/format';
import { customerQuick } from '@/validations';
import { Avatar, Button, Notice } from '../ui/basics';
import { Field, FilterSelect, Input, SearchBox } from '../ui/form';
import { Dialog } from '../ui/overlay';

export type Cust = { _id: string; name: string; phone?: string; code?: string; loyaltyBalance?: number; visitCount?: number; tags?: string[]; lastVisitAt?: string };

/** Add a customer with two fields. An existing number offers that customer instead of making a second one. */
export function QuickCustomer({ open, onClose, onPick, initial = '' }: { open: boolean; onClose: () => void; onPick: (c: Cust) => void; initial?: string }) {
  const digits = initial.replace(/[^\d+]/g, '');
  const isPhone = digits.length >= 6;
  const f = useForm({ resolver: zodResolver(customerQuick), defaultValues: { name: isPhone ? '' : initial, phone: isPhone ? digits : '' } });
  const [found, setFound] = useState<any>(null);
  const save = useSave((v: any) => api.post('/customers', v), { done: (r) => { onPick(r.data); onClose(); }, onError: (e) => { if (e.code === 'CUSTOMER_EXISTS') { setFound(e.details.existing); return true; } return fieldErrors(e, f.setError, ['name', 'phone']); } });
  return (
    <Dialog open={open} onClose={onClose} size="sm" title="Add customer" onSubmit={f.handleSubmit((v) => { setFound(null); save.mutate(v); })} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>Add customer</Button></>}>
      <div className="space-y-4">
        <Input label="Name" required autoFocus autoComplete="off" {...f.register('name')} error={f.formState.errors.name?.message} />
        <Input label="Mobile number" required type="tel" inputMode="tel" autoComplete="off" {...f.register('phone')} error={f.formState.errors.phone?.message} hint="10 digits. Other countries: start with + and the country code." />
        {found && <Notice><p>This number belongs to <b>{found.name}</b> ({found.code}){found.status === 'Archived' ? ', who is archived' : ''}.</p>{found.status === 'Active' && <Button className="mt-2" size="sm" variant="secondary" onClick={() => { onPick(found); onClose(); }}>Use {found.name}</Button>}</Notice>}
      </div>
    </Dialog>
  );
}

export function CustomerPicker({ value, onChange, label = 'Customer', error, autoFocus }: { value: Cust | null; onChange: (c: Cust | null) => void; label?: string; error?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [add, setAdd] = useState(false); const [hi, setHi] = useState(0);
  const can = useCan(); const id = useId(); const box = useRef<HTMLDivElement>(null);
  const d = useDebounced(q, 200);
  const r = useGet<Cust[]>(open && !value ? '/customers/search' : null, { q: d });
  useEffect(() => { const f = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);
  const list = r.data?.data ?? [];
  const pick = (c: Cust) => { onChange(c); setQ(''); setOpen(false); };
  if (value) return <Field label={label} error={error}><div className="flex items-center gap-3 rounded-[10px] border border-line bg-brand-soft/60 p-2.5"><Avatar name={value.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{value.name}</p><p className="truncate text-xs text-muted">{[value.phone && phone(value.phone), value.code, value.loyaltyBalance ? `${value.loyaltyBalance} points` : ''].filter(Boolean).join(' · ')}</p></div><button type="button" aria-label="Change customer" onClick={() => onChange(null)} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-white"><X className="size-4" /></button></div></Field>;
  return (
    <Field label={label} id={id} error={error}>
      <div ref={box} className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-l`} aria-autocomplete="list" autoFocus={autoFocus} autoComplete="off" placeholder="Name, mobile or customer ID" value={q} className="input pl-9" aria-invalid={!!error} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); } else if (e.key === 'Enter') { e.preventDefault(); if (list[hi] && !r.isFetching) pick(list[hi]); } else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); } }} />
        {open && (
          <div className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-line bg-white shadow-pop">
            <ul id={`${id}-l`} role="listbox" className="max-h-64 overflow-y-auto p-1.5">
              {list.map((c, i) => <li key={c._id} role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)} className={cx('flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5', i === hi && 'bg-brand-soft')}><Avatar name={c.name} size="sm" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{c.name}</span><span className="num block text-xs text-muted">{phone(c.phone)} · {c.code}</span></span></li>)}
              {!list.length && <li className="px-3 py-4 text-center text-muted">{r.isFetching ? 'Searching' : q ? 'No customer found' : 'No customers yet'}</li>}
            </ul>
            {can('customers.create') && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setAdd(true); setOpen(false); }} className="flex min-h-12 w-full items-center gap-2 border-t border-line px-4 font-semibold text-brand hover:bg-brand-soft"><UserPlus className="size-4" />Add {q ? `“${q}”` : 'new customer'}</button>}
          </div>
        )}
      </div>
      {add && <QuickCustomer open initial={q} onClose={() => setAdd(false)} onPick={pick} />}
    </Field>
  );
}

export const useServices = () => useGet<any[]>('/services', { all: true, active: true }, { staleTime: 60_000 });
export const useStaff = () => useGet<any[]>('/staff/options', undefined, { staleTime: 60_000 });
export const canDo = (s: any, service: string) => s.allServices || s.services?.some((x: any) => String(x._id ?? x) === service);

/** Searchable catalogue grouped by category. Services with variations ask which one. */
export function ServicePicker({ open, onClose, onAdd, selected = [] }: { open: boolean; onClose: () => void; onAdd: (s: any, v?: any) => void; selected?: string[] }) {
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const list = (useServices().data?.data ?? []).filter((s) => s.category?.active !== false);
  const cats = [...new Map(list.map((s) => [s.category._id, s.category])).values()].sort((a: any, b: any) => a.order - b.order) as any[];
  const shown = list.filter((s) => (!cat || s.category._id === cat) && s.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open={open} onClose={onClose} title="Add services" footer={<Button onClick={onClose}>Done{selected.length ? ` (${selected.length})` : ''}</Button>}>
      <div className="mb-3 flex flex-wrap gap-2"><SearchBox value={q} onChange={setQ} placeholder="Search services" /><FilterSelect label="All categories" value={cat} onChange={setCat} options={cats.map((c) => ({ value: c._id, label: c.name }))} /></div>
      <ul className="divide-y divide-line">{shown.map((s) => <ServiceRow key={s._id} s={s} on={selected.includes(s._id)} onAdd={onAdd} />)}</ul>
      {!shown.length && <p className="py-8 text-center text-muted">No services match</p>}
    </Dialog>
  );
}
function ServiceRow({ s, on, onAdd }: { s: any; on: boolean; onAdd: (s: any, v?: any) => void }) {
  const [x, set] = useState(false);
  return <li className="py-1"><button type="button" onClick={() => (s.variants.length ? set(!x) : onAdd(s))} aria-expanded={s.variants.length ? x : undefined} className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-brand-soft"><span className="min-w-0 flex-1"><span className="block font-semibold">{s.name}</span><span className="text-xs text-muted">{s.category.name} · {mins(s.duration)}{s.variants.length ? ` · ${s.variants.length} options` : ''}</span></span><span className="num font-semibold">{s.effectivePrice === null ? <span className="text-xs text-muted">No price</span> : inr(s.effectivePrice)}</span>{on ? <Tick className="size-4 text-brand" /> : <Plus className="size-4 text-muted" />}</button>{x && <ul className="mb-2 ml-4 space-y-1 border-l-2 border-gold pl-3">{s.variants.map((v: any) => <li key={v._id}><button type="button" onClick={() => { onAdd(s, v); set(false); }} className="flex min-h-11 w-full items-center justify-between rounded-lg px-2 hover:bg-brand-soft"><span>{v.name}</span><span className="num font-semibold">{inr(v.price ?? s.effectivePrice)}</span></button></li>)}</ul>}</li>;
}

export type Range = { from: string; to: string };
export function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const ps = periods(); const match = ps.find((p) => p.from === value.from && p.to === value.to)?.key;
  const [custom, set] = useState(!match);
  return <div className="flex flex-wrap items-center gap-2"><select aria-label="Period" className="input w-auto grow pr-8 sm:grow-0" value={custom ? 'custom' : match} onChange={(e) => { const p = ps.find((x) => x.key === e.target.value); set(!p); if (p) onChange({ from: p.from, to: p.to }); }}>{ps.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}<option value="custom">Custom range</option></select>{custom && <><input type="date" aria-label="From" className="input w-auto grow sm:grow-0" value={value.from} max={value.to} onChange={(e) => e.target.value && onChange({ from: e.target.value, to: e.target.value > value.to ? e.target.value : value.to })} /><input type="date" aria-label="To" className="input w-auto grow sm:grow-0" value={value.to} min={value.from} onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })} /></>}</div>;
}
