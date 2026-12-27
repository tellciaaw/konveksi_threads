import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { User } from '../../types';

interface AvatarProps {
  user?: User | null;
  size?: number;
}

export function Avatar({ user, size = 40 }: AvatarProps) {
  const safeName = (user?.name ?? 'User').trim() || 'User';
  const initials = safeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: Math.max(11, Math.round(size * 0.38)) }]}>
        {initials || 'U'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
