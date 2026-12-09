import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [meta, setMeta] = useState(null);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMetaAndBanners = async () => {
    try {
      const [m, b] = await Promise.all([apiFetch('/api/meta'), apiFetch('/api/banners')]);
      setMeta(m);
      setBanners(b.items || []);
    } catch {
      // ignore initial meta error
    }
  };

  const refreshMe = async () => {
    if (!getToken()) {
      setUser(null);
      return null;
    }
    try {
      const res = await apiFetch('/api/auth/me');
      setUser(res.user);
      return res.user;
    } catch {
      setToken('');
      setUser(null);
      return null;
    }
  };

  useEffect(() => {
    (async () => {
      await Promise.all([loadMetaAndBanners(), refreshMe()]);
      setLoading(false);
    })();
  }, []);

  const login = async (email, password) => {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setToken('');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        meta,
        banners,
        loading,
        login,
        register,
        logout,
        refreshMe,
        reloadBanners: loadMetaAndBanners
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
