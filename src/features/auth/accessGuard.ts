import type { Conversation, UserBlockRecord } from '../../types';

export class AccessDeniedError extends Error {
  constructor(message = 'Akses ditolak: Anda tidak memiliki izin untuk percakapan ini.') {
    super(message);
    this.name = 'AccessDeniedError';
  }
}

export function assertAuthenticated(actorId: string): void {
  if (!actorId || !actorId.trim()) {
    throw new AccessDeniedError('Sesi pengguna tidak valid. Silakan pilih akun terlebih dahulu.');
  }
}

/**
 * Memastikan percakapan privat atau vendor direct hanya bisa diakses oleh anggota terdaftar.
 * Mencegah kebocoran data percakapan lintas akun.
 */
export function assertConversationAccess(conversation: Conversation, actorId: string): void {
  assertAuthenticated(actorId);
  if (!conversation.participantIds.includes(actorId)) {
    throw new AccessDeniedError('Akses ditolak: percakapan ini bukan milik akun Anda.');
  }
  if (conversation.scope === 'vendor_direct') {
    const allowedVendorPair =
      actorId === conversation.vendorId || actorId === conversation.clientId;
    if (!allowedVendorPair) {
      throw new AccessDeniedError('Akses ditolak: ruang vendor hanya untuk klien dan vendor terkait.');
    }
  }
}

export function assertGroupAdmin(conversation: Conversation, actorId: string): void {
  assertConversationAccess(conversation, actorId);
  if (conversation.scope !== 'private_group') {
    throw new AccessDeniedError('Pengaturan anggota hanya berlaku untuk grup privat.');
  }
  if (!conversation.adminIds.includes(actorId)) {
    throw new AccessDeniedError('Hanya pembuat/admin grup yang dapat menambah atau mengeluarkan anggota.');
  }
}

export function isBlockedBetween(
  blocks: UserBlockRecord[],
  userA: string,
  userB: string,
): boolean {
  return blocks.some(
    (b) =>
      (b.blockerId === userA && b.blockedUserId === userB) ||
      (b.blockerId === userB && b.blockedUserId === userA),
  );
}

export function assertNotBlocked(
  blocks: UserBlockRecord[],
  actorId: string,
  participantIds: string[],
): void {
  for (const otherId of participantIds) {
    if (otherId === actorId) continue;
    if (isBlockedBetween(blocks, actorId, otherId)) {
      throw new AccessDeniedError(
        'Percakapan tidak dapat dilanjutkan karena salah satu pihak memblokir akun lainnya.',
      );
    }
  }
}

export function filterAccessibleConversations(
  conversations: Conversation[],
  actorId: string,
): Conversation[] {
  if (!actorId) return [];
  return conversations.filter((conv) => {
    if (!conv.participantIds.includes(actorId)) return false;
    if (conv.scope === 'vendor_direct') {
      return actorId === conv.vendorId || actorId === conv.clientId;
    }
    return true;
  });
}
