export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'ERROR', public details: Record<string, any> = {}) { super(message); }
}
export type Meta = { page: number; limit: number; total: number; pages: number; [k: string]: any };
export type Res<T = any> = { data: T; message: string; meta: Meta };
// VITE_API_URL is the API's address when it runs on another host, e.g. https://api.example.com
const BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api/v1`;
/** A file from public/, wherever the app is served from. */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '');

export const qs = (p: Record<string, any> = {}) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)])).toString();
  return s ? `?${s}` : '';
};

async function send(method: string, url: string, body?: unknown): Promise<Response> {
  const form = body instanceof FormData;
  let r: Response;
  try {
    r = await fetch(BASE + url, { method, credentials: 'include', headers: { 'X-Requested-With': 'marrakesh-erp', ...(body && !form ? { 'Content-Type': 'application/json' } : {}) }, body: body ? (form ? body : JSON.stringify(body)) : undefined });
  } catch {
    throw new ApiError(0, method === 'GET' ? 'No connection. Check your internet and try again.' : 'No connection, so the server has not confirmed this. Check your internet and try again.', 'OFFLINE');
  }
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const e = new ApiError(r.status, j.message ?? 'Something went wrong', j.code, j.details ?? {});
    if (r.status === 401 && !url.startsWith('/auth/login')) window.dispatchEvent(new Event('erp:signed-out'));
    if (e.code === 'PASSWORD_CHANGE_REQUIRED') window.dispatchEvent(new Event('erp:refresh-user'));
    throw e;
  }
  return r;
}
const json = async (m: string, u: string, b?: unknown): Promise<Res> => (await send(m, u, b)).json();

export const api = {
  get: (u: string, p?: Record<string, any>) => json('GET', u + qs(p)),
  post: (u: string, b: unknown = {}) => json('POST', u, b),
  put: (u: string, b: unknown = {}) => json('PUT', u, b),
  patch: (u: string, b: unknown = {}) => json('PATCH', u, b),
  del: (u: string) => json('DELETE', u),
  blob: async (u: string, p?: Record<string, any>) => (await send('GET', u + qs(p))).blob(),
};
export async function download(url: string, name: string, p?: Record<string, any>) {
  const href = URL.createObjectURL(await api.blob(url, p));
  Object.assign(document.createElement('a'), { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}
export const fileUrl = (id?: string | null) => (id ? `${BASE}/files/${id}` : undefined);
