import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, tokenStorage } from '../api';
import type { AuthUser, UserRole, LoginRequest } from '../api';

interface AuthContextType {
  user: AuthUser | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (req: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (allowed: UserRole | UserRole[]) => boolean;
  isAdmin: boolean;
  isOperatorOrAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => tokenStorage.getUser());
  const [isLoading, setIsLoading] = useState(true);

  // ── Session check on startup ───────────────────────────────────────────────
  useEffect(() => {
    const initAuth = async () => {
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await authApi.getMe();
        const role = (res.data.roles?.[0] as UserRole) || 'VIEWER';
        const updatedUser: AuthUser = {
          username: res.data.username,
          role,
        };
        setUser(updatedUser);
        tokenStorage.setUser(updatedUser);
      } catch (err) {
        console.warn('[Auth] Session check failed, attempting refresh or logout', err);
        const refreshToken = tokenStorage.getRefreshToken();
        if (refreshToken) {
          try {
            const refreshRes = await authApi.refresh(refreshToken);
            tokenStorage.setAccessToken(refreshRes.data.accessToken);
            if (refreshRes.data.refreshToken) {
              tokenStorage.setRefreshToken(refreshRes.data.refreshToken);
            }
            const role = refreshRes.data.role;
            const updatedUser: AuthUser = {
              username: refreshRes.data.username,
              role,
              userId: refreshRes.data.userId,
            };
            setUser(updatedUser);
            tokenStorage.setUser(updatedUser);
          } catch {
            tokenStorage.clear();
            setUser(null);
          }
        } else {
          tokenStorage.clear();
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Listen for auth expired events dispatched from Axios interceptor
    const handleAuthExpired = () => {
      setUser(null);
      tokenStorage.clear();
    };
    window.addEventListener('auditmesh_auth_expired', handleAuthExpired);
    return () => window.removeEventListener('auditmesh_auth_expired', handleAuthExpired);
  }, []);

  // ── Login ──────────────────────────────────────────────────────────────────
  const login = useCallback(async (req: LoginRequest) => {
    const response = await authApi.login(req);
    const data = response.data;

    tokenStorage.setAccessToken(data.accessToken);
    tokenStorage.setRefreshToken(data.refreshToken);

    const authUser: AuthUser = {
      username: data.username,
      role: data.role,
      userId: data.userId,
    };

    tokenStorage.setUser(authUser);
    setUser(authUser);
  }, []);

  // ── Logout ─────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // Ignore failure on server logout
      }
    }
    tokenStorage.clear();
    setUser(null);
  }, []);

  // ── Role Helpers ───────────────────────────────────────────────────────────
  const hasRole = useCallback((allowed: UserRole | UserRole[]) => {
    if (!user || !user.role) return false;
    const allowedList = Array.isArray(allowed) ? allowed : [allowed];
    return allowedList.includes(user.role);
  }, [user]);

  const isAdmin = user?.role === 'ADMIN';
  const isOperatorOrAdmin = user?.role === 'ADMIN' || user?.role === 'OPERATOR';

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasRole,
        isAdmin,
        isOperatorOrAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
