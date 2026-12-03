import { Eye, EyeOff, ImagePlus, Search, X } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { toast } from 'sonner';
import { api, fileUrl } from '@/services/api';
import { cx } from '@/utils/format';
import { Button, IconButton } from './basics';

type F = { label?: ReactNode; error?: string; hint?: ReactNode; required?: boolean; wrap?: string };
export function Field({ label, error, hint, required, id, wrap, children }: F & { id?: string; children: ReactNode }) {
  return <div className={cx('min-w-0', wrap)}>{label && <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">{label}{required && <span className="text-danger" aria-hidden> *</span>}</label>}{children}{error ? <p id={`${id}-e`} role="alert" className="mt-1 text-xs font-medium text-danger">{error}</p> : hint && <p className="mt-1 text-xs text-muted">{hint}</p>}</div>;
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & F & { prefix?: string }>(function Input({ label, error, hint, required, wrap, className, prefix, ...p }, ref) {
  const id = useId();
  return <Field {...{ label, error, hint, required, wrap, id }}><div className="relative">{prefix && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted">{prefix}</span>}<input id={id} ref={ref} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} aria-required={required} className={cx('input', prefix && 'pl-7', className)} {...p} /></div></Field>;
});
export const Password = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & F>(function Password({ label, error, hint, required, wrap, ...p }, ref) {
  const id = useId(); const [show, set] = useState(false);
  return <Field {...{ label, error, hint, required, wrap, id }}><div className="relative"><input id={id} ref={ref} type={show ? 'text' : 'password'} aria-invalid={!!error} className="input pr-12" {...p} /><IconButton icon={show ? EyeOff : Eye} label={show ? 'Hide password' : 'Show password'} onClick={() => set(!show)} className="absolute top-0 right-0 sm:top-0.5 sm:right-0.5" /></div></Field>;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & F>(function Textarea({ label, error, hint, required, wrap, ...p }, ref) {
  const id = useId();
  return <Field {...{ label, error, hint, required, wrap, id }}><textarea id={id} ref={ref} rows={3} aria-invalid={!!error} className="input resize-y" {...p} /></Field>;
});
type Opt = string | { value: string; label: string };
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & F & { options: readonly Opt[]; placeholder?: string }>(function Select({ label, error, hint, required, wrap, options, placeholder, className, ...p }, ref) {
  const id = useId();
  return <Field {...{ label, error, hint, required, wrap, id }}><select id={id} ref={ref} aria-invalid={!!error} className={cx('input pr-8', className)} {...p}>{placeholder !== undefined && <option value="">{placeholder}</option>}{options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}</select></Field>;
});
export const Check = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode }>(function Check({ label, hint, className, ...p }, ref) {
  return <label className={cx('flex min-h-11 cursor-pointer items-start gap-2.5 py-2 sm:min-h-9', className)}><input ref={ref} type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-brand" {...p} /><span><span className="font-medium">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span></label>;
});
export const Seg = <T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly (T | { value: T; label: ReactNode })[]; label: string }) => (
  <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-[10px] border border-line bg-white p-0.5">{options.map((o) => { const v = typeof o === 'string' ? o : o.value; return <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={cx('min-h-10 rounded-lg px-3 text-[13px] font-semibold whitespace-nowrap transition-colors sm:min-h-8', v === value ? 'bg-brand text-white' : 'text-muted hover:text-ink')}>{typeof o === 'string' ? o : o.label}</button>; })}</div>
);
export const SearchBox = ({ value, onChange, placeholder = 'Search', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) => (
  <div className={cx('relative min-w-0 flex-1 basis-56', className)}><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden /><input type="search" aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9" /></div>
);
export const FilterSelect = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly Opt[] }) => (
  <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cx('input w-auto min-w-0 grow pr-8 sm:grow-0', value && 'border-brand bg-brand-soft font-semibold')}><option value="">{label}</option>{options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}</select>
);
export const Filters = ({ children }: { children: ReactNode }) => <div className="no-print mb-4 flex flex-wrap items-center gap-2">{children}</div>;
export const TagInput = ({ value, onChange, options = [], label }: { value: string[]; onChange: (v: string[]) => void; options?: string[]; label: string }) => {
  const [t, set] = useState('');
  const add = (x: string) => { const v = x.trim(); if (v && !value.includes(v)) onChange([...value, v]); set(''); };
  return (
    <Field label={label}><div className="flex flex-wrap gap-1.5">{value.map((v) => <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-0.5 pr-1 pl-3 text-[13px] font-semibold text-brand">{v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="grid size-7 place-items-center rounded-full hover:bg-white"><X className="size-3.5" /></button></span>)}</div>
      <div className="mt-2 flex flex-wrap gap-1.5">{options.filter((o) => !value.includes(o)).map((o) => <button key={o} type="button" onClick={() => add(o)} className="min-h-9 rounded-full border border-dashed border-sage px-3 text-[13px] text-muted hover:border-brand hover:text-brand">+ {o}</button>)}</div>
      <input aria-label={`Add to ${label}`} value={t} onChange={(e) => set(e.target.value)} onBlur={() => add(t)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(t); } }} placeholder="Type and press Enter" className="input mt-2" /></Field>
  );
};
export function ImageField({ label, value, onChange }: { label: string; value?: string; onChange: (id: string) => void }) {
  const [busy, set] = useState(false); const id = useId();
  const pick = async (f?: File) => {
    if (!f) return;
    set(true);
    try { const d = new FormData(); d.append('file', f); onChange((await api.post('/files', d)).data.id); } catch (e: any) { toast.error(e.message); } finally { set(false); }
  };
  return <Field label={label} id={id}><div className="flex items-center gap-3">{value ? <img src={fileUrl(value)} alt="" className="size-16 rounded-xl border border-line bg-ivory object-contain" /> : <span className="grid size-16 place-items-center rounded-xl border border-dashed border-sage text-muted"><ImagePlus className="size-5" /></span>}<label className={cx('inline-flex min-h-10 cursor-pointer items-center rounded-[10px] border border-[#d9dbd3] bg-white px-3 text-[13px] font-semibold hover:bg-ivory', busy && 'opacity-50')}>{busy ? 'Uploading' : value ? 'Replace' : 'Upload'}<input id={id} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>{value && <Button variant="ghost" size="sm" onClick={() => onChange('')}>Remove</Button>}</div></Field>;
}
