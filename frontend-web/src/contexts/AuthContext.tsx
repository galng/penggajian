import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import api, { setMemoryToken, getMemoryToken } from '../services/api';
import { User, AuthContextType } from '../types';

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getMemoryToken());
  const [loading, setLoading] = useState(true);
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);

  const loadUser = useCallback(async () => {
    const t = getMemoryToken();
    if (!t) { setLoading(false); return; }
    try {
      const res = await api.get('/me');
      const data = res.data.data || res.data;
      const u = data.user || data;
      if (data.role_permissions) u.role_permissions = data.role_permissions;
      setUser(u);
      setToken(t);
    } catch {
      setMemoryToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  const login = useCallback(async (email: string, password: string) => {
    const fingerprint = (() => {
      try {
        const ua = navigator.userAgent;
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return btoa(`${ua}|${tz}`).slice(0, 64);
      } catch { return undefined; }
    })();
    const res = await api.post('/login', { email, password, device_fingerprint: fingerprint, device_name: navigator.userAgent.slice(0,100) });
    if (res.data?.requires_mfa) {
      setRequiresMfa(true);
      setTempToken(res.data.temp_token);
      setMemoryToken(res.data.temp_token);
      setToken(res.data.temp_token);
      return;
    }
    const data = res.data.data || res.data;
    const t: string = data.token || data.access_token;
    setMemoryToken(t);
    setToken(t);
    const u = data.user || data;
    if (data.role_permissions) u.role_permissions = data.role_permissions;
    setUser(u);
    setRequiresMfa(false);
    setTempToken(null);
  }, []);

  const verifyMfa = useCallback(async (code: string) => {
    const res = await api.post('/2fa/verify', { code });
    const data = res.data.data || res.data;
    const t: string = data.token || data.access_token;
    setMemoryToken(t);
    setToken(t);
    const u = data.user || data;
    if (data.role_permissions) u.role_permissions = data.role_permissions;
    setUser(u);
    setRequiresMfa(false);
    setTempToken(null);
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/logout'); } catch {}
    setMemoryToken(null);
    setToken(null);
    setUser(null);
    setRequiresMfa(false);
    setTempToken(null);
  }, []);

  // extend value with mfa helpers (cast via any)
  const value: any = { user, token, loading, login, logout, requiresMfa, tempToken, verifyMfa, setRequiresMfa };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType & { requiresMfa?: boolean; tempToken?: string | null; verifyMfa?: (code:string)=>Promise<void> } {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx as any;
}

export default AuthContext;
