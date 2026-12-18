import React from 'react';
import { Text, View } from 'react-native';
import type { User } from '../../types';

export function Avatar({ user, size = 40 }: { user: User; size?: number }) {
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        // Vendor memakai kotak membulat agar mudah dibedakan dari pengguna.
        borderRadius: user.role === 'vendor' ? size * 0.3 : size / 2,
        backgroundColor: user.avatarColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}
