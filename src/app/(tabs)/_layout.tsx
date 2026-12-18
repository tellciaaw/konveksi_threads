import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors } from '../../shared/theme';

export default function TabLayout() {
  const { threads } = useThreads();
  const { currentUser } = useAuth();
  const { totalUnreadCount } = useChat();

  const activeOrders = threads.filter(
    (t) =>
      t.status === 'In Progress' &&
      t.production &&
      (t.author.id === currentUser.id || t.production.vendor.id === currentUser.id),
  ).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={23}
              color={typeof color === 'string' ? color : colors.text}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Pesan',
          tabBarBadge: totalUnreadCount > 0 ? totalUnreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent },
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'chatbubbles' : 'chatbubbles-outline'}
              size={23}
              color={typeof color === 'string' ? color : colors.text}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Buat',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'add-circle' : 'add-circle-outline'}
              size={27}
              color={typeof color === 'string' ? color : colors.text}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Pesanan',
          tabBarBadge: activeOrders > 0 ? activeOrders : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent },
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'receipt' : 'receipt-outline'}
              size={23}
              color={typeof color === 'string' ? color : colors.text}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={23}
              color={typeof color === 'string' ? color : colors.text}
            />
          ),
        }}
      />
    </Tabs>
  );
}
