import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, DemoUser } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  demoUsers: DemoUser[];
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  switchUser: (userId: number) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('bizflow_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [demoUsers, setDemoUsers] = useState<DemoUser[]>([]);

  const fetchDemoUsers = async () => {
    try {
      const res = await authApi.getDemoUsers();
      setDemoUsers(res.data);
    } catch (err) {
      console.error('Error fetching demo users', err);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await authApi.getMe();
      setUser(res.data);
    } catch (err) {
      console.error('Error loading current user', err);
      // If error, check if demo users exist and auto-switch to Super Admin for smooth prototyping
      if (demoUsers.length > 0) {
        await switchUser(demoUsers[0].id);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDemoUsers();
  }, []);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else if (demoUsers.length > 0) {
      // Auto-login as Super Admin on first launch for preview ease
      switchUser(demoUsers[0].id);
    } else {
      setIsLoading(false);
    }
  }, [token, demoUsers.length]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login({ email, password });
      const { access_token, user: loggedUser } = res.data;
      localStorage.setItem('bizflow_token', access_token);
      setToken(access_token);
      setUser(loggedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const switchUser = async (userId: number) => {
    setIsLoading(true);
    try {
      const res = await authApi.switchDemoUser(userId);
      const { access_token, user: switchedUser } = res.data;
      localStorage.setItem('bizflow_token', access_token);
      setToken(access_token);
      setUser(switchedUser);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('bizflow_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        demoUsers,
        login,
        logout,
        switchUser,
        refreshUser,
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
