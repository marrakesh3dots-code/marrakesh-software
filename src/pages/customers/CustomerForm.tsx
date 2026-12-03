import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Notice } from '@/components/ui/basics';
import { Input, Select, TagInput, Textarea } from '@/components/ui/form';
import { Dialog } from '@/components/ui/overlay';
import { fieldErrors, useSave } from '@/hooks/data';
import { api } from '@/services/api';
import { CONSENT, TAGS } from '@/utils/constants';
import { today } from '@/utils/format';
import { customerForm } from '@/validations';

export function CustomerForm({ customer: c, onClose, onDone }: { customer?: any; onClose: () => void; onDone: (c: any) => void }) {
  const [tags, setTags] = useState<string[]>(c?.tags ?? ['New']); const [found, setFound] = useState<any>(null);
  const f = useForm<any>({ resolver: zodResolver(customerForm) as any, defaultValues: { name: c?.name ?? '', phone: c?.phone ?? '', whatsapp: c?.whatsapp ?? '', email: c?.email ?? '', birthday: c?.birthday ?? '', gender: c?.gender ?? '', address: c?.address ?? '', notes: c?.notes ?? '', marketingConsent: c?.marketingConsent ?? 'Unknown' } });
  const save = useSave((v: any) => (c ? api.patch(`/customers/${c._id}`, { ...v, tags }) : api.post('/customers', { ...v, tags })), { done: (r) => { onDone(r.data); onClose(); }, onError: (e) => { if (e.details?.existing) { setFound(e.details.existing); return true; } return fieldErrors(e, f.setError, ['name', 'phone', 'whatsapp', 'email', 'birthday']); } });
  const er: any = f.formState.errors; const r = (k: string) => ({ ...f.register(k), error: er[k]?.message });
  return (
    <Dialog open onClose={onClose} size="lg" title={c ? 'Edit customer' : 'Add customer'} desc={c ? undefined : 'Only a name and mobile number are needed.'} onSubmit={f.handleSubmit((v) => { setFound(null); save.mutate(v); })} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={save.isPending}>{c ? 'Save' : 'Add customer'}</Button></>}>
      {found && <div className="mb-4"><Notice>This mobile belongs to <b>{found.name}</b> ({found.code}). <button type="button" className="font-bold underline" onClick={() => { onClose(); onDone(found); }}>Open that customer</button></Notice></div>}
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Name" required autoFocus {...r('name')} /><Input label="Mobile number" required type="tel" {...r('phone')} /><Input label="WhatsApp number" type="tel" hint="Only if different from the mobile" {...r('whatsapp')} /><Input label="Email" type="email" {...r('email')} /><Input label="Birthday" type="date" max={today()} {...r('birthday')} /><Select label="Gender" placeholder="Not stated" options={['Female', 'Male', 'Other']} {...r('gender')} /><Textarea label="Address" rows={2} {...r('address')} /><Textarea label="Notes" rows={2} {...r('notes')} /><Select label="Marketing messages" options={CONSENT} hint="Record what the customer told you" {...r('marketingConsent')} /><TagInput label="Tags" value={tags} onChange={setTags} options={TAGS} /></div>
    </Dialog>
  );
}
