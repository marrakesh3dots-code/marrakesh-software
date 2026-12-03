import { format, getDay, parse, startOfWeek } from 'date-fns';
import { enIN } from 'date-fns/locale';
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Calendar, dateFnsLocalizer, type View } from 'react-big-calendar';
import { useSearchParams } from 'react-router-dom';
import { useStaff } from '@/components/forms/pickers';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Empty, IconButton, Page, SkeletonList, Status } from '@/components/ui/basics';
import { Filters, FilterSelect, SearchBox, Seg } from '@/components/ui/form';
import { useAuth } from '@/hooks/auth';
import { useGet, useMedia } from '@/hooks/data';
import { APPT_STATUSES, STAFF_COLORS } from '@/utils/constants';
import { addDays, clock, cx, date, localYmd, longDate, salonLocal, time, today } from '@/utils/format';
import { AppointmentDetail } from './Detail';
import { BookingForm } from './BookingForm';

const localizer = dateFnsLocalizer({ format, parse, startOfWeek: (d: Date) => startOfWeek(d, { weekStartsOn: 1 }), getDay, locales: { 'en-IN': enIN } });
type V = 'day' | 'week' | 'month' | 'list';
const monday = (d: string) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));
export const staffColor = (list: any[], id?: string) => { const i = list.findIndex((s) => s._id === id); return i < 0 ? '#737B75' : list[i].color || STAFF_COLORS[i % STAFF_COLORS.length]; };

export default function Appointments() {
  const { can, user } = useAuth(); const [sp, setSp] = useSearchParams(); const phone = useMedia('(max-width: 767px)');
  const [view, setView] = useState<V>((sp.get('view') as V) ?? (phone ? 'list' : 'day')); const [day, setDay] = useState(sp.get('from') ?? today());
  const [staff, setStaff] = useState(''); const [status, setStatus] = useState(sp.get('status') ?? ''); const [q, setQ] = useState(''); const [page, setPage] = useState(1); const [all, setAll] = useState(sp.get('view') === 'list');
  const [to] = useState(sp.get('to') ?? '');
  const [slot, setSlot] = useState<{ date: string; time: string; staff?: string } | null>(null);
  const id = sp.get('id'); const isNew = sp.get('new');
  const people = useStaff().data?.data ?? []; const viewAll = can('appointments.view');
  const range = useMemo(() => { if (view === 'day') return { from: day, to: day }; if (view === 'week') { const m = monday(day); return { from: m, to: addDays(m, 6) }; } if (view === 'month') { const f = monday(`${day.slice(0, 8)}01`); return { from: f, to: addDays(f, 41) }; } return all ? { from: day, to: to || undefined } : { from: day, to: day }; }, [view, day, all, to]);
  const list = useGet<any[]>('/appointments', { ...range, staff, status, q: view === 'list' ? q : '', page: view === 'list' ? page : 1, limit: view === 'list' ? 30 : 1000 }, { refetchInterval: 60_000 });
  const rows = list.data?.data ?? [];
  const setId = (x: string | null) => setSp((p) => { if (x) p.set('id', x); else p.delete('id'); return p; }, { replace: true });
  const closeNew = () => { setSlot(null); setSp((p) => { for (const k of ['new', 'customer', 'lead', 'service']) p.delete(k); return p; }, { replace: true }); };
  useEffect(() => { if (phone && view !== 'list') setView('list'); }, [phone, view]);

  // One block per service, so each shows in its own staff member's column.
  const events = useMemo(() => rows.filter((a) => a.status !== 'Cancelled' || status === 'Cancelled').flatMap((a) => (view === 'month' ? [{ ...a, key: a._id, title: `${a.customer?.name ?? ''}`, start: salonLocal(a.start), end: salonLocal(a.end), staff: a.services[0]?.staff?._id, a }] : a.services.filter((s: any) => !staff || s.staff?._id === staff).map((s: any, i: number) => ({ key: a._id + i, title: `${a.customer?.name ?? ''}, ${s.name}`, start: salonLocal(s.start), end: salonLocal(s.end), staff: s.staff?._id ?? 'none', a })))), [rows, view, staff, status]);
  const resources = useMemo(() => { const l = people.filter((s) => !staff || s._id === staff).map((s) => ({ id: s._id, title: s.name })); return events.some((e) => e.staff === 'none') || !l.length ? [...l, { id: 'none', title: 'Unassigned' }] : l; }, [people, staff, events]);
  const bh = user!.app.businessHours as any[]; const open = bh.filter((h) => !h.off); const lo = open.map((h) => h.start).sort()[0] ?? '09:00'; const hi = open.map((h) => h.end).sort().pop() ?? '21:00';
  const at = (t: string) => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m); };
  // Open at the first booking shown, or the current hour today.
  const first = useMemo(() => { const h = events.length ? Math.min(...events.map((e) => e.start.getHours())) : day === today() ? salonLocal(new Date()).getHours() : Number(lo.slice(0, 2)); return new Date(2000, 0, 1, Math.max(0, h - 1)); }, [events, day, lo]);
  const step = (n: number) => { setPage(1); if (view === 'month') { const d = new Date(`${day.slice(0, 8)}01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); setDay(d.toISOString().slice(0, 10)); } else setDay(addDays(day, n * (view === 'week' ? 7 : 1))); };
  const label = view === 'month' ? new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : view === 'week' ? `${date(monday(day))} to ${date(addDays(monday(day), 6))}` : `${view === 'list' && all ? 'From ' : ''}${longDate(day)}`;
  const book = () => setSp((p) => { p.set('new', '1'); return p; });

  return (
    <Page wide title="Appointments" sub={label} actions={can('appointments.create') && <Button icon={CalendarPlus} onClick={book}>Book appointment</Button>}>
      <Filters>
        <div className="flex items-center rounded-[10px] border border-line bg-white"><IconButton icon={ChevronLeft} label="Earlier" onClick={() => step(-1)} /><button type="button" className="min-h-11 px-2 text-[13px] font-semibold sm:min-h-9" onClick={() => { setDay(today()); setAll(false); }}>Today</button><IconButton icon={ChevronRight} label="Later" onClick={() => step(1)} /></div>
        <input type="date" aria-label="Go to date" className="input w-auto grow sm:grow-0" value={day} onChange={(e) => { if (e.target.value) { setDay(e.target.value); setPage(1); } }} />
        {!phone && <Seg label="View" value={view} onChange={(v) => setView(v)} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'list', label: 'List' }]} />}
        {view === 'list' && <Seg label="Range" value={all ? 'all' : 'day'} onChange={(v) => { setAll(v === 'all'); setPage(1); }} options={[{ value: 'day', label: 'This day' }, { value: 'all', label: 'From here on' }]} />}
        {viewAll && <FilterSelect label="All staff" value={staff} onChange={setStaff} options={people.map((s) => ({ value: s._id, label: s.name }))} />}<FilterSelect label="All statuses" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={APPT_STATUSES} />{view === 'list' && <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Appointment ID" className="max-w-52" />}
      </Filters>
      {view === 'list' ? (
        <DataTable rows={list.data?.data} meta={list.data?.meta} onPage={setPage} loading={list.isFetching} error={list.error} retry={() => void list.refetch()} onRow={(r) => setId(r._id)} empty={<Empty icon={CalendarDays} title="No appointments" text={status || staff ? 'Try clearing the filters.' : undefined} action={can('appointments.create') && <Button icon={CalendarPlus} onClick={book}>Book appointment</Button>} />}
          cols={[{ key: 't', header: 'When', mobile: 'title', cell: (r) => <><p className="num font-bold text-brand">{time(r.start)} <span className="font-medium text-muted">to {time(r.end)}</span></p><p className="font-bold md:hidden">{r.customer?.name}</p><p className="text-xs text-muted">{date(r.start)}</p></> }, { key: 'c', header: 'Customer', mobile: 'hide', cell: (r) => <><p className="font-bold">{r.customer?.name}</p><p className="text-xs text-muted">{r.code}</p></> }, { key: 's', header: 'Services', cell: (r) => r.services.map((s: any) => s.name).join(', ') }, { key: 'w', header: 'Staff', cell: (r) => [...new Set(r.services.map((s: any) => s.staff?.name ?? 'Unassigned'))].join(', ') }, { key: 'st', header: 'Status', mobile: 'corner', cell: (r) => <Status value={r.status} /> }]} />
      ) : list.isPending ? <div className="card"><SkeletonList rows={10} /></div> : (
        <div className={cx('card overflow-x-auto p-2 transition-opacity', list.isFetching && list.isPlaceholderData && 'opacity-60')}>
          <div style={{ minWidth: view === 'day' ? Math.max(600, resources.length * 170 + 70) : 760, height: view === 'month' ? 720 : 'calc(100dvh - 250px)', minHeight: 520 }}>
            <Calendar<any, any> key={`${view}${day}${list.isPlaceholderData}`} localizer={localizer} culture="en-IN" toolbar={false} events={events} view={view as View} onView={() => {}} views={['day', 'week', 'month']} date={new Date(`${day}T00:00:00`)} onNavigate={(d) => { setDay(localYmd(d)); }} getNow={() => salonLocal(new Date())}
              min={at(lo)} max={at(hi)} scrollToTime={first} step={user!.app.slotInterval} timeslots={Math.max(1, Math.round(60 / user!.app.slotInterval))} dayLayoutAlgorithm="no-overlap" popup selectable={can('appointments.create')} longPressThreshold={250}
              {...(view === 'day' && viewAll ? { resources, resourceIdAccessor: 'id', resourceTitleAccessor: 'title', resourceAccessor: 'staff' } : {})}
              onSelectEvent={(e) => setId(e.a._id)} onSelectSlot={(s: any) => { if (view === 'month') { setDay(localYmd(s.start)); setView('day'); } else setSlot({ date: localYmd(s.start), time: format(s.start, 'HH:mm'), staff: s.resourceId && s.resourceId !== 'none' ? String(s.resourceId) : undefined }); }} onDrillDown={(d) => { setDay(localYmd(d)); setView('day'); }}
              eventPropGetter={(e) => ({ className: ['Completed', 'No Show', 'Cancelled'].includes(e.a.status) ? 'is-done' : '', style: { '--ev': staffColor(people, e.staff) } as any })} tooltipAccessor={(e) => `${e.title}, ${clock(format(e.start, 'HH:mm'))}, ${e.a.status}`}
              formats={{ timeGutterFormat: 'h a', eventTimeRangeFormat: ({ start }) => format(start, 'h:mm a'), dayFormat: 'EEE d', weekdayFormat: 'EEE' }} />
          </div>
        </div>
      )}
      {id && <AppointmentDetail key={id} id={id} onClose={() => setId(null)} />}
      {(isNew || slot) && can('appointments.create') && <BookingForm slot={slot ?? { date: day < today() ? today() : day, time: '' }} customerId={sp.get('customer') ?? undefined} leadId={sp.get('lead') ?? undefined} serviceId={sp.get('service') ?? undefined} onClose={closeNew} onDone={(a) => { closeNew(); setDay(a.date); setTimeout(() => setId(a._id)); }} />}
    </Page>
  );
}
