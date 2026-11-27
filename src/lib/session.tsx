import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { api, type Business } from './api';

interface Ctx {
  session: Session | null;
  ready: boolean;
  businesses: Business[];
  business: Business | null;
  loadingBusinesses: boolean;
  pick: (id: string) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionCtx = createContext<Ctx | null>(null);
const PICK = 'tm.business';

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<string | null>(() => {
    try {
      return localStorage.getItem(PICK);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id ?? null;
  const q = useQuery({ queryKey: ['my-businesses', uid], queryFn: api.myBusinesses, enabled: Boolean(uid) });
  const businesses = useMemo(() => q.data ?? [], [q.data]);
  const business = businesses.find((b) => b.id === picked) ?? businesses[0] ?? null;

  const pick = useCallback((id: string) => {
    setPicked(id);
    try {
      localStorage.setItem(PICK, id);
    } catch {
      /* private mode */
    }
  }, []);

  const value: Ctx = {
    session,
    ready,
    businesses,
    business,
    loadingBusinesses: Boolean(uid) && q.isLoading,
    pick,
    refresh: async () => {
      await qc.invalidateQueries({ queryKey: ['my-businesses'] });
    },
    signOut: async () => {
      await supabase.auth.signOut();
      qc.clear();
    },
  };
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('useSession outside provider');
  return c;
}
