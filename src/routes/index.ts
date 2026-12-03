import { BarChart3, CalendarDays, Contact, CreditCard, FileText, Gem, LayoutDashboard, MessageCircleHeart, Receipt, ScrollText, Settings, Sparkles, UserCog, UserRoundSearch, UsersRound, Footprints, type LucideIcon } from 'lucide-react';

type R = { path: string; page: string; perms: string[]; title: string; icon?: LucideIcon; group?: string };
export const ROUTES: R[] = [
  { path: '/dashboard', page: 'dashboard', perms: ['dashboard.view'], title: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { path: '/leads', page: 'leads', perms: ['leads.view'], title: 'Leads', icon: UserRoundSearch, group: 'Customer management' },
  { path: '/customers', page: 'customers', perms: ['customers.view'], title: 'Customers', icon: UsersRound, group: 'Customer management' },
  { path: '/customers/:id', page: 'customer', perms: ['customers.view'], title: 'Customer' },
  { path: '/appointments', page: 'appointments', perms: ['appointments.view', 'appointments.view_own'], title: 'Appointments', icon: CalendarDays, group: 'Customer management' },
  { path: '/visits', page: 'visits', perms: ['visits.view', 'visits.view_own'], title: 'Customer visits', icon: Footprints, group: 'Customer management' },
  { path: '/staff', page: 'staff', perms: ['staff.view'], title: 'Staff', icon: Contact, group: 'Salon operations' },
  { path: '/services', page: 'services', perms: ['services.view'], title: 'Service catalogue', icon: Sparkles, group: 'Salon operations' },
  { path: '/pos', page: 'pos', perms: ['billing.view', 'billing.create'], title: 'Sales & POS', icon: Receipt, group: 'Salon operations' },
  { path: '/invoices', page: 'invoices', perms: ['invoices.view'], title: 'Invoices', icon: FileText, group: 'Salon operations' },
  { path: '/invoices/:id', page: 'invoice', perms: ['invoices.view'], title: 'Invoice' },
  { path: '/payments', page: 'payments', perms: ['payments.view'], title: 'Payments', icon: CreditCard, group: 'Salon operations' },
  { path: '/loyalty', page: 'loyalty', perms: ['loyalty.view'], title: 'Loyalty points', icon: Gem, group: 'Customer retention' },
  { path: '/retention', page: 'retention', perms: ['retention.view'], title: 'Retention & WhatsApp', icon: MessageCircleHeart, group: 'Customer retention' },
  { path: '/reports', page: 'reports', perms: ['reports.view'], title: 'Reports & analytics', icon: BarChart3, group: 'Business management' },
  { path: '/users', page: 'users', perms: ['users.manage', 'roles.manage'], title: 'Users & permissions', icon: UserCog, group: 'Business management' },
  { path: '/audit-logs', page: 'audit', perms: ['audit_logs.view'], title: 'Audit logs', icon: ScrollText, group: 'Business management' },
  { path: '/settings', page: 'settings', perms: ['settings.manage'], title: 'Settings', icon: Settings, group: 'Business management' },
  { path: '/account', page: 'account', perms: [], title: 'Your account' },
];
export const home = (can: (...p: string[]) => boolean) => ROUTES.find((r) => r.group && can(...r.perms))?.path ?? '/account';
