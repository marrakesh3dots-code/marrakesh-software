import { z } from 'zod';

const phoneRe = /^(\+?\d[\d\s-]{6,16})$/;
export const phone = z.string().trim().min(1, 'Enter a mobile number').refine((v) => phoneRe.test(v) && (v.startsWith('+') || /^(0|91)?[6-9]\d{9}$/.test(v.replace(/\D/g, ''))), 'Enter a valid mobile number');
export const optPhone = z.union([z.literal(''), phone]).optional();
export const optEmail = z.union([z.literal(''), z.email('Enter a valid email')]).optional();
const name = z.string().trim().min(1, 'Enter a name').max(120);
export const customerQuick = z.object({ name, phone });
export const customerForm = customerQuick.extend({ whatsapp: optPhone, email: optEmail, birthday: z.string().optional(), gender: z.string().optional(), address: z.string().max(400).optional(), notes: z.string().max(2000).optional(), marketingConsent: z.string() });
export const leadForm = z.object({ name, phone, whatsapp: optPhone, email: optEmail, source: z.string(), campaign: z.string().max(120).optional(), service: z.string().optional(), message: z.string().max(2000).optional(), assignedTo: z.string().optional(), followUpDate: z.string().optional(), notes: z.string().max(2000).optional() });
export const loginForm = z.object({ email: z.email('Enter your email'), password: z.string().min(1, 'Enter your password') });
export const passwordRule = z.string().min(10, 'Use at least 10 characters').max(72).refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Include both letters and numbers');
export const changePasswordForm = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordRule, again: z.string() }).refine((v) => v.newPassword === v.again, { message: 'Passwords do not match', path: ['again'] });
export const resetForm = z.object({ newPassword: passwordRule, again: z.string() }).refine((v) => v.newPassword === v.again, { message: 'Passwords do not match', path: ['again'] });
export const userForm = z.object({ name, email: z.email('Enter a valid email'), phone: optPhone, role: z.string().min(1, 'Choose a role'), password: z.string().optional() });
