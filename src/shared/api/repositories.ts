import { createMockAuthRepository } from '../../features/auth/authService';
import { createMockChatRepository } from '../../features/chat/chatService';
import { createMockThreadRepository } from '../../features/threads/threadsService';
import { createMockVendorRepository } from '../../features/vendors/vendorsService';
import { appEnv } from '../config/env';
import type {
  AuthRepository,
  ChatRepository,
  ThreadRepository,
  VendorRepository,
} from './contracts';

export interface AppRepositories {
  auth: AuthRepository;
  threads: ThreadRepository;
  vendors: VendorRepository;
  chat: ChatRepository;
}

/**
 * Factory terpusat untuk lapisan data.
 * Saat EXPO_PUBLIC_API_ADAPTER=remote diaktifkan di masa depan,
 * cukup tukar adapter mock di sini dengan implementasi REST/WebSocket.
 */
export function createRepositories(): AppRepositories {
  if (appEnv.apiAdapter === 'remote') {
    // Fallback aman ke mock jika endpoint remote belum diimplementasikan penuh,
    // sehingga aplikasi tetap dapat diuji di Expo Go tanpa crash.
    console.warn(
      `[ThreadKonveksi] EXPO_PUBLIC_API_ADAPTER=remote (${appEnv.apiBaseUrl}) belum terhubung; menggunakan local adapter.`,
    );
  }

  return {
    auth: createMockAuthRepository(),
    threads: createMockThreadRepository(appEnv.mockLatencyMs),
    vendors: createMockVendorRepository(),
    chat: createMockChatRepository({
      latencyMs: appEnv.mockLatencyMs,
      maxAttachmentBytes: appEnv.maxAttachmentBytes,
      simulateRealtimeReplies: true,
    }),
  };
}

export const repositories: AppRepositories = createRepositories();
