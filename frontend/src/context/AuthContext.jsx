import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [broker, setBroker] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const saved = localStorage.getItem('broker');
    if (token && saved) {
      setBroker(JSON.parse(saved));
      api.get('/auth/me').then(res => {
        setBroker(res.data.broker);
        localStorage.setItem('broker', JSON.stringify(res.data.broker));
      }).catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('broker');
        setBroker(null);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('broker', JSON.stringify(res.data.broker));
    setBroker(res.data.broker);
  };

  const signup = async (data) => {
    const res = await api.post('/auth/signup', data);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('broker', JSON.stringify(res.data.broker));
    setBroker(res.data.broker);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('broker');
    setBroker(null);
  };

  return (
    <AuthContext.Provider value={{ broker, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
