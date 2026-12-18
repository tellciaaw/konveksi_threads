import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { DEFAULT_USER_ID, USERS } from '../../data/mock';
import { repositories } from '../../shared/api/repositories';
import type { AuthSession, User } from '../../types';

interface AuthContextValue {
  users: User[];
  currentUser: User;
  session: AuthSession;
  switchUser: (userId: string) => Promise<void>;
  getUserById: (userId: string) => User | undefined;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(USERS);
  const [session, setSession] = useState<AuthSession>({
    userId: DEFAULT_USER_ID,
    token: `mock_tok_${DEFAULT_USER_ID}`,
    issuedAt: new Date().toISOString(),
  });

  useEffect(() => {
    let active = true;
    Promise.all([repositories.auth.getUsers(), repositories.auth.getCurrentSession()])
      .then(([loadedUsers, loadedSession]) => {
        if (!active) return;
        setUsers(loadedUsers);
        setSession(loadedSession);
      })
      .catch(() => {
        // Fallback ke default mock bila inisialisasi tertunda
      });
    return () => {
      active = false;
    };
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.id === session.userId) ?? users[0],
    [users, session.userId],
  );

  const switchUser = useCallback(async (userId: string) => {
    try {
      const next = await repositories.auth.switchAccount(userId);
      setSession(next);
    } catch (e) {
      Alert.alert('Gagal mengganti akun', e instanceof Error ? e.message : 'Coba lagi.');
    }
  }, []);

  const getUserById = useCallback(
    (userId: string) => users.find((u) => u.id === userId),
    [users],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ users, currentUser, session, switchUser, getUserById }),
    [users, currentUser, session, switchUser, getUserById],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>.');
  return ctx;
}
