import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Notice } from '@/components/ui/basics';
import { Input, Password } from '@/components/ui/form';
import { useAuth } from '@/hooks/auth';
import { fieldErrors, useSave } from '@/hooks/data';
import { api, asset } from '@/services/api';
import { changePasswordForm, loginForm, resetForm } from '@/validations';

const Frame = ({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) => (
  <div className="grid min-h-dvh lg:grid-cols-[minmax(380px,5fr)_7fr]">
    <aside className="hidden flex-col justify-between bg-brand-dark p-12 lg:flex"><img src={asset('icons/icon-512.png')} alt="Marrakesh" className="size-24 rounded-3xl" /><div className="max-w-sm"><p className="text-[28px] leading-tight font-bold text-white">Every guest remembered, every visit accounted for.</p><p className="mt-4 border-t border-gold/50 pt-4 text-sage">Marrakesh Family Salon, Vengara</p></div></aside>
    <main className="grid place-items-center px-5 py-10"><div className="w-full max-w-sm"><img src={asset('icons/icon-192.png')} alt="" className="mb-6 size-14 rounded-2xl lg:hidden" /><h1 className="text-2xl font-extrabold text-brand-dark">{title}</h1>{sub && <p className="mt-1 text-muted">{sub}</p>}<div className="mt-7">{children}</div></div></main>
  </div>
);

export function Login() {
  const { setUser } = useAuth(); const [err, setErr] = useState('');
  const f = useForm({ resolver: zodResolver(loginForm), defaultValues: { email: '', password: '' } });
  const m = useSave((v: any) => api.post('/auth/login', v), { quiet: true, done: (r) => setUser(r.data), onError: (e) => { setErr(e.message); return true; } });
  return <Frame title="Sign in" sub="Use your salon account."><form noValidate className="space-y-4" onSubmit={f.handleSubmit((v) => { setErr(''); m.mutate(v); })}>{err && <div role="alert"><Notice tone="red">{err}</Notice></div>}<Input label="Email" type="email" autoComplete="username" autoFocus {...f.register('email')} error={f.formState.errors.email?.message} /><Password label="Password" autoComplete="current-password" {...f.register('password')} error={f.formState.errors.password?.message} /><Button type="submit" size="lg" block loading={m.isPending}>Sign in</Button><p className="text-center"><Link to="/forgot-password" className="inline-block p-2 font-semibold text-brand hover:underline">Forgot password?</Link></p></form></Frame>;
}
export function Forgot() {
  const [msg, set] = useState(''); const [email, setEmail] = useState('');
  const m = useSave(() => api.post('/auth/forgot-password', { email }), { quiet: true, done: (r) => set(r.message) });
  return <Frame title="Reset your password" sub="Enter your account email.">{msg ? <Notice tone="green">{msg}</Notice> : <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); m.mutate(undefined as any); }}><Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" block size="lg" loading={m.isPending}>Send instructions</Button></form>}<p className="mt-4 text-center"><Link to="/login" className="inline-block p-2 font-semibold text-brand">Back to sign in</Link></p></Frame>;
}
export function Reset() {
  const [p] = useSearchParams(); const nav = useNavigate();
  const f = useForm({ resolver: zodResolver(resetForm), defaultValues: { newPassword: '', again: '' } });
  const m = useSave((v: any) => api.post('/auth/reset-password', { token: p.get('token') ?? '', newPassword: v.newPassword }), { done: () => nav('/login'), onError: (e) => fieldErrors(e, f.setError, ['newPassword']) });
  return <Frame title="Choose a new password"><form noValidate className="space-y-4" onSubmit={f.handleSubmit((v) => m.mutate(v))}><Password label="New password" autoComplete="new-password" hint="At least 10 characters with letters and numbers" {...f.register('newPassword')} error={f.formState.errors.newPassword?.message} /><Password label="Repeat new password" autoComplete="new-password" {...f.register('again')} error={f.formState.errors.again?.message} /><Button type="submit" block size="lg" loading={m.isPending}>Save password</Button></form></Frame>;
}
export function PasswordForm({ done }: { done?: () => void }) {
  const f = useForm({ resolver: zodResolver(changePasswordForm), defaultValues: { currentPassword: '', newPassword: '', again: '' } });
  const m = useSave((v: any) => api.post('/auth/change-password', { currentPassword: v.currentPassword, newPassword: v.newPassword }), { done: () => { f.reset(); done?.(); }, onError: (e) => fieldErrors(e, f.setError, ['currentPassword', 'newPassword']) });
  const er = f.formState.errors;
  return <form noValidate className="space-y-4" onSubmit={f.handleSubmit((v) => m.mutate(v))}><Password label="Current password" autoComplete="current-password" {...f.register('currentPassword')} error={er.currentPassword?.message} /><Password label="New password" autoComplete="new-password" hint="At least 10 characters with letters and numbers" {...f.register('newPassword')} error={er.newPassword?.message} /><Password label="Repeat new password" autoComplete="new-password" {...f.register('again')} error={er.again?.message} /><Button type="submit" block loading={m.isPending}>Change password</Button></form>;
}
export function ChangePassword({ forced }: { forced?: boolean }) {
  const { refresh, setUser } = useAuth();
  const out = useSave(() => api.post('/auth/logout'), { quiet: true, done: () => setUser(null) });
  return <Frame title="Choose your own password" sub={forced ? 'This is required before you start.' : undefined}><PasswordForm done={() => void refresh()} /><Button variant="ghost" block className="mt-3" onClick={() => out.mutate(undefined as any)}>Sign out</Button></Frame>;
}
