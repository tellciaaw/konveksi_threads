import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { getDatabase, memoryNotifications } from '../db/sqlite';

const CHANNEL_ID = 'konveksi-alerts';
let handlerConfigured = false;

function ensureNotificationHandler(): void {
    if (handlerConfigured) return;
    handlerConfigured = true;

    try {
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });
    } catch {
        // Abaikan jika tidak didukung di environment saat ini
    }
}

export async function initPopupNotifications(): Promise<boolean> {
    ensureNotificationHandler();

    try {
        if (Platform.OS === 'android' && Constants.appOwnership !== 'expo') {
            await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
                name: 'Notifikasi Konveksi Threads',
                importance: AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            });
        }

        const current = await Notifications.getPermissionsAsync();
        if (current.status === 'granted') {
            return true;
        }

        const requested = await Notifications.requestPermissionsAsync();
        return requested.status === 'granted';
    } catch (err) {
        console.warn('[Notifications] Inisialisasi dilewati:', err);
        return false;
    }
}

export async function triggerScreenPopupNotification(
    title: string,
    body: string,
): Promise<void> {
    const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const createdAt = new Date().toISOString();

    try {
        const db = await getDatabase();
        if (db) {
            await db.runAsync(
                `INSERT INTO notifications (id, title, body, is_read, created_at) VALUES (?, ?, ?, 0, ?)`,
                [id, title, body, createdAt],
            );
        } else {
            memoryNotifications.unshift({ id, title, body, is_read: 0, created_at: createdAt });
        }
    } catch {
        memoryNotifications.unshift({ id, title, body, is_read: 0, created_at: createdAt });
    }

    try {
        ensureNotificationHandler();
        await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                sound: true,
            },
            trigger: null,
        });
    } catch (err) {
        console.warn('[Notifications] Gagal menampilkan pop-up lokal:', err);
    }
}
