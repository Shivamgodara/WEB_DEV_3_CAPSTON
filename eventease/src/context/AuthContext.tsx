import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setInMemoryAuthToken } from '../services/api';
import type { AuthUser, DatabaseStatus } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'participant' | 'organizer';
  phone?: string;
  organizationName?: string;
  city?: string;
}

interface BootstrapAdminPayload {
  name: string;
  email: string;
  password: string;
  setupKey?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  dbStatus: DatabaseStatus | null;
  refreshHealth: () => Promise<void>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  bootstrapAdmin: (payload: BootstrapAdminPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const { data } = await api.get<{ database: DatabaseStatus }>('/health');
      setDbStatus(data.database);
    } catch {
      setDbStatus({
        connected: false,
        configured: false,
        attempted: true,
        error: 'Unable to reach EventEase API server.',
      });
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get<{ user: AuthUser }>('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: healthData } = await api.get<{ database: DatabaseStatus }>('/health');
        if (!mounted) return;
        setDbStatus(healthData.database);

        if (healthData.database.connected) {
          try {
            const { data: meData } = await api.get<{ user: AuthUser }>('/auth/me');
            if (mounted) setUser(meData.user);
          } catch {
            if (mounted) setUser(null);
          }
        }
      } catch {
        if (mounted) {
          setDbStatus({
            connected: false,
            configured: false,
            attempted: true,
            error: 'Unable to reach EventEase API server.',
          });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await api.post<{ token: string; user: AuthUser }>('/auth/login', {
      email,
      password,
    });
    setInMemoryAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: RegisterPayload): Promise<AuthUser> => {
    const { data } = await api.post<{ token: string; user: AuthUser }>('/auth/register', payload);
    setInMemoryAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const bootstrapAdmin = async (payload: BootstrapAdminPayload): Promise<AuthUser> => {
    const { data } = await api.post<{ token: string; user: AuthUser }>(
      '/auth/bootstrap-admin',
      payload
    );
    setInMemoryAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      setInMemoryAuthToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbStatus,
        refreshHealth,
        refreshUser,
        login,
        register,
        bootstrapAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
