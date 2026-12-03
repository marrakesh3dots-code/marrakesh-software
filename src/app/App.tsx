import { Loader2, LockKeyhole } from 'lucide-react';
import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Empty, ErrorState, LinkButton } from '@/components/ui/basics';
import { useAuth } from '@/hooks/auth';
import { ROUTES, home } from '@/routes';
import { ChangePassword, Forgot, Login, Reset } from '@/pages/auth/Auth';

const pages: Record<string, ReturnType<typeof lazy>> = {
  dashboard: lazy(() => import('@/pages/dashboard/Dashboard')), leads: lazy(() => import('@/pages/leads/Leads')), customers: lazy(() => import('@/pages/customers/Customers')), customer: lazy(() => import('@/pages/customers/Profile')),
  appointments: lazy(() => import('@/pages/appointments/Appointments')), visits: lazy(() => import('@/pages/visits/Visits')), staff: lazy(() => import('@/pages/staff/Staff')), services: lazy(() => import('@/pages/services/Services')),
  pos: lazy(() => import('@/pages/pos/Pos')), invoices: lazy(() => import('@/pages/invoices/Invoices')), invoice: lazy(() => import('@/pages/invoices/Invoice')), payments: lazy(() => import('@/pages/payments/Payments')),
  loyalty: lazy(() => import('@/pages/loyalty/Loyalty')), retention: lazy(() => import('@/pages/retention/Retention')), reports: lazy(() => import('@/pages/reports/Reports')), users: lazy(() => import('@/pages/users/Users')),
  audit: lazy(() => import('@/pages/audit-logs/AuditLogs')), settings: lazy(() => import('@/pages/settings/Settings')), account: lazy(() => import('@/pages/auth/Account')),
};
const Busy = () => <div className="grid min-h-60 place-items-center" role="status" aria-label="Loading"><Loader2 className="size-6 animate-spin text-brand" /></div>;

function Guard({ perms, children }: { perms: string[]; children: ReactNode }) {
  const { can } = useAuth();
  return !perms.length || can(...perms) ? children : <div className="p-6"><div className="card"><Empty icon={LockKeyhole} title="You do not have access to this page" text="Ask an administrator if you need it." action={<LinkButton to="/">Go to your home page</LinkButton>} /></div></div>;
}
export function App() {
  const { user, loading, error, refresh, can } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid min-h-dvh place-items-center"><Busy /></div>;
  if (error && !user) return <div className="grid min-h-dvh place-items-center"><ErrorState error={error} retry={() => void refresh()} /></div>;
  if (!user) return <Routes><Route path="/login" element={<Login />} /><Route path="/forgot-password" element={<Forgot />} /><Route path="/reset-password" element={<Reset />} /><Route path="*" element={<Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />} /></Routes>;
  if (user.mustChangePassword) return <ChangePassword forced />;
  const el = (k: string) => { const P = pages[k]; return <Suspense fallback={<Busy />}><P /></Suspense>; };
  return (
    <Routes>
      <Route path="/login" element={<Navigate to={(loc.state as any)?.from ?? '/'} replace />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to={home(can)} replace />} />
        {ROUTES.map((r) => <Route key={r.path} path={r.path} element={<Guard perms={r.perms}>{el(r.page)}</Guard>} />)}
        <Route path="*" element={<Empty title="Page not found" action={<LinkButton to="/">Go home</LinkButton>} />} />
      </Route>
    </Routes>
  );
}
