import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Alert } from 'react-native';
import { repositories } from '../../shared/api/repositories';
import { triggerScreenPopupNotification } from '../../shared/notifications/popupNotification';
import type { AuthSession, User } from '../../types';
import { registerUserInDb, type RegisterInput } from './authService';

interface AuthContextValue {
  session: AuthSession | null;
  currentUser: User | null;
  user: User | null;
  users: User[];
  isLoading: boolean;
  isSubmitting: boolean;
  refreshAuth: () => Promise<void>;
  switchAccount: (userId: string) => Promise<void>;
  switchUser: (userId: string) => Promise<void>;
  getUserById: (userId: string) => User | undefined;
  register: (input: RegisterInput) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const refreshAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const [userList, currentSession] = await Promise.all([
        repositories.auth.getUsers(),
        repositories.auth.getCurrentSession(),
      ]);
      setUsers(userList);
      setSession(currentSession);
      setCurrentUser(currentSession.user ?? userList[0] ?? null);
    } catch (err) {
      console.warn('[Auth] Gagal memuat sesi awal:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      repositories.auth.getUsers(),
      repositories.auth.getCurrentSession(),
    ])
      .then(([userList, currentSession]) => {
        if (!active) return;
        setUsers(userList);
        setSession(currentSession);
        setCurrentUser(currentSession.user ?? userList[0] ?? null);
      })
      .catch((err) => {
        if (!active) return;
        console.warn('[Auth] Gagal memuat sesi awal:', err);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const switchAccount = useCallback(async (userId: string) => {
    setIsSubmitting(true);
    try {
      const nextSession = await repositories.auth.switchAccount(userId);
      setSession(nextSession);
      setCurrentUser(nextSession.user ?? null);

      if (nextSession.user) {
        await triggerScreenPopupNotification(
          'Ganti Akun Berhasil',
          `Sekarang aktif sebagai ${nextSession.user.name}.`,
        );
      }
    } catch (err) {
      Alert.alert(
        'Gagal mengganti akun',
        err instanceof Error ? err.message : 'Coba lagi sebentar.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const getUserById = useCallback(
    (userId: string) => users.find((u) => u.id === userId),
    [users],
  );

  const register = useCallback(async (input: RegisterInput): Promise<User> => {
    setIsSubmitting(true);
    try {
      const createdUser = await registerUserInDb(input);
      const [userList, nextSession] = await Promise.all([
        repositories.auth.getUsers(),
        repositories.auth.switchAccount(createdUser.id),
      ]);
      setUsers(userList);
      setSession(nextSession);
      setCurrentUser(nextSession.user ?? createdUser);

      await triggerScreenPopupNotification(
        'Registrasi Berhasil',
        `Akun ${createdUser.name} siap digunakan.`,
      );

      return createdUser;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        currentUser,
        user: currentUser,
        users,
        isLoading,
        isSubmitting,
        refreshAuth,
        switchAccount,
        switchUser: switchAccount,
        getUserById,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
