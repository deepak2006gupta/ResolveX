import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { createSocket } from '../services/socket.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('resolvex-user')); } catch { return null; } });
  const [token, setToken] = useState(() => localStorage.getItem('resolvex-token'));
  const [socket, setSocket] = useState(null);
  const [booting, setBooting] = useState(Boolean(localStorage.getItem('resolvex-token')));

  const logout = useCallback(() => {
    setToken(null); setUser(null); setSocket(null);
    localStorage.removeItem('resolvex-token'); localStorage.removeItem('resolvex-user');
  }, []);

  useEffect(() => {
    const unauthorized = () => logout();
    window.addEventListener('resolvex:unauthorized', unauthorized);
    return () => window.removeEventListener('resolvex:unauthorized', unauthorized);
  }, [logout]);

  useEffect(() => {
    if (!token) { setBooting(false); return undefined; }
    let cancelled = false;
    setBooting(true);
    api.get('/auth/me').then(({ data }) => {
      if (!cancelled) { setUser(data.user); localStorage.setItem('resolvex-user', JSON.stringify(data.user)); }
    }).catch(logout).finally(() => { if (!cancelled) setBooting(false); });
    const connection = createSocket(token);
    setSocket(connection);
    connection.on('connect_error', (error) => { if (/invalid|authentication/i.test(error.message)) logout(); });
    return () => { cancelled = true; connection.disconnect(); setSocket(null); };
  }, [token, logout]);

  const acceptSession = useCallback(({ token: nextToken, user: nextUser }) => {
    localStorage.setItem('resolvex-token', nextToken); localStorage.setItem('resolvex-user', JSON.stringify(nextUser));
    setToken(nextToken); setUser(nextUser);
  }, []);

  const value = useMemo(() => ({ user, token, socket, booting, logout, acceptSession }), [user, token, socket, booting, logout, acceptSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
