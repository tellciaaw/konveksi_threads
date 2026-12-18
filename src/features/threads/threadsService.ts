import { createInitialThreads } from '../../data/mock';
import type { ThreadRepository } from '../../shared/api/contracts';
import { sanitizeText } from '../../shared/utils/sanitize';
import { validateNewReplyInput, validateNewThreadInput } from '../../shared/utils/validation';
import type { NewReplyInput, NewThreadInput, Reply, Thread, User } from '../../types';
import { PRODUCTION_STAGES } from '../../types';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const delay = (ms: number) => (ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve());
const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function createMockThreadRepository(latencyMs = 180): ThreadRepository {
  let db: Thread[] = createInitialThreads();
  let rfqSeq = db.length + 1;

  const find = (id: string): Thread => {
    const thread = db.find((t) => t.id === id);
    if (!thread) throw new Error('Thread tidak ditemukan.');
    return thread;
  };

  return {
    async fetchThreads() {
      await delay(latencyMs);
      return clone(db);
    },

    async createThread(input: NewThreadInput, author: User) {
      await delay(latencyMs);
      const checked = validateNewThreadInput(input);
      if (!checked.ok) throw new Error(checked.error);

      const rfqCode = `RFQ-2026-${String(rfqSeq++).padStart(3, '0')}`;
      const thread: Thread = {
        id: newId('t'),
        rfqCode,
        author,
        ...checked.data,
        createdAt: new Date().toISOString(),
        status: 'Open',
        likedBy: [],
        replies: [],
      };
      db = [thread, ...db];
      return clone(thread);
    },

    async addReply(threadId: string, input: NewReplyInput, author: User) {
      await delay(latencyMs);
      const thread = find(threadId);
      const checked = validateNewReplyInput(input, author.role, thread.status);
      if (!checked.ok) throw new Error(checked.error);

      const reply: Reply = {
        id: newId('r'),
        threadId,
        author,
        kind: checked.data.kind,
        body: checked.data.body,
        offer: checked.data.kind === 'offer' ? checked.data.offer : undefined,
        createdAt: new Date().toISOString(),
        likedBy: [],
      };
      thread.replies.push(reply);
      return clone(thread);
    },

    async toggleThreadLike(threadId: string, userId: string) {
      const thread = find(threadId);
      thread.likedBy = thread.likedBy.includes(userId)
        ? thread.likedBy.filter((id) => id !== userId)
        : [...thread.likedBy, userId];
      return clone(thread);
    },

    async toggleReplyLike(threadId: string, replyId: string, userId: string) {
      const thread = find(threadId);
      const reply = thread.replies.find((r) => r.id === replyId);
      if (!reply) throw new Error('Balasan tidak ditemukan.');
      reply.likedBy = reply.likedBy.includes(userId)
        ? reply.likedBy.filter((id) => id !== userId)
        : [...reply.likedBy, userId];
      return clone(thread);
    },

    async selectOffer(threadId: string, replyId: string, actingUserId: string) {
      await delay(latencyMs);
      const thread = find(threadId);
      if (thread.author.id !== actingUserId) {
        throw new Error('Hanya pembuat thread yang dapat memilih penawaran.');
      }
      if (thread.status !== 'Open') {
        throw new Error('Thread ini sudah memiliki deal.');
      }
      const reply = thread.replies.find((r) => r.id === replyId);
      if (!reply || reply.kind !== 'offer' || !reply.offer) {
        throw new Error('Penawaran tidak valid.');
      }
      const now = new Date().toISOString();
      thread.status = 'In Progress';
      thread.production = {
        vendor: reply.author,
        replyId: reply.id,
        agreedPricePerPiece: reply.offer.estimatedPrice,
        leadTimeDays: reply.offer.leadTimeDays,
        stageIndex: 0,
        startedAt: now,
        updates: [
          {
            id: newId('pu'),
            stage: PRODUCTION_STAGES[0],
            note: `Deal disepakati dengan ${reply.author.name}. Silakan finalisasi desain.`,
            createdAt: now,
          },
        ],
      };
      return clone(thread);
    },

    async advanceProduction(threadId: string, actingUserId: string, note?: string) {
      await delay(latencyMs);
      const thread = find(threadId);
      const production = thread.production;
      if (!production || thread.status !== 'In Progress') {
        throw new Error('Pesanan tidak sedang diproduksi.');
      }
      if (production.vendor.id !== actingUserId) {
        throw new Error('Hanya vendor pesanan ini yang dapat memperbarui progres.');
      }
      const next = production.stageIndex + 1;
      if (next >= PRODUCTION_STAGES.length) {
        throw new Error('Produksi sudah selesai.');
      }
      const stage = PRODUCTION_STAGES[next];
      const isLast = next === PRODUCTION_STAGES.length - 1;
      const cleanNote = note ? sanitizeText(note, { maxLength: 240, preserveNewlines: true }) : '';
      production.stageIndex = next;
      production.updates.push({
        id: newId('pu'),
        stage,
        note:
          cleanNote ||
          (isLast ? 'Pesanan selesai dan siap diserahkan.' : `Pesanan memasuki tahap ${stage}.`),
        createdAt: new Date().toISOString(),
      });
      if (isLast) thread.status = 'Completed';
      return clone(thread);
    },
  };
}
