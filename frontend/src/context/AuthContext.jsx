import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { apiBase } from '../config/wedding';
import { requestJson } from '../utils/request';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    requestJson(`${apiBase}/auth/me`, { signal: controller.signal }).then(result => setUser(result.user)).catch(() => {}).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const authenticate = useCallback(async (mode, username, password) => {
    const result = await requestJson(`${apiBase}/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    setUser(result.user);
    return result.user;
  }, []);
  const logout = useCallback(async () => {
    await requestJson(`${apiBase}/auth/logout`, { method: 'POST' });
    setUser(null);
  }, []);
  return <AuthContext.Provider value={{ user, loading, authenticate, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
export function RequireAuth({ children, admin = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="studio-state-page" role="status"><span className="spinner" /><p>로그인 상태를 확인하고 있어요.</p></div>;
  if (!user) return <Navigate to={`/register?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (admin && user.role !== 'admin') return <div className="studio-state-page"><h1>관리자 전용 화면입니다</h1><p>회원 계정으로는 이 페이지를 이용할 수 없어요.</p></div>;
  return children;
}
