import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useAuth } from '../features/auth/AuthContext';
import { isUsingMemoryFallback } from '../shared/db/sqlite';
import type { AuthRoleInput } from '../types/auth';

export default function RegisterScreen() {
    const router = useRouter();
    const { register, isSubmitting } = useAuth();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<AuthRoleInput>('customer');

    const handleSubmit = async () => {
        if (!name.trim() || !email.trim() || password.length < 6) {
            Alert.alert(
                'Data Belum Lengkap',
                'Isi nama, email valid, dan password minimal 6 karakter.'
            );
            return;
        }

        try {
            await register({
                name,
                email,
                password,
                role,
            });
            const storageNote = isUsingMemoryFallback()
                ? 'Akun berhasil didaftarkan (mode memori lokal).'
                : 'Akun berhasil didaftarkan ke SQLite.';
            Alert.alert('Sukses', storageNote, [
                {
                    text: 'Lanjut',
                    onPress: () => router.replace('/(tabs)'),
                },
            ]);
        } catch (error) {
            const message =
                error instanceof Error ? error.message : 'Gagal mendaftarkan akun.';
            Alert.alert('Registrasi Gagal', message);
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.title}>Daftar Akun</Text>
            <Text style={styles.subtitle}>
                Buat akun baru untuk memesan konveksi atau membuka lapak vendor.
            </Text>

            <Text style={styles.label}>Nama Lengkap / Usaha</Text>
            <TextInput
                style={styles.input}
                placeholder="Contoh: Yoga Konveksi"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
                style={styles.input}
                placeholder="nama@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />

            <Text style={styles.label}>Password (min. 6 karakter)</Text>
            <TextInput
                style={styles.input}
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            <Text style={styles.label}>Peran Akun</Text>
            <View style={styles.roleRow}>
                <Pressable
                    style={[styles.roleButton, role === 'customer' && styles.roleActive]}
                    onPress={() => setRole('customer')}
                >
                    <Text
                        style={[
                            styles.roleText,
                            role === 'customer' && styles.roleTextActive,
                        ]}
                    >
                        Pemesan (Customer)
                    </Text>
                </Pressable>

                <Pressable
                    style={[styles.roleButton, role === 'vendor' && styles.roleActive]}
                    onPress={() => setRole('vendor')}
                >
                    <Text
                        style={[
                            styles.roleText,
                            role === 'vendor' && styles.roleTextActive,
                        ]}
                    >
                        Vendor Konveksi
                    </Text>
                </Pressable>
            </View>

            <Pressable
                style={[styles.submitButton, isSubmitting && styles.disabled]}
                onPress={handleSubmit}
                disabled={isSubmitting}
            >
                {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                ) : (
                    <Text style={styles.submitText}>Register Sekarang</Text>
                )}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 20,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 6,
        color: '#111827',
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 20,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 6,
    },
    input: {
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        marginBottom: 14,
        color: '#111827',
    },
    roleRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 20,
    },
    roleButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        alignItems: 'center',
    },
    roleActive: {
        backgroundColor: '#111827',
        borderColor: '#111827',
    },
    roleText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
    },
    roleTextActive: {
        color: '#FFFFFF',
    },
    submitButton: {
        backgroundColor: '#111827',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    disabled: {
        opacity: 0.6,
    },
    submitText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
});
