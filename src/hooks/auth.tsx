import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { api, ApiError } from '@/services/api';

export type User = { id: string; name: string; email: string; role: string; permissions: string[]; isSuper: boolean; mustChangePassword: boolean; staff: { _id: string; name: string } | null; app: any };
type Ctx = { user: User | null; loading: boolean; error: Error | null; can: (...p: string[]) => boolean; refresh: () => Promise<unknown>; setUser: (u: User | null) => void };
const C = createContext<Ctx>(null as any);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['me'], staleTime: 60_000, refetchOnWindowFocus: true, retry: (n, e) => !(e instanceof ApiError && (e.status === 401 || e.code === 'OFFLINE')) && n < 2,
    queryFn: async () => { try { return (await api.get('/auth/me')).data as User; } catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; } },
  });
  const setUser = (u: User | null) => { if (!u) qc.clear(); qc.setQueryData(['me'], u); };
  useEffect(() => {
    const out = () => { qc.removeQueries({ predicate: (x) => x.queryKey[0] !== 'me' }); qc.setQueryData(['me'], null); };
    const again = () => void qc.invalidateQueries({ queryKey: ['me'] });
    window.addEventListener('erp:signed-out', out); window.addEventListener('erp:refresh-user', again);
    return () => { window.removeEventListener('erp:signed-out', out); window.removeEventListener('erp:refresh-user', again); };
  }, [qc]);
  const user = q.data ?? null;
  const can = (...p: string[]) => !!user && (user.isSuper || p.some((x) => user.permissions.includes(x)));
  return <C.Provider value={{ user, loading: q.isPending, error: q.error, can, refresh: () => q.refetch(), setUser }}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);
export const useCan = () => useAuth().can;
/** Render children only with a permission. The server checks again regardless. */
export const Can = ({ p, children }: { p: string | string[]; children: ReactNode }) => (useAuth().can(...[p].flat()) ? <>{children}</> : null);
