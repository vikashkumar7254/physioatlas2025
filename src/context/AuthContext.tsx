import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, NotificationItem } from '../types/index.js';
import { apiFetch } from '../utils/apiClient.js';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  adminSetupRequired: boolean;
  passcodeRequired: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string
  ) => Promise<{ success: boolean; error?: string }>;
  setupAdmin: (
    password: string,
    email?: string,
    name?: string,
    passcode?: string
  ) => Promise<{ success: boolean; error?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshSetupStatus: () => Promise<void>;
  notifications: NotificationItem[];
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [adminSetupRequired, setAdminSetupRequired] = useState<boolean>(false);
  const [passcodeRequired, setPasscodeRequired] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshSetupStatus = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/setup-status');
      if (res.ok) {
        const data = await res.json();
        setAdminSetupRequired(Boolean(data.adminSetupRequired));
        setPasscodeRequired(Boolean(data.passcodeRequired));
      }
    } catch {
      // ignore setup status check failures offline
    }
  }, []);

  useEffect(() => {
    async function initSession() {
      // Remove any legacy localStorage token left by prior versions
      try {
        localStorage.removeItem('pa_token');
      } catch {
        // ignore storage errors
      }

      try {
        const [meRes] = await Promise.all([apiFetch('/api/auth/me'), refreshSetupStatus()]);
        if (meRes.ok) {
          const data = await meRes.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    initSession();
  }, [refreshSetupStatus]);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch {
      // ignore transient error
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshNotifications();
    } else {
      setNotifications([]);
    }
  }, [user, refreshNotifications]);

  const login = async (email: string, password: string) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }

      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Registration failed' };
      }

      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const setupAdmin = async (
    password: string,
    email?: string,
    name?: string,
    passcode?: string
  ) => {
    try {
      const res = await apiFetch('/api/auth/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, email, name, passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Administrator setup failed' };
      }
      setUser(data.user);
      setAdminSetupRequired(false);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to update password' };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error' };
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // clear local state even if offline
    }
    setUser(null);
    setNotifications([]);
  };

  const markNotificationRead = async (id: string) => {
    if (!user) return;
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore error
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        adminSetupRequired,
        passcodeRequired,
        login,
        register,
        setupAdmin,
        changePassword,
        logout,
        refreshSetupStatus,
        notifications,
        refreshNotifications,
        markNotificationRead,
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
