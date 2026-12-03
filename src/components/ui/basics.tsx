import { AlertTriangle, Inbox, Loader2, RefreshCw, type LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cx, initials } from '@/utils/format';

const base = 'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark active:bg-brand-dark',
  secondary: 'border border-[#d9dbd3] bg-white text-ink hover:border-sage hover:bg-ivory active:bg-line',
  ghost: 'text-ink hover:bg-brand-soft active:bg-line',
  danger: 'bg-danger text-white hover:bg-[#8a2f23]',
  quiet: 'bg-brand-soft text-brand hover:bg-[#dce8e1]',
};
const sizes = { sm: 'min-h-10 px-3 text-[13px] sm:min-h-9', md: 'min-h-11 px-4 text-sm sm:min-h-10', lg: 'min-h-12 px-6 text-[15px]' };
type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes; icon?: LucideIcon; block?: boolean };

export function Button({ variant = 'primary', size = 'md', icon: I, loading, block, className, children, type = 'button', disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & Look & { loading?: boolean }) {
  return <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={cx(base, variants[variant], sizes[size], block && 'w-full', className)} {...p}>{loading ? <Loader2 className="size-4 animate-spin" /> : I && <I className="size-4 shrink-0" aria-hidden />}{children}</button>;
}
export function LinkButton({ variant = 'secondary', size = 'md', icon: I, block, className, children, ...p }: LinkProps & Look) {
  return <Link className={cx(base, variants[variant], sizes[size], block && 'w-full', className)} {...p}>{I && <I className="size-4 shrink-0" aria-hidden />}{children as ReactNode}</Link>;
}
export function IconButton({ icon: I, label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return <button type="button" aria-label={label} title={label} className={cx('grid size-11 shrink-0 place-items-center rounded-[10px] text-muted transition-colors hover:bg-brand-soft hover:text-ink disabled:opacity-40 sm:size-9', className)} {...p}><I className="size-[18px]" /></button>;
}

const tones = { green: 'bg-brand-soft text-brand', gold: 'bg-gold-soft text-gold-ink', red: 'bg-danger-soft text-danger', blue: 'bg-info-soft text-info', grey: 'bg-[#f0f1ec] text-muted' };
export type Tone = keyof typeof tones;
export const Badge = ({ tone = 'grey', children, className }: { tone?: Tone; children: ReactNode; className?: string }) => <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>{children}</span>;
const STATUS: Record<string, Tone> = {
  New: 'blue', Contacted: 'blue', Interested: 'gold', 'Follow-up Required': 'gold', 'Appointment Scheduled': 'blue', Converted: 'green', Lost: 'red',
  Requested: 'gold', 'Pending Confirmation': 'gold', Confirmed: 'blue', Rescheduled: 'blue', 'Checked In': 'green', 'In Progress': 'green', Completed: 'green', Cancelled: 'red', 'No Show': 'red',
  Draft: 'grey', Issued: 'gold', 'Partially Paid': 'gold', Paid: 'green', Refunded: 'blue', Open: 'blue', Pending: 'grey', Done: 'green', 'Not Billed': 'grey',
  Active: 'green', 'On Leave': 'gold', Inactive: 'grey', Archived: 'grey', Merged: 'grey', Prepared: 'grey', 'WhatsApp Opened': 'gold', 'Manually Confirmed Sent': 'green', Failed: 'red', Unknown: 'grey',
  Earned: 'green', Redeemed: 'gold', Reversed: 'blue', Expired: 'grey', 'Admin Adjustment': 'blue', 'Opted In': 'green', 'Opted Out': 'red',
};
export const Status = ({ value }: { value?: string }) => (value ? <Badge tone={STATUS[value] ?? 'grey'}><span className="size-1.5 rounded-full bg-current" aria-hidden />{value}</Badge> : null);

export const Card = ({ title, action, children, className, pad = true, fill }: { fill?: boolean; title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) => (
  <section className={cx('card min-w-0', className)}>
    {title && <header className="flex min-h-13 items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-5"><h2 className="text-[15px] font-bold">{title}</h2>{action}</header>}
    <div className={cx(pad && 'p-4 sm:p-5', fill && 'flex min-h-0 flex-1 flex-col')}>{children}</div>
  </section>
);
export const Skeleton = ({ className }: { className?: string }) => <div className={cx('animate-pulse rounded-lg bg-[#ecede7]', className)} />;
export const SkeletonList = ({ rows = 6 }: { rows?: number }) => <div className="space-y-3 p-4" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>;
export const Empty = ({ icon: I = Inbox, title, text, action, compact }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode; compact?: boolean }) => (
  <div className={cx('flex flex-col items-center px-6 text-center', compact ? 'py-8' : 'py-14')}>
    <span className="mb-3 grid size-12 place-items-center rounded-full bg-brand-soft text-brand"><I className="size-5" aria-hidden /></span>
    <p className="font-bold">{title}</p>{text && <p className="mt-1 max-w-sm text-muted">{text}</p>}{action && <div className="mt-4">{action}</div>}
  </div>
);
export const ErrorState = ({ error, retry }: { error: Error; retry?: () => void }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center" role="alert"><AlertTriangle className="mb-3 size-7 text-danger" /><p className="font-bold">This could not be loaded</p><p className="mt-1 text-muted">{error.message}</p>{retry && <Button className="mt-4" variant="secondary" icon={RefreshCw} onClick={retry}>Try again</Button>}</div>
);
export const Avatar = ({ name, size = 'md', src, color }: { name?: string; size?: 'sm' | 'md' | 'lg'; src?: string; color?: string }) => {
  const s = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-xl' }[size];
  return src ? <img src={src} alt="" className={cx(s, 'shrink-0 rounded-full object-cover')} /> : <span aria-hidden style={color ? { background: color, color: '#fff' } : undefined} className={cx(s, 'grid shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand')}>{initials(name) || '?'}</span>;
};
export const Page = ({ title, sub, actions, children, wide }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean }) => (
  <div className={cx('mx-auto w-full px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:pb-10', wide ? 'max-w-[1600px]' : 'max-w-[1360px]')}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div className="min-w-0"><h1 className="text-[22px] leading-tight font-extrabold text-brand-dark sm:text-2xl">{title}</h1>{sub && <p className="mt-0.5 text-muted">{sub}</p>}</div>{actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}</div>
    {children}
  </div>
);
export const Info = ({ label, children }: { label: string; children: ReactNode }) => <div className="min-w-0"><dt className="eyebrow">{label}</dt><dd className="mt-0.5 break-words">{children || '—'}</dd></div>;
export const Notice = ({ tone = 'gold', children }: { tone?: Tone; children: ReactNode }) => <div className={cx('rounded-[10px] px-3.5 py-2.5 text-[13px]', tones[tone])}>{children}</div>;
