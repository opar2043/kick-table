import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import api, { setCachedToken, setOnUnauthorizedCallback } from '../lib/api';
import { getSession, saveSession, clearSession, User } from '../lib/session';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (name: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    setOnUnauthorizedCallback(() => {
      setUser(null);
      setToken(null);
      setCachedToken(null);
    });

    restoreSession();
  }, []);

  // Handle protected routing based on auth state
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!token && !inAuthGroup) {
      // Redirect to login if user is not authenticated and not in auth screens
      router.replace('/(auth)/login');
    } else if (token && inAuthGroup) {
      // Redirect to app home if authenticated and currently on auth screens
      router.replace('/(app)');
    }
  }, [token, isLoading, segments]);

  const restoreSession = async () => {
    try {
      const session = await getSession();
      if (session.token && session.user) {
        setCachedToken(session.token);
        // Verify with /auth/me
        try {
          const res = await api.get('/auth/me');
          if (res.data && res.data.user) {
            setUser(res.data.user);
            setToken(session.token);
            await saveSession(session.token, res.data.user);
          }
        } catch (e: any) {
          // If network error, use cached session; if 401, clearSession was called by interceptor
          if (!e.response || e.response.status !== 401) {
            setUser(session.user);
            setToken(session.token);
          }
        }
      }
    } catch (err) {
      console.error('Session restore error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: loggedInUser, token: authToken } = res.data;
      setUser(loggedInUser);
      setToken(authToken);
      setCachedToken(authToken);
      await saveSession(authToken, loggedInUser);
      return { success: true };
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Login failed. Please check credentials.';
      return { success: false, error: msg };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const res = await api.post('/auth/register', { name, email, password });
      const { user: registeredUser, token: authToken } = res.data;
      setUser(registeredUser);
      setToken(authToken);
      setCachedToken(authToken);
      await saveSession(authToken, registeredUser);
      return { success: true };
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Registration failed.';
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout').catch(() => {});
    } finally {
      setUser(null);
      setToken(null);
      setCachedToken(null);
      await clearSession();
    }
  };

  const updateUser = async (name: string) => {
    try {
      const res = await api.patch('/auth/me', { name });
      const updated = res.data.user;
      setUser(updated);
      if (token) {
        await saveSession(token, updated);
      }
      return { success: true };
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to update name.';
      return { success: false, error: msg };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
