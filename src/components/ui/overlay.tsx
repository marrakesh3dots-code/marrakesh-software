import { Dialog as D, DropdownMenu as M, Tabs as T } from 'radix-ui';
import { X, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react';
import { cx } from '@/utils/format';
import { Button, IconButton } from './basics';
import { Textarea } from './form';

type P = { open: boolean; onClose: () => void; title: ReactNode; desc?: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl'; onSubmit?: (e: FormEvent) => void };
const W = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };
function Shell({ open, onClose, title, desc, children, footer, onSubmit, className }: P & { className: string }) {
  const Body: any = onSubmit ? 'form' : 'div';
  return (
    <D.Root open={open} onOpenChange={(o) => !o && onClose()}><D.Portal>
      <D.Overlay className="fixed inset-0 z-50 animate-[fade_.15s] bg-brand-dark/45" />
      {/* A toast or a tap outside must not throw away a half-filled form. */}
      <D.Content {...(desc ? {} : { 'aria-describedby': undefined })} onInteractOutside={(e) => e.preventDefault()} className={cx('fixed z-50 flex flex-col bg-white shadow-pop focus:outline-none', className)}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line py-3 pr-3 pl-5"><div className="min-w-0 pt-1.5"><D.Title className="text-[17px] leading-snug font-extrabold">{title}</D.Title>{desc && <D.Description className="mt-0.5 text-[13px] text-muted">{desc}</D.Description>}</div><D.Close asChild><IconButton icon={X} label="Close" /></D.Close></div>
        <Body {...(onSubmit ? { noValidate: true, onSubmit: (e: FormEvent) => { e.stopPropagation(); onSubmit(e); } } : {})} className="flex min-h-0 flex-1 flex-col"><div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>{footer && <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line bg-ivory/60 px-5 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">{footer}</div>}</Body>
      </D.Content>
    </D.Portal></D.Root>
  );
}
/** Centred dialog; a bottom sheet on phones. */
export const Dialog = ({ size = 'md', ...p }: P) => <Shell {...p} className={cx('inset-x-0 bottom-0 max-h-[94dvh] w-full animate-[slide-up_.22s_ease-out] rounded-t-2xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[90dvh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:animate-[pop_.16s] sm:rounded-2xl', W[size])} />;
/** Right-hand panel; full width on phones. */
export const Drawer = ({ size = 'md', ...p }: P) => <Shell {...p} className={cx('inset-y-0 right-0 w-full animate-[slide-right_.22s_ease-out]', W[size])} />;

export function Menu({ trigger, items, align = 'end' }: { trigger: ReactNode; align?: 'start' | 'end'; items: ({ label: string; icon?: LucideIcon; onSelect: () => void; danger?: boolean } | false | null | undefined)[] }) {
  const list = items.filter(Boolean) as any[];
  if (!list.length) return null;
  return <M.Root><M.Trigger asChild>{trigger}</M.Trigger><M.Portal><M.Content align={align} sideOffset={6} collisionPadding={12} className="z-[60] min-w-48 animate-[pop_.12s] rounded-xl border border-line bg-white p-1.5 shadow-pop">{list.map((i) => <M.Item key={i.label} onSelect={i.onSelect} className={cx('flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 font-medium outline-none data-highlighted:bg-brand-soft sm:min-h-9', i.danger && 'text-danger')}>{i.icon && <i.icon className="size-4" />}{i.label}</M.Item>)}</M.Content></M.Portal></M.Root>;
}
export function Tabs({ tabs, value, onChange, children }: { tabs: { key: string; label: ReactNode }[]; value: string; onChange: (k: string) => void; children: ReactNode }) {
  return <T.Root value={value} onValueChange={onChange}><T.List className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">{tabs.map((t) => <T.Trigger key={t.key} value={t.key} className="min-h-11 shrink-0 border-b-2 border-transparent px-3.5 font-semibold text-muted transition-colors hover:text-ink data-[state=active]:border-brand data-[state=active]:text-brand">{t.label}</T.Trigger>)}</T.List><T.Content value={value} className="focus:outline-none">{children}</T.Content></T.Root>;
}

type Ask = { title: string; text?: ReactNode; confirm?: string; danger?: boolean; reason?: boolean | string };
const Ctx = createContext<(a: Ask) => Promise<string | null>>(async () => null);
/** Resolves to the typed reason ('' when none was asked for), or null when cancelled. */
export const useConfirm = () => useContext(Ctx);
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [a, set] = useState<(Ask & { done: (v: string | null) => void }) | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const ask = (x: Ask) => new Promise<string | null>((done) => { setReason(''); setErr(''); set({ ...x, done }); });
  const end = (v: string | null) => { a?.done(v); set(null); };
  const go = (e: FormEvent) => { e.preventDefault(); if (a?.reason && !reason.trim()) return setErr('Enter a reason'); end(reason.trim()); };
  return <Ctx.Provider value={ask}>{children}{a && <Dialog open size="sm" onClose={() => end(null)} title={a.title} onSubmit={go} footer={<><Button variant="secondary" onClick={() => end(null)}>Go back</Button><Button type="submit" variant={a.danger ? 'danger' : 'primary'}>{a.confirm ?? 'Continue'}</Button></>}>{a.text && <p className="text-muted">{a.text}</p>}{a.reason && <Textarea wrap="mt-4" autoFocus label={typeof a.reason === 'string' ? a.reason : 'Reason'} required value={reason} onChange={(e) => setReason(e.target.value)} error={err} />}</Dialog>}</Ctx.Provider>;
}
