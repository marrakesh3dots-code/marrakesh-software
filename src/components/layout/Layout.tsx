import { Bell, CalendarPlus, ChevronsLeft, ChevronsRight, Download, KeyRound, LogOut, Menu as Burger, Plus, Receipt, Search, UserPlus, UserRoundSearch, WifiOff, X } from 'lucide-react';
import { Dialog as D, Popover } from 'radix-ui';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { install } from '@/app/pwa';
import { QuickCustomer } from '@/components/forms/pickers';
import { useAuth } from '@/hooks/auth';
import { useDebounced, useGet, useOnline, useSave } from '@/hooks/data';
import { ROUTES } from '@/routes';
import { api, asset, fileUrl } from '@/services/api';
import { ago, cx, phone } from '@/utils/format';
import { Avatar, Button, Empty, IconButton } from '../ui/basics';
import { Menu } from '../ui/overlay';

function Nav({ slim, onGo }: { slim?: boolean; onGo?: () => void }) {
  const { can } = useAuth();
  const due = useGet(can('leads.view') ? '/leads/summary' : null, undefined, { staleTime: 60_000 }).data?.data?.due;
  const items = ROUTES.filter((r) => r.group && can(...r.perms));
  const groups = [...new Set(items.map((i) => i.group!))];
  return <nav aria-label="Main" className="flex-1 space-y-4 overflow-y-auto px-3 py-4 [scrollbar-width:thin] [scrollbar-color:#2c5a4b_transparent]">{groups.map((g) => <div key={g}>{slim ? <div className="mx-2 mb-2 border-t border-white/10" /> : <p className="mb-1 px-3 text-xs font-semibold text-sage">{g}</p>}<ul className="space-y-0.5">{items.filter((i) => i.group === g).map((r) => <li key={r.path}><NavLink to={r.path} onClick={onGo} title={slim ? r.title : undefined} aria-label={r.title} className={({ isActive }) => cx('relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium transition-colors focus-visible:outline-gold lg:min-h-10', slim && 'justify-center', isActive ? 'bg-white/12 text-white before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-full before:bg-gold' : 'text-white/75 hover:bg-white/7 hover:text-white')}>{r.icon && <r.icon className="size-[18px] shrink-0" aria-hidden />}{!slim && <span className="flex-1 truncate">{r.title}</span>}{r.path === '/leads' && due > 0 && <span title={`${due} follow-ups due`} className={cx('num rounded-full bg-gold text-[11px] font-bold text-brand-dark', slim ? 'absolute top-1 right-1 px-1' : 'px-1.5 py-px')}>{due}</span>}</NavLink></li>)}</ul></div>)}</nav>;
}
function Brand({ slim }: { slim?: boolean }) {
  const { user } = useAuth();
  const logo = fileUrl(user?.app.logo);
  return <Link to="/" aria-label="Home" className={cx('flex h-16 shrink-0 items-center gap-3 border-b border-white/10', slim ? 'justify-center' : 'px-5')}><img src={logo ?? asset('icons/icon-192.png')} alt="" className="size-9 rounded-lg object-cover" />{!slim && <span className="min-w-0 truncate text-[15px] font-bold text-white">{user?.app.salonName}</span>}</Link>;
}

function GlobalSearch({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const [q, set] = useState(''); const [open, setOpen] = useState(false); const [hi, setHi] = useState(0);
  const d = useDebounced(q.trim(), 220); const nav = useNavigate();
  const r = useGet<any[]>(d ? '/customers/search' : null, { q: d });
  const list = d ? (r.data?.data ?? []) : [];
  const go = (id: string) => { nav(`/customers/${id}`); set(''); setOpen(false); onDone?.(); };
  return (
    <div className="relative w-full" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input id="global-search" type="search" role="combobox" aria-expanded={open && !!d} aria-controls="global-results" aria-label="Search customers by name, mobile or ID" autoFocus={autoFocus} placeholder="Search customers" autoComplete="off" value={q} onFocus={() => setOpen(true)} onChange={(e) => { set(e.target.value); setOpen(true); setHi(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); } if (e.key === 'Enter' && list[hi]) go(list[hi]._id); if (e.key === 'Escape') setOpen(false); }} className="input border-transparent bg-ivory pl-9" />
      {open && d && <ul id="global-results" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-pop">{list.map((c, i) => <li key={c._id} role="option" aria-selected={i === hi}><button type="button" onMouseEnter={() => setHi(i)} onClick={() => go(c._id)} className={cx('flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 text-left', i === hi && 'bg-brand-soft')}><Avatar name={c.name} size="sm" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{c.name}</span><span className="num text-xs text-muted">{phone(c.phone)}</span></span><span className="text-xs text-muted">{c.code}</span></button></li>)}{!list.length && <li className="p-4 text-center text-muted">{r.isFetching ? 'Searching' : 'No customer found'}</li>}</ul>}
    </div>
  );
}
function Notifications() {
  const [open, set] = useState(false); const nav = useNavigate();
  const r = useGet<any[]>('/notifications', undefined, { refetchInterval: 60_000 });
  const read = useSave((id?: string) => api.post('/notifications/read', id ? { id } : {}), { quiet: true });
  const unread = r.data?.meta.unread ?? 0; const list = r.data?.data ?? [];
  return (
    <Popover.Root open={open} onOpenChange={set}><Popover.Trigger asChild><span className="relative"><IconButton icon={Bell} label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => set(!open)} />{unread > 0 && <span className="num pointer-events-none absolute top-0.5 right-0 min-w-4 rounded-full bg-danger px-1 text-center text-[10px] leading-4 font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</span></Popover.Trigger>
      <Popover.Portal><Popover.Content align="end" sideOffset={10} collisionPadding={12} className="z-50 w-[min(24rem,calc(100vw-24px))] rounded-xl border border-line bg-white shadow-pop"><div className="flex min-h-12 items-center justify-between border-b border-line px-4"><h2 className="font-bold">Notifications</h2>{unread > 0 && <button type="button" className="min-h-9 text-[13px] font-semibold text-brand" onClick={() => read.mutate(undefined)}>Mark all read</button>}</div>
        <ul className="max-h-96 overflow-y-auto">{list.map((n) => <li key={n._id}><button type="button" className={cx('flex w-full gap-3 border-b border-line px-4 py-3 text-left hover:bg-ivory', !n.readAt && 'bg-brand-soft/50')} onClick={() => { if (!n.readAt) read.mutate(n._id); set(false); if (n.link) nav(n.link); }}><span className={cx('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-line' : 'bg-gold')} /><span className="min-w-0 flex-1"><span className="block font-semibold">{n.title}</span>{n.body && <span className="block text-[13px] text-muted">{n.body}</span>}<span className="text-xs text-muted">{ago(n.createdAt)}</span></span></button></li>)}</ul>{!list.length && <Empty compact icon={Bell} title="Nothing new" />}
      </Popover.Content></Popover.Portal></Popover.Root>
  );
}

export function Layout() {
  const { user, can, setUser } = useAuth(); const nav = useNavigate(); const loc = useLocation(); const online = useOnline();
  const [slim, setSlim] = useState(() => localStorage.getItem('erp-nav') === 'slim');
  const [drawer, setDrawer] = useState(false); const [find, setFind] = useState(false); const [add, setAdd] = useState(false);
  const canInstall = useSyncExternalStore(install.subscribe, () => install.ready);
  const route = ROUTES.find((r) => r.path === loc.pathname) ?? ROUTES.find((r) => r.path.includes(':') && loc.pathname.startsWith(r.path.split(':')[0]));
  const title = route?.title ?? '';
  useEffect(() => { document.title = title ? `${title} | ${user?.app.salonName}` : 'Salon ERP'; window.scrollTo(0, 0); setDrawer(false); setFind(false); }, [loc.pathname, title, user?.app.salonName]);
  const logout = useSave(() => api.post('/auth/logout'), { quiet: true, done: () => { setUser(null); nav('/login'); } });
  const toggle = () => { setSlim(!slim); localStorage.setItem('erp-nav', slim ? 'wide' : 'slim'); };
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-lg bg-brand p-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <aside className={cx('no-print sticky top-0 hidden h-dvh shrink-0 flex-col bg-brand-dark transition-[width] lg:flex', slim ? 'w-[72px]' : 'w-64')}><Brand slim={slim} /><Nav slim={slim} /><button type="button" onClick={toggle} aria-label={slim ? 'Expand menu' : 'Collapse menu'} className="flex min-h-12 items-center justify-center gap-2 border-t border-white/10 text-[13px] font-medium text-white/70 hover:text-white focus-visible:outline-gold">{slim ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" />Collapse menu</>}</button></aside>
      <D.Root open={drawer} onOpenChange={setDrawer}><D.Portal><D.Overlay className="fixed inset-0 z-50 animate-[fade_.15s] bg-brand-dark/50 lg:hidden" /><D.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] animate-[slide-left_.2s_ease-out] flex-col bg-brand-dark lg:hidden"><D.Title className="sr-only">Menu</D.Title><div className="relative"><Brand /><D.Close asChild><IconButton icon={X} label="Close menu" className="absolute top-2.5 right-2 text-white/80 hover:bg-white/10 hover:text-white" /></D.Close></div><Nav onGo={() => setDrawer(false)} /></D.Content></D.Portal></D.Root>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-1.5 border-b border-line bg-white/95 px-3 backdrop-blur sm:gap-3 sm:px-6">
          <IconButton icon={Burger} label="Open menu" className="lg:hidden" onClick={() => setDrawer(true)} />
          {find ? <><GlobalSearch autoFocus onDone={() => setFind(false)} /><IconButton icon={X} label="Close search" onClick={() => setFind(false)} /></> : <>
            <p className="min-w-0 flex-1 truncate font-bold lg:hidden">{title}</p>
            <div className="hidden min-w-0 flex-1 items-center gap-6 md:flex">{can('customers.view') && <div className="w-full max-w-md"><GlobalSearch /></div>}</div>
            {can('customers.view') && <IconButton icon={Search} label="Search customers" className="md:hidden" onClick={() => setFind(true)} />}
            <Menu trigger={<Button size="sm" icon={Plus} aria-label="Create"><span className="hidden sm:inline">Create</span></Button>} items={[can('billing.create') && { label: 'Create bill', icon: Receipt, onSelect: () => nav('/pos') }, can('appointments.create') && { label: 'Book appointment', icon: CalendarPlus, onSelect: () => nav('/appointments?new=1') }, can('customers.create') && { label: 'Add customer', icon: UserPlus, onSelect: () => setAdd(true) }, can('leads.create') && { label: 'Create lead', icon: UserRoundSearch, onSelect: () => nav('/leads?new=1') }]} />
            <Notifications />
            <Menu trigger={<button type="button" aria-label="Account menu" className="flex min-h-11 items-center gap-2.5 rounded-[10px] p-1 hover:bg-ivory"><Avatar name={user?.name} size="sm" /><span className="hidden max-w-36 text-left xl:block"><span className="block truncate text-[13px] leading-tight font-bold">{user?.name}</span><span className="block truncate text-xs text-muted">{user?.role}</span></span></button>} items={[{ label: 'Your account', icon: KeyRound, onSelect: () => nav('/account') }, canInstall && { label: 'Install app', icon: Download, onSelect: () => void install.prompt() }, { label: 'Sign out', icon: LogOut, danger: true, onSelect: () => logout.mutate(undefined as any) }]} />
          </>}
        </header>
        {!online && <div role="status" className="no-print flex items-center justify-center gap-2 bg-gold-soft px-4 py-2 text-[13px] font-semibold text-gold-ink"><WifiOff className="size-4" />You are offline. Changes cannot be saved until the connection returns.</div>}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none"><Outlet /></main>
      </div>
      {add && <QuickCustomer open onClose={() => setAdd(false)} onPick={(c) => nav(`/customers/${c._id}`)} />}
    </div>
  );
}
