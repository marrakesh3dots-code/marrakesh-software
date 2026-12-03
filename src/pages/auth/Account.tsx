import { MonitorSmartphone } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { pushSubscribe, pushSupported } from '@/app/pwa';
import { Badge, Button, Card, Info, Page } from '@/components/ui/basics';
import { Input } from '@/components/ui/form';
import { useAuth } from '@/hooks/auth';
import { useGet, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { ago } from '@/utils/format';
import { PasswordForm } from './Auth';

export default function Account() {
  const { user, refresh } = useAuth(); const [name, set] = useState(user!.name);
  const s = useGet<any[]>('/auth/sessions');
  const save = useSave(() => api.patch('/auth/profile', { name }), { done: () => void refresh() });
  const end = useSave((id: string) => api.del(`/auth/sessions/${id}`));
  const push = async () => { try { await api.post('/push/subscribe', await pushSubscribe(user!.app.vapidKey)); toast.success('Push notifications are on for this device'); } catch (e: any) { toast.error(e.message); } };
  return (
    <Page title="Your account"><div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="space-y-5"><Card title="Profile"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined as any); }}><Input label="Name" value={name} onChange={(e) => set(e.target.value)} /><dl className="grid grid-cols-2 gap-4"><Info label="Email">{user!.email}</Info><Info label="Role">{user!.role}</Info></dl><Button type="submit" loading={save.isPending} disabled={!name.trim() || name === user!.name}>Save</Button></form></Card>
        <Card title="Signed-in devices" pad={false}><ul className="divide-y divide-line">{(s.data?.data ?? []).map((x) => <li key={x._id} className="flex items-center gap-3 px-5 py-3"><MonitorSmartphone className="size-5 shrink-0 text-muted" /><div className="min-w-0 flex-1"><p className="truncate font-medium">{/Mobile|Android|iPhone/.test(x.userAgent ?? '') ? 'Phone or tablet' : 'Computer'} {x.current && <Badge tone="green">This device</Badge>}</p><p className="text-xs text-muted">{x.ip} · {ago(x.lastSeenAt)}</p></div>{!x.current && <Button size="sm" variant="secondary" onClick={() => end.mutate(x._id)}>Sign out</Button>}</li>)}</ul></Card>
        {user!.app.vapidKey && pushSupported() && <Card title="Push notifications"><p className="mb-3 text-muted">Get alerts for new enquiries, upcoming appointments and follow-ups. Previews never show customer details.</p><Button variant="secondary" onClick={() => void push()}>Turn on for this device</Button></Card>}</div>
      <Card title="Change password"><PasswordForm /></Card>
    </div></Page>
  );
}
