import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { get, post } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('edunest_token'));

  // Restore the session on page load.
  useEffect(() => {
    if (!localStorage.getItem('edunest_token')) return;
    get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('edunest_token'))
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('edunest_token', data.token);
    setUser(data.user);
    return data.user;
  };
  const login = useCallback(async (email, password) => saveSession((await post('/auth/login', { email, password })).data), []);
  const register = useCallback(async (form) => saveSession((await post('/auth/register', form)).data), []);
  const logout = useCallback(() => {
    localStorage.removeItem('edunest_token');
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthContext.Provider>;
}
