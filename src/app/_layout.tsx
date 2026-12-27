import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { ChatProvider } from '../features/chat/ChatContext';
import { ThreadsProvider } from '../features/threads/ThreadsContext';
import { getDatabase } from '../shared/db/sqlite';
import { initPopupNotifications } from '../shared/notifications/popupNotification';
import { colors } from '../shared/theme';
import { ErrorBoundary as AppErrorBoundary, ErrorFallbackView } from '../shared/ui';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <ErrorFallbackView
        title="Aplikasi mengalami kendala"
        message={error.message}
        onRetry={retry}
      />
    </SafeAreaProvider>
  );
}

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

function AppProviders({ children }: { children: React.ReactNode }) {
  const { currentUser, isLoading } = useAuth();

  if (isLoading || !currentUser) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ThreadsProvider>
      <ChatProvider>{children}</ChatProvider>
    </ThreadsProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void (async () => {
      try {
        await getDatabase();
      } catch (err) {
        console.warn('[SQLite] Gagal inisialisasi di RootLayout:', err);
      }
      try {
        await initPopupNotifications();
      } catch (err) {
        console.warn('[Notifications] Gagal inisialisasi di RootLayout:', err);
      }
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <AuthProvider>
          <AppProviders>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="register"
                options={{ headerShown: true, title: 'Daftar Akun' }}
              />
              <Stack.Screen name="thread/[id]" />
              <Stack.Screen name="order/[id]" />
              <Stack.Screen name="vendor/[id]" />
              <Stack.Screen name="chat/[conversationId]" />
              <Stack.Screen
                name="chat/new-private"
                options={{ presentation: 'modal' }}
              />
              <Stack.Screen
                name="chat/room-settings/[conversationId]"
                options={{ presentation: 'modal' }}
              />
              <Stack.Screen
                name="chat/share-thread"
                options={{ presentation: 'modal' }}
              />
            </Stack>
            <StatusBar style="dark" />
          </AppProviders>
        </AuthProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
