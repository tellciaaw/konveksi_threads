import * as SQLite from 'expo-sqlite';

export interface MemoryUserRecord {
    id: string;
    name: string;
    email: string;
    password: string;
    role: string;
    created_at: string;
}

export interface MemoryNotificationRecord {
    id: string;
    title: string;
    body: string;
    is_read: number;
    created_at: string;
}

let dbInstance: SQLite.SQLiteDatabase | null = null;
let sqliteUnavailable = false;

export const memoryUsers: MemoryUserRecord[] = [];
export const memoryNotifications: MemoryNotificationRecord[] = [];

export function isUsingMemoryFallback(): boolean {
    return sqliteUnavailable || dbInstance === null;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase | null> {
    if (dbInstance) {
        return dbInstance;
    }
    if (sqliteUnavailable) {
        return null;
    }

    try {
        const db = await SQLite.openDatabaseAsync('konveksi_threads.db');
        try {
            await db.execAsync('PRAGMA journal_mode = WAL;');
        } catch {
            // Sebagian perangkat/Expo Go tidak mendukung WAL mode; lanjutkan dengan mode default.
        }
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
        dbInstance = db;
        return dbInstance;
    } catch (err) {
        sqliteUnavailable = true;
        console.warn('[SQLite] Fallback ke memori karena gagal membuka SQLite:', err);
        return null;
    }
}
