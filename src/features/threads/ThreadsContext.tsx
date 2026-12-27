import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { repositories } from '../../shared/api/repositories';
import type { NewReplyInput, NewThreadInput, Thread } from '../../types';
import { useAuth } from '../auth/AuthContext';

interface ThreadsContextValue {
  threads: Thread[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getThread: (id: string) => Thread | undefined;
  createThread: (input: NewThreadInput) => Promise<Thread | null>;
  addReply: (threadId: string, input: NewReplyInput) => Promise<boolean>;
  toggleThreadLike: (threadId: string) => Promise<void>;
  toggleReplyLike: (threadId: string, replyId: string) => Promise<void>;
  selectOffer: (threadId: string, replyId: string) => Promise<boolean>;
  advanceProduction: (threadId: string, note?: string) => Promise<boolean>;
}

const ThreadsContext = createContext<ThreadsContextValue | null>(null);

export function ThreadsProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fail = useCallback((e: unknown) => {
    const message = e instanceof Error ? e.message : 'Coba lagi sebentar.';
    Alert.alert('Terjadi kesalahan', message);
  }, []);

  const loadThreads = useCallback(async () => {
    setError(null);
    const data = await repositories.threads.fetchThreads();
    setThreads(data);
  }, []);

  useEffect(() => {
    let active = true;
    repositories.threads
      .fetchThreads()
      .then((data) => {
        if (!active) return;
        setError(null);
        setThreads(data);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Gagal memuat utas.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const upsert = useCallback((updated: Thread) => {
    setThreads((prev) => {
      const exists = prev.some((t) => t.id === updated.id);
      return exists ? prev.map((t) => (t.id === updated.id ? updated : t)) : [updated, ...prev];
    });
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadThreads();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Gagal memuat ulang utas.';
      setError(msg);
      fail(e);
    } finally {
      setRefreshing(false);
    }
  }, [loadThreads, fail]);

  const value = useMemo<ThreadsContextValue>(
    () => ({
      threads,
      loading,
      refreshing,
      error,
      refresh,
      getThread: (id) => threads.find((t) => t.id === id),
      createThread: async (input) => {
        if (!currentUser) return null;
        try {
          const created = await repositories.threads.createThread(input, currentUser);
          upsert(created);
          return created;
        } catch (e) {
          fail(e);
          return null;
        }
      },
      addReply: async (threadId, input) => {
        if (!currentUser) return false;
        try {
          upsert(await repositories.threads.addReply(threadId, input, currentUser));
          return true;
        } catch (e) {
          fail(e);
          return false;
        }
      },
      toggleThreadLike: async (threadId) => {
        if (!currentUser?.id) return;
        try {
          upsert(await repositories.threads.toggleThreadLike(threadId, currentUser.id));
        } catch (e) {
          fail(e);
        }
      },
      toggleReplyLike: async (threadId, replyId) => {
        if (!currentUser?.id) return;
        try {
          upsert(await repositories.threads.toggleReplyLike(threadId, replyId, currentUser.id));
        } catch (e) {
          fail(e);
        }
      },
      selectOffer: async (threadId, replyId) => {
        if (!currentUser?.id) return false;
        try {
          upsert(await repositories.threads.selectOffer(threadId, replyId, currentUser.id));
          return true;
        } catch (e) {
          fail(e);
          return false;
        }
      },
      advanceProduction: async (threadId, note) => {
        if (!currentUser?.id) return false;
        try {
          upsert(await repositories.threads.advanceProduction(threadId, currentUser.id, note));
          return true;
        } catch (e) {
          fail(e);
          return false;
        }
      },
    }),
    [threads, loading, refreshing, error, refresh, currentUser, upsert, fail],
  );

  return <ThreadsContext.Provider value={value}>{children}</ThreadsContext.Provider>;
}

export function useThreads(): ThreadsContextValue {
  const ctx = useContext(ThreadsContext);
  if (!ctx) throw new Error('useThreads harus dipakai di dalam <ThreadsProvider>.');
  return ctx;
}
