import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { FieldValues, UseFormSetError } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError, type Res } from '@/services/api';

export function useGet<T = any>(url: string | null, params?: Record<string, any>, o: { refetchInterval?: number; staleTime?: number; keep?: boolean } = {}) {
  return useQuery<Res<T>, Error>({ queryKey: [url, params ?? {}], queryFn: () => api.get(url!, params), enabled: !!url, placeholderData: o.keep === false ? undefined : keepPreviousData, refetchInterval: o.refetchInterval, staleTime: o.staleTime });
}

type Opt<V> = { done?: (r: Res, v: V) => void; quiet?: boolean; onError?: (e: ApiError, v: V) => boolean | void };
/** Every successful write refreshes all loaded data, because customer, visit, bill and points records move together. */
export function useSave<V = any>(fn: (v: V) => Promise<Res>, o: Opt<V> = {}) {
  const qc = useQueryClient();
  return useMutation<Res, ApiError, V>({
    mutationFn: fn,
    onSuccess: (r, v) => { if (!o.quiet) toast.success(r.message); void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' || false }); o.done?.(r, v); },
    onError: (e, v) => { if (!o.onError?.(e, v)) toast.error(e.message); },
  });
}
/** Puts server messages next to their fields. Returns true when at least one field was marked. */
export function fieldErrors<T extends FieldValues>(e: ApiError, setError: UseFormSetError<T>, known: string[]) {
  let hit = false;
  for (const [k, v] of Object.entries(e.details ?? {})) if (known.includes(k) && Array.isArray(v)) { setError(k as any, { message: v[0] }); hit = true; }
  return hit;
}
export function useDebounced<T>(v: T, ms = 300) {
  const [d, set] = useState(v);
  useEffect(() => { const t = setTimeout(() => set(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}
/** List page state: page, search, sort and filters. Any filter change returns to page 1. */
export function useListState<F extends Record<string, any>>(initial: F) {
  const [s, set] = useState({ page: 1, q: '', sort: '', order: '' as '' | 'asc' | 'desc', ...initial });
  const q = useDebounced(s.q);
  return {
    s, params: { ...s, q },
    set: (p: Partial<typeof s>) => set((x) => ({ ...x, page: 1, ...p })),
    toggleSort: (k: string) => set((x) => ({ ...x, page: 1, sort: k, order: x.sort === k && x.order === 'asc' ? 'desc' : 'asc' })),
  };
}
export function useOnline() {
  const [on, set] = useState(navigator.onLine);
  useEffect(() => { const a = () => set(true); const b = () => set(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b); }; }, []);
  return on;
}
export function useMedia(q: string) {
  const [m, set] = useState(() => window.matchMedia?.(q).matches ?? false);
  useEffect(() => { const l = window.matchMedia(q); const f = () => set(l.matches); f(); l.addEventListener('change', f); return () => l.removeEventListener('change', f); }, [q]);
  return m;
}
