import { DEFAULT_USER_ID, USERS } from '../../data/mock';
import type { AuthRepository } from '../../shared/api/contracts';
import {
  getDatabase,
  memoryUsers,
  type MemoryUserRecord,
} from '../../shared/db/sqlite';
import type { AuthRoleInput, AuthSession, User, UserRole } from '../../types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: AuthRoleInput | string;
}

const AVATAR_PALETTE = ['#0A7C66', '#1565C0', '#7E57C2', '#EF6C00', '#D81B60', '#546E7A'];

const DEFAULT_SEED_USERS: MemoryUserRecord[] = USERS.map((u) => ({
  id: u.id,
  name: u.name,
  email: `${u.handle}@konveksi.local`,
  password: 'password123',
  role: u.role,
  created_at: '2026-01-01T00:00:00.000Z',
}));

function normalizeRole(role?: string): UserRole {
  return role === 'vendor' ? 'vendor' : 'client';
}

function buildHandle(name: string, email: string): string {
  const emailPrefix = email.split('@')[0] ?? '';
  const base = (emailPrefix || name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);
  return base || 'user';
}

function pickAvatarColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % AVATAR_PALETTE.length;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

function mapRecordToUser(row: MemoryUserRecord): User {
  const existingMock = USERS.find((u) => u.id === row.id);
  const role = normalizeRole(row.role);

  if (existingMock) {
    return { ...existingMock, name: row.name || existingMock.name, role };
  }

  return {
    id: row.id,
    name: row.name,
    handle: buildHandle(row.name, row.email),
    role,
    verified: false,
    avatarColor: pickAvatarColor(row.id),
    city: 'Indonesia',
    bio: role === 'vendor' ? 'Vendor konveksi terdaftar.' : 'Anggota ThreadKonveksi.',
  };
}

function ensureMemorySeedUsers(): void {
  for (const seed of DEFAULT_SEED_USERS) {
    if (!memoryUsers.some((u) => u.id === seed.id || u.email === seed.email)) {
      memoryUsers.push({ ...seed });
    }
  }
}

async function ensureSeedUsers(): Promise<void> {
  ensureMemorySeedUsers();
  try {
    const db = await getDatabase();
    if (!db) return;
    for (const seed of DEFAULT_SEED_USERS) {
      await db.runAsync(
        `INSERT OR IGNORE INTO users (id, name, email, password, role, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [seed.id, seed.name, seed.email, seed.password, seed.role, seed.created_at],
      );
    }
  } catch (err) {
    console.warn('[Auth] Gagal seed SQLite, menggunakan memori:', err);
  }
}

export async function getAllUsersFromDb(): Promise<User[]> {
  await ensureSeedUsers();
  try {
    const db = await getDatabase();
    if (db) {
      const rows = await db.getAllAsync<MemoryUserRecord>(
        `SELECT id, name, email, password, role, created_at FROM users ORDER BY created_at ASC`,
      );
      if (rows.length > 0) {
        return rows.map(mapRecordToUser);
      }
    }
  } catch (err) {
    console.warn('[Auth] Gagal membaca SQLite, menggunakan memori:', err);
  }

  return memoryUsers.map(mapRecordToUser);
}

export async function registerUserInDb(input: RegisterInput): Promise<User> {
  await ensureSeedUsers();

  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();
  const role = normalizeRole(input.role);
  const id = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const createdAt = new Date().toISOString();
  const record: MemoryUserRecord = {
    id,
    name: trimmedName,
    email: normalizedEmail,
    password: input.password,
    role,
    created_at: createdAt,
  };

  let savedToSqlite = false;
  try {
    const db = await getDatabase();
    if (db) {
      const existing = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM users WHERE email = ?`,
        [normalizedEmail],
      );
      if (existing) {
        throw new Error('Email sudah terdaftar. Silakan gunakan email lain.');
      }

      await db.runAsync(
        `INSERT INTO users (id, name, email, password, role, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, trimmedName, normalizedEmail, input.password, role, createdAt],
      );
      savedToSqlite = true;
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Email sudah terdaftar')) {
      throw err;
    }
    console.warn('[Auth] Gagal simpan user ke SQLite, fallback ke memori:', err);
  }

  if (!savedToSqlite) {
    if (memoryUsers.some((u) => u.email === normalizedEmail)) {
      throw new Error('Email sudah terdaftar. Silakan gunakan email lain.');
    }
    memoryUsers.push(record);
  } else if (!memoryUsers.some((u) => u.id === id)) {
    memoryUsers.push(record);
  }

  return mapRecordToUser(record);
}

function buildSession(user: User): AuthSession {
  return {
    userId: user.id,
    user,
    token: `local_token_${user.id}`,
    issuedAt: new Date().toISOString(),
  };
}

export function createMockAuthRepository(): AuthRepository {
  let activeUserId: string = DEFAULT_USER_ID;

  return {
    async getUsers(): Promise<User[]> {
      return getAllUsersFromDb();
    },

    async getCurrentSession(): Promise<AuthSession> {
      const users = await getAllUsersFromDb();
      const found = users.find((u) => u.id === activeUserId) ?? users[0];
      activeUserId = found.id;
      return buildSession(found);
    },

    async switchAccount(userId: string): Promise<AuthSession> {
      const users = await getAllUsersFromDb();
      const found = users.find((u) => u.id === userId);
      if (!found) {
        throw new Error(`Akun dengan ID "${userId}" tidak ditemukan.`);
      }
      activeUserId = found.id;
      return buildSession(found);
    },
  };
}
