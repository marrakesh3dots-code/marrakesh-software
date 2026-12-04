import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { api, ApiError, session } from '@/services/api';

export type User = { id: string; name: string; email: string; role: string; permissions: string[]; isSuper: boolean; mustChangePassword: boolean; staff: { _id: string; name: string } | null; app: any };
type Ctx = { user: User | null; loading: boolean; error: Error | null; can: (...p: string[]) => boolean; refresh: () => Promise<unknown>; setUser: (u: User | null) => void };
const C = createContext<Ctx>(null as any);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['me'], staleTime: 60_000, refetchOnWindowFocus: true, retry: (n, e) => !(e instanceof ApiError && (e.status === 401 || e.code === 'OFFLINE')) && n < 2,
    queryFn: async () => { try { return (await api.get('/auth/me')).data as User; } catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; } },
  });
  // Signing out keeps the ['me'] query in the cache and sets it to null. Clearing the whole cache instead would detach the
  // mounted query, which kept showing the old user (and its pages kept refetching) after sign-out.
  const signOut = () => { session.set(null); void qc.cancelQueries(); qc.removeQueries({ predicate: (x) => x.queryKey[0] !== 'me' }); qc.setQueryData(['me'], null); };
  const setUser = (u: (User & { token?: string }) | null) => {
    if (!u) return signOut();
    const { token, ...user } = u;
    if (token) session.set(token);
    qc.setQueryData(['me'], user);
  };
  useEffect(() => {
    const out = signOut;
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
