import React, { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

const DEFAULT_DEMO_USERS = {
  'admin@shopsphere.com': {
    id: 1,
    fullName: 'ShopSphere Admin',
    email: 'admin@shopsphere.com',
    password: 'admin123',
    phone: '+1-555-0100',
    address: '100 Commerce Blvd, San Francisco, CA',
    role: 'ROLE_ADMIN',
  },
  'john@shopsphere.com': {
    id: 2,
    fullName: 'John Doe',
    email: 'john@shopsphere.com',
    password: 'password123',
    phone: '+1-555-0199',
    address: '42 Market Street, Austin, TX',
    role: 'ROLE_USER',
  },
};

function getStoredDemoUsers() {
  try {
    const saved = localStorage.getItem('shopsphere_demo_users');
    if (!saved) return { ...DEFAULT_DEMO_USERS };
    const parsed = JSON.parse(saved);
    return { ...parsed, ...DEFAULT_DEMO_USERS };
  } catch {
    return { ...DEFAULT_DEMO_USERS };
  }
}

function sanitizeUser(userObj) {
  const { password, ...safeUser } = userObj;
  return safeUser;
}

function isShopSphereBackendError(err) {
  const data = err?.response?.data;
  return Boolean(
    data &&
      typeof data === 'object' &&
      'timestamp' in data &&
      'status' in data &&
      'message' in data
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('shopsphere_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [demoMode, setDemoMode] = useState(() => {
    return localStorage.getItem('shopsphere_demo_mode') === 'true';
  });

  const toggleDemoMode = (enabled) => {
    setDemoMode(enabled);
    localStorage.setItem('shopsphere_demo_mode', String(enabled));
  };

  const persistSession = (token, userData) => {
    const safeUser = sanitizeUser(userData);
    localStorage.setItem('shopsphere_token', token);
    localStorage.setItem('shopsphere_user', JSON.stringify(safeUser));
    setUser(safeUser);
    return safeUser;
  };

  const loginLocally = (email, password) => {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const users = getStoredDemoUsers();
    const matched = users[normalizedEmail];
    if (!matched || matched.password !== password) {
      throw new Error('Invalid email or password.');
    }
    return persistSession('local-session-token', matched);
  };

  const registerLocally = (payload) => {
    const normalizedEmail = (payload.email || '').trim().toLowerCase();
    const users = getStoredDemoUsers();
    if (users[normalizedEmail]) {
      throw new Error('An account with this email already exists.');
    }
    const newUser = {
      id: Date.now(),
      fullName: (payload.fullName || '').trim(),
      email: normalizedEmail,
      password: payload.password,
      phone: payload.phone || '',
      address: payload.address || '',
      role: 'ROLE_USER',
    };
    users[normalizedEmail] = newUser;
    localStorage.setItem('shopsphere_demo_users', JSON.stringify(users));
    return persistSession('local-session-token', newUser);
  };

  const login = async (email, password) => {
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (demoMode) {
      return loginLocally(normalizedEmail, password);
    }

    try {
      const { data } = await axiosClient.post('/api/users/login', {
        email: normalizedEmail,
        password,
      });
      if (!data?.token || !data?.user) {
        toggleDemoMode(true);
        return loginLocally(normalizedEmail, password);
      }
      return persistSession(data.token, data.user);
    } catch (err) {
      if (!isShopSphereBackendError(err)) {
        toggleDemoMode(true);
        return loginLocally(normalizedEmail, password);
      }
      throw new Error(err.response?.data?.message || 'Invalid email or password.');
    }
  };

  const register = async (payload) => {
    const normalizedPayload = {
      ...payload,
      fullName: (payload.fullName || '').trim(),
      email: (payload.email || '').trim().toLowerCase(),
    };

    if (demoMode) {
      return registerLocally(normalizedPayload);
    }

    try {
      const { data } = await axiosClient.post('/api/users/register', normalizedPayload);
      if (!data?.token || !data?.user) {
        toggleDemoMode(true);
        return registerLocally(normalizedPayload);
      }
      return persistSession(data.token, data.user);
    } catch (err) {
      if (!isShopSphereBackendError(err)) {
        toggleDemoMode(true);
        return registerLocally(normalizedPayload);
      }
      throw new Error(err.response?.data?.message || 'Registration failed.');
    }
  };

  const logout = () => {
    localStorage.removeItem('shopsphere_token');
    localStorage.removeItem('shopsphere_user');
    setUser(null);
  };

  const isAdmin = user?.role === 'ROLE_ADMIN';

  return (
    <AuthContext.Provider value={{ user, isAdmin, demoMode, toggleDemoMode, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
