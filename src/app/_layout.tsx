import React from 'react';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../features/auth/AuthContext';
import { ChatProvider } from '../features/chat/ChatContext';
import { ThreadsProvider } from '../features/threads/ThreadsContext';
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

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <AuthProvider>
          <ThreadsProvider>
            <ChatProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.bg },
                }}
              >
                <Stack.Screen name="(tabs)" />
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
            </ChatProvider>
          </ThreadsProvider>
        </AuthProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
