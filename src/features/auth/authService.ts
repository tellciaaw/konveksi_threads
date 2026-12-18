import { DEFAULT_USER_ID, USERS } from '../../data/mock';
import type { AuthRepository } from '../../shared/api/contracts';
import type { AuthSession, User } from '../../types';

export function createMockAuthRepository(): AuthRepository {
  let currentUserId = DEFAULT_USER_ID;

  const buildSession = (userId: string): AuthSession => ({
    userId,
    token: `mock_tok_${userId}`,
    issuedAt: new Date().toISOString(),
  });

  return {
    async getUsers(): Promise<User[]> {
      return USERS.map((u) => ({ ...u }));
    },

    async getCurrentSession(): Promise<AuthSession> {
      return buildSession(currentUserId);
    },

    async switchAccount(userId: string): Promise<AuthSession> {
      const target = USERS.find((u) => u.id === userId);
      if (!target) {
        throw new Error('Akun tidak ditemukan.');
      }
      currentUserId = target.id;
      return buildSession(currentUserId);
    },
  };
}
