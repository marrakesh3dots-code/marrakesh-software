import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { ConfirmProvider } from '@/components/ui/overlay';
import { AuthProvider } from '@/hooks/auth';

const appInfo = { salonName: 'Test Salon', logo: '', loyaltyEnabled: true, slotInterval: 15, businessHours: Array.from({ length: 7 }, (_, day) => ({ day, start: '09:00', end: '21:00', off: false })), retention: { inactive1: 30, inactive2: 60, inactive3: 90 }, pointValue: 100 };
const user = (permissions: string[], o = {}) => ({ id: '1', name: 'Tester', email: 't@t.co', role: 'Role', permissions, isSuper: false, mustChangePassword: false, staff: null, app: appInfo, ...o });
const admin = user(['*'], { isSuper: true });
const CUT = { _id: 's1', name: 'Haircut', category: { _id: 'c1', name: 'Hair', order: 0, active: true }, variants: [], effectivePrice: 50000, price: 50000, duration: 30 };
const ANU = { _id: 'st1', name: 'Anu', allServices: true, services: [], workingHours: [], leaves: [] };
const CUS = { _id: 'cu1', name: 'Meera Nair', phone: '+919876543210', code: 'CUS-00001', loyaltyBalance: 5 };
const totals = { subtotal: 50000, itemDiscount: 0, billDiscount: 0, loyaltyDiscount: 0, taxable: 50000, tax: 0, taxBreakup: [], roundOff: 0, total: 50000 };

type H = (body: any, url: string) => any;
/** Serves the app from a small table of API replies and records every write. */
function open(path: string, me: any, extra: Record<string, H> = {}) {
  const calls: { key: string; body: any }[] = [];
  const base: Record<string, H> = {
    'GET /auth/me': () => me, 'GET /notifications': () => [], 'GET /leads/summary': () => ({ byStatus: {}, due: 0 }), 'GET /services': () => [CUT], 'GET /staff/options': () => [ANU], 'GET /customers/search': () => [CUS], 'GET /users/options': () => [], 'GET /categories': () => [],
    'POST /billing/quote': () => ({ items: [{ gross: 50000, discount: 0, description: 'Haircut' }], totals, points: 0, redeem: { max: 0, balance: 5, reason: 'No points' }, earns: 10 }), ...extra,
  };
  vi.stubGlobal('fetch', vi.fn(async (u: string, o: any = {}) => {
    const p = u.replace('/api/v1', '').split('?')[0]; const key = `${o.method ?? 'GET'} ${p}`; const body = o.body ? JSON.parse(o.body) : undefined;
    if (key[0] !== 'G') calls.push({ key, body });
    const r = base[key] ? base[key](body, u) : [];
    if (r?.__error) return new Response(JSON.stringify({ success: false, ...r }), { status: r.__error });
    return new Response(JSON.stringify({ success: true, message: 'Saved', data: r, meta: { page: 1, limit: 20, total: Array.isArray(r) ? r.length : 0, pages: 1 } }), { status: 200 });
  }));
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><AuthProvider><ConfirmProvider><App /></ConfirmProvider></AuthProvider></MemoryRouter></QueryClientProvider>);
  return { calls, u: userEvent.setup() };
}

describe('sign in', () => {
  it('validates, shows server errors and signs in', async () => {
    let good = false;
    const { u, calls } = open('/customers', null, { 'GET /auth/me': () => (good ? admin : { __error: 401, message: 'x' }), 'POST /auth/login': (b) => (b.password === 'right-pass-1' ? ((good = true), admin) : { __error: 401, message: 'Email or password is incorrect' }) });
    await u.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
    await u.type(screen.getByLabelText('Email'), 'a@b.co'); await u.type(screen.getByLabelText('Password'), 'bad');
    await u.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email or password is incorrect')).toBeInTheDocument();
    await u.clear(screen.getByLabelText('Password')); await u.type(screen.getByLabelText('Password'), 'right-pass-1'); await u.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Customers' })).toBeInTheDocument();
  });
  it('forces a password change before anything else', async () => {
    open('/pos', user(['billing.view'], { mustChangePassword: true }));
    expect(await screen.findByText('Choose your own password')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });
});

describe('navigation', () => {
  it('shows only permitted pages and blocks others', async () => {
    open('/invoices', user(['leads.view']));
    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Leads' })).toBeInTheDocument();
    for (const n of ['Invoices', 'Settings', 'Payments']) expect(within(nav).queryByRole('link', { name: n })).toBeNull();
  });
  it('has no inventory pages', async () => {
    open('/leads', admin);
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(nav.textContent).not.toMatch(/inventory|stock|supplier|purchase|product/i);
    expect(within(nav).getAllByRole('link')).toHaveLength(16);
  });
});

describe('customers', () => {
  it('offers the existing customer instead of a duplicate', async () => {
    const { u } = open('/customers', admin, { 'POST /customers': () => ({ __error: 409, code: 'CUSTOMER_EXISTS', message: 'exists', details: { existing: { _id: 'cu1', name: 'Meera Nair', code: 'CUS-00001', status: 'Active' } } }) });
    await u.click((await screen.findAllByRole('button', { name: 'Add customer' }))[0]);
    await u.type(await screen.findByLabelText(/^Name/), 'Meera'); await u.type(screen.getByLabelText(/^Mobile number/), '123');
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add customer' }));
    expect(await screen.findByText('Enter a valid mobile number')).toBeInTheDocument();
    await u.clear(screen.getByLabelText(/^Mobile number/)); await u.type(screen.getByLabelText(/^Mobile number/), '9876543210');
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add customer' }));
    expect(await screen.findByText(/belongs to/)).toHaveTextContent('Meera Nair');
  });
});

describe('leads', () => {
  it('creates a lead', async () => {
    const { u, calls } = open('/leads?new=1', admin, { 'POST /leads': () => ({ _id: 'l1' }) });
    await u.type(await screen.findByLabelText(/^Name/), 'Asha'); await u.type(screen.getByLabelText(/^Mobile number/), '9876543211'); await u.selectOptions(screen.getByLabelText('Source'), 'Instagram');
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create lead' }));
    await waitFor(() => expect(calls.find((c) => c.key === 'POST /leads')?.body).toMatchObject({ name: 'Asha', source: 'Instagram' }));
  });
});

describe('appointments', () => {
  it('assigns staff per service and shows a conflict in place', async () => {
    const { u, calls } = open('/appointments?new=1', admin, { 'GET /appointments/availability': () => ({ closed: false, staff: [{ _id: 'st1', name: 'Anu', eligible: true, slots: ['10:00', '10:15'], unavailable: null }] }), 'POST /appointments': () => ({ __error: 409, code: 'STAFF_CONFLICT', message: 'Anu is already booked around 10:00 AM' }) });
    const d = await screen.findByRole('dialog');
    await u.click(within(d).getByRole('button', { name: 'Book appointment' }));
    expect(await within(d).findByText('Choose a customer')).toBeInTheDocument();
    await u.click(within(d).getByRole('combobox', { name: 'Customer' })); await u.click(await within(d).findByText('Meera Nair'));
    await u.click(within(d).getByRole('button', { name: 'Add service' })); await u.click(await screen.findByRole('button', { name: /Haircut/ })); await u.click(screen.getByRole('button', { name: /^Done/ }));
    await u.selectOptions(await screen.findByLabelText('Staff for Haircut'), 'st1'); await u.click(await screen.findByRole('button', { name: '10:00 AM' }));
    await u.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Book appointment' }));
    expect(await screen.findByText('Anu is already booked around 10:00 AM')).toBeInTheDocument();
    expect(calls.find((c) => c.key === 'POST /appointments')?.body).toMatchObject({ customer: 'cu1', time: '10:00', services: [{ service: 's1', staff: 'st1' }] });
  });
});

describe('POS', () => {
  const start = async (extra = {}) => {
    const x = open('/pos', admin, extra);
    await x.u.click(await screen.findByRole('combobox', { name: 'Customer' })); await x.u.click(await screen.findByText('Meera Nair'));
    await x.u.click(await screen.findByRole('button', { name: /^Haircut/ }));
    return x;
  };
  it('retries with the same key after a lost connection, so it cannot bill twice', async () => {
    let n = 0;
    const { u, calls } = await start({ 'POST /invoices': () => { n++; if (n === 1) throw new TypeError('network'); return { _id: 'i1', number: 'MFS/26-27/00001', total: 50000, status: 'Paid', balance: 0, pointsEarned: 10, customer: 'cu1' }; } });
    const cont = await screen.findByRole('button', { name: 'Continue to payment' });
    await waitFor(() => expect(cont).toBeEnabled());
    await u.click(cont); await u.click(await screen.findByRole('button', { name: 'Take ₹500' }));
    await waitFor(() => expect(n).toBe(1));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Take ₹500' })).toBeEnabled());
    expect(screen.queryByText('Paid in full')).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Take ₹500' }));
    expect(await screen.findByText('Invoice MFS/26-27/00001')).toBeInTheDocument();
    const b = calls.filter((c) => c.key === 'POST /invoices').map((c) => c.body);
    expect(b[0].idempotencyKey).toBe(b[1].idempotencyKey);
    expect(b[1]).toMatchObject({ customer: 'cu1', payments: [{ method: 'Cash', amount: 50000 }], items: [{ service: 's1', staff: 'st1', qty: 1 }] });
    expect(b[1]).not.toHaveProperty('total');
  });
  it('asks for a discount reason', async () => {
    const { u, calls } = await start();
    await u.type(await screen.findByLabelText('Discount value'), '5');
    const cont = screen.getByRole('button', { name: 'Continue to payment' }); await waitFor(() => expect(cont).toBeEnabled()); await u.click(cont);
    expect(await screen.findByText('Enter a reason for the discount')).toBeInTheDocument();
    expect(calls.some((c) => c.key === 'POST /invoices')).toBe(false);
  });
});

describe('invoice', () => {
  const inv = { _id: 'i1', number: 'MFS/26-27/00007', date: '2026-11-26T06:00:00Z', status: 'Partially Paid', createdByName: 'A', customer: 'cu1', customerSnapshot: { name: 'Meera Nair', phone: '+919876543210' }, businessSnapshot: { name: 'Test Salon' }, items: [{ _id: 'x', description: 'Haircut', qty: 1, unitPrice: 50000, gross: 50000, discount: 0, billDiscount: 0, loyaltyDiscount: 0, staffName: 'Anu' }], ...totals, amountPaid: 20000, amountRefunded: 0, balance: 30000, pointsEarned: 0, pointsReversed: 0, payments: [{ _id: 'p', method: 'Cash', number: 'PAY-000001', amount: 20000, date: '2026-11-26T06:00:00Z' }], refunds: [] };
  it('shows the bill and what is due', async () => {
    open('/invoices/i1', admin, { 'GET /invoices/i1': () => inv });
    expect(await screen.findByText('Balance due')).toBeInTheDocument();
    expect(screen.getAllByText('₹300').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Record payment' })).toBeInTheDocument();
  });
  it('hides money actions without permission', async () => {
    open('/invoices/i1', user(['invoices.view']), { 'GET /invoices/i1': () => inv });
    await screen.findByText('Balance due');
    for (const n of ['Record payment', 'Refund', 'Cancel']) expect(screen.queryByRole('button', { name: n })).toBeNull();
  });
});
