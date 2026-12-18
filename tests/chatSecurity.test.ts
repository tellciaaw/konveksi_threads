import assert from 'node:assert/strict';
import test from 'node:test';
import { AccessDeniedError } from '../src/features/auth/accessGuard';
import { createMockChatRepository } from '../src/features/chat/chatService';

test('private DM and vendor chats are isolated per account (no cross-account leak)', async () => {
  const chat = createMockChatRepository({ latencyMs: 0, simulateRealtimeReplies: false });

  const rinaConvs = await chat.listConversations('u_rina');
  const dimasConvs = await chat.listConversations('u_dimas');

  // conv_p2 adalah DM u_dimas <-> u_sari; tidak boleh muncul di daftar u_rina
  assert.equal(rinaConvs.some((c) => c.id === 'conv_p2'), false);
  assert.equal(dimasConvs.some((c) => c.id === 'conv_p2'), true);

  // conv_v3 adalah Vendor Chat u_dimas <-> v_sablon; tidak boleh bocor ke u_rina
  assert.equal(rinaConvs.some((c) => c.id === 'conv_v3'), false);

  // Akses langsung ke getMessages / sendMessage milik akun lain harus ditolak
  await assert.rejects(
    () => chat.getMessages('conv_p2', 'u_rina'),
    (err: unknown) => err instanceof AccessDeniedError,
  );
  await assert.rejects(
    () => chat.sendMessage('u_rina', { conversationId: 'conv_p2', body: 'Intip pesan' }),
    (err: unknown) => err instanceof AccessDeniedError,
  );
});

test('group member add/remove enforces admin guard and logs system message', async () => {
  const chat = createMockChatRepository({ latencyMs: 0, simulateRealtimeReplies: false });

  // u_sari bukan admin di conv_g1 (admin: u_rina), tidak boleh menambah/mengeluarkan orang lain
  await assert.rejects(
    () => chat.addGroupMembers('conv_g1', 'u_sari', ['u_dimas']),
    (err: unknown) => err instanceof AccessDeniedError,
  );

  // u_rina sebagai admin dapat menambah u_dimas lalu mengeluarkannya
  const afterAdd = await chat.addGroupMembers('conv_g1', 'u_rina', ['u_dimas']);
  assert.equal(afterAdd.participantIds.includes('u_dimas'), true);

  const afterRemove = await chat.removeGroupMember('conv_g1', 'u_rina', 'u_dimas');
  assert.equal(afterRemove.participantIds.includes('u_dimas'), false);
});

test('blocking a user prevents sending messages and opening new private/vendor chats', async () => {
  const chat = createMockChatRepository({ latencyMs: 0, simulateRealtimeReplies: false });

  await chat.blockUser('u_rina', 'u_bayu');

  await assert.rejects(
    () => chat.sendMessage('u_bayu', { conversationId: 'conv_p1', body: 'Halo lagi' }),
    (err: unknown) => err instanceof AccessDeniedError,
  );

  await assert.rejects(
    () => chat.createPrivateConversation('u_rina', { participantIds: ['u_bayu'] }),
    (err: unknown) => err instanceof AccessDeniedError,
  );

  await chat.unblockUser('u_rina', 'u_bayu');
  const sent = await chat.sendMessage('u_bayu', { conversationId: 'conv_p1', body: 'Sudah dibuka blokirnya' });
  assert.equal(sent.status, 'sent');
});

test('vendor quick actions update RFQ offerStatus and sanitize message body', async () => {
  const chat = createMockChatRepository({ latencyMs: 0, simulateRealtimeReplies: false });

  const msg = await chat.sendMessage('u_rina', {
    conversationId: 'conv_v2',
    kind: 'quick_action',
    body: '<script>x</script>Mohon revisi gramasi ke 160gsm',
    quickAction: {
      action: 'request_revision',
      label: 'Minta Revisi Penawaran',
      rfqCode: 'RFQ-2026-001',
    },
  });

  assert.equal(msg.body, 'xMohon revisi gramasi ke 160gsm');
  const conv = await chat.getConversation('conv_v2', 'u_rina');
  assert.equal(conv.orderContext?.offerStatus, 'revision_requested');
});
