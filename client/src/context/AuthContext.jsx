import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [aiConfig, setAiConfig] = useState({
    configured: false,
    defaultModel: 'gemini-2.5-flash',
    allowedModels: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']
  });
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('cip_token');
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest('/auth/me');
      setUser(res.data.user);
      setProfile(res.data.profile);
      if (res.data.aiConfig) setAiConfig(res.data.aiConfig);
    } catch {
      localStorage.removeItem('cip_token');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials
    });
    localStorage.setItem('cip_token', res.data.token);
    setUser(res.data.user);
    setProfile(res.data.profile);
    if (res.data.aiConfig) setAiConfig(res.data.aiConfig);
    return res.data;
  };

  const register = async (formData) => {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: formData
    });
    localStorage.setItem('cip_token', res.data.token);
    setUser(res.data.user);
    setProfile(res.data.profile);
    if (res.data.aiConfig) setAiConfig(res.data.aiConfig);
    return res.data;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on stateless logout
    }
    localStorage.removeItem('cip_token');
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (updates) => {
    const res = await apiRequest('/auth/me', {
      method: 'PATCH',
      body: updates
    });
    setUser(res.data.user);
    setProfile(res.data.profile);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        aiConfig,
        loading,
        login,
        register,
        logout,
        refreshMe,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
