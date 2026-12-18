import type {
  Attachment,
  CreatePrivateConversationInput,
  CreateVendorConversationInput,
  NewReplyInput,
  NewThreadInput,
  ReportReason,
  SendMessageInput,
  ThreadStatus,
  UserRole,
} from '../../types';
import { daysLeft, parseDateOnly } from './format';
import { isSafeUri, sanitizeTag, sanitizeText } from './sanitize';

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const ALLOWED_MIME_PREFIXES = ['image/', 'application/pdf'];
const ALLOWED_EXACT_MIMES = new Set([
  'application/postscript',
  'application/illustrator',
  'image/svg+xml',
  'application/zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
]);

export function validateNewThreadInput(input: NewThreadInput): ValidationResult<NewThreadInput> {
  const title = sanitizeText(input.title, { maxLength: 100, preserveNewlines: false });
  const description = sanitizeText(input.description, { maxLength: 800, preserveNewlines: true });

  if (title.length < 8) {
    return { ok: false, error: 'Judul utas minimal 8 karakter.' };
  }
  if (description.length < 20) {
    return { ok: false, error: 'Deskripsi kebutuhan minimal 20 karakter.' };
  }
  if (!Number.isFinite(input.qty) || input.qty <= 0 || input.qty > 1_000_000) {
    return { ok: false, error: 'Jumlah pesanan harus di antara 1 sampai 1.000.000 pcs.' };
  }
  if (!Number.isFinite(input.budget) || input.budget <= 0) {
    return { ok: false, error: 'Estimasi budget harus lebih dari 0.' };
  }
  const parsedDate = parseDateOnly(input.deadline);
  if (!parsedDate || (daysLeft(input.deadline) ?? -1) < 0) {
    return { ok: false, error: 'Tenggat harus valid (TTTT-BB-HH) dan tidak boleh di masa lalu.' };
  }

  const tags = Array.from(new Set(input.tags.map(sanitizeTag).filter(Boolean))).slice(0, 6);
  const images = input.images.filter(isSafeUri).slice(0, 4);

  return {
    ok: true,
    data: {
      title,
      description,
      garmentType: input.garmentType,
      qty: Math.round(input.qty),
      budget: Math.round(input.budget),
      deadline: input.deadline.trim(),
      tags,
      images,
    },
  };
}

export function validateNewReplyInput(
  input: NewReplyInput,
  authorRole: UserRole,
  threadStatus: ThreadStatus,
): ValidationResult<NewReplyInput> {
  const body = sanitizeText(input.body, { maxLength: 600, preserveNewlines: true });
  if (!body) {
    return { ok: false, error: 'Isi balasan tidak boleh kosong.' };
  }
  if (input.kind === 'offer') {
    if (authorRole !== 'vendor') {
      return { ok: false, error: 'Hanya vendor yang dapat mengirim penawaran.' };
    }
    if (threadStatus !== 'Open') {
      return { ok: false, error: 'Utas ini sudah tidak menerima penawaran baru.' };
    }
    if (!input.offer || input.offer.estimatedPrice <= 0 || input.offer.leadTimeDays <= 0) {
      return { ok: false, error: 'Harga per pcs dan estimasi hari pengerjaan harus lebih dari 0.' };
    }
    return {
      ok: true,
      data: {
        kind: 'offer',
        body,
        offer: {
          estimatedPrice: Math.round(input.offer.estimatedPrice),
          leadTimeDays: Math.round(input.offer.leadTimeDays),
          productionNotes: sanitizeText(input.offer.productionNotes || body, {
            maxLength: 500,
            preserveNewlines: true,
          }),
        },
      },
    };
  }
  return { ok: true, data: { kind: 'discussion', body } };
}

export function validateAttachment(
  attachment: Attachment,
  maxBytes: number,
): ValidationResult<Attachment> {
  const name = sanitizeText(attachment.name, { maxLength: 140, preserveNewlines: false });
  if (!name) {
    return { ok: false, error: 'Nama lampiran tidak valid.' };
  }
  if (!isSafeUri(attachment.uri)) {
    return { ok: false, error: `URI lampiran "${name}" tidak diizinkan.` };
  }
  if (attachment.sizeBytes !== undefined && attachment.sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return { ok: false, error: `Ukuran berkas "${name}" melebihi batas ${maxMb} MB.` };
  }
  const mime = (attachment.mimeType || 'application/octet-stream').toLowerCase().trim();
  const mimeAllowed =
    ALLOWED_MIME_PREFIXES.some((p) => mime.startsWith(p)) || ALLOWED_EXACT_MIMES.has(mime);
  if (!mimeAllowed) {
    return { ok: false, error: `Tipe berkas "${mime}" belum didukung.` };
  }
  return {
    ok: true,
    data: {
      ...attachment,
      name,
      mimeType: mime,
    },
  };
}

export function validateSendMessageInput(
  input: SendMessageInput,
  maxBytes: number,
): ValidationResult<SendMessageInput> {
  const body = sanitizeText(input.body, { maxLength: 1500, preserveNewlines: true });
  const rawAttachments = input.attachments ?? [];

  if (rawAttachments.length > 5) {
    return { ok: false, error: 'Maksimal 5 lampiran per pesan.' };
  }

  const attachments: Attachment[] = [];
  for (const att of rawAttachments) {
    const checked = validateAttachment(att, maxBytes);
    if (!checked.ok) return checked;
    attachments.push(checked.data);
  }

  const hasContent =
    body.length > 0 ||
    attachments.length > 0 ||
    Boolean(input.quickAction) ||
    Boolean(input.threadShare);

  if (!hasContent) {
    return { ok: false, error: 'Tulis pesan atau pilih lampiran terlebih dahulu.' };
  }

  const quickAction = input.quickAction
    ? {
        ...input.quickAction,
        label: sanitizeText(input.quickAction.label, { maxLength: 80, preserveNewlines: false }),
        rfqCode: sanitizeText(input.quickAction.rfqCode, { maxLength: 32, preserveNewlines: false }),
        note: input.quickAction.note
          ? sanitizeText(input.quickAction.note, { maxLength: 300, preserveNewlines: true })
          : undefined,
      }
    : undefined;

  if (input.threadShare && !isSafeUri(input.threadShare.deepLink)) {
    return { ok: false, error: 'Tautan thread konveksi tidak valid.' };
  }

  return {
    ok: true,
    data: {
      ...input,
      body,
      attachments,
      quickAction,
    },
  };
}

export function validateCreateVendorConversationInput(
  input: CreateVendorConversationInput,
  actorId: string,
): ValidationResult<CreateVendorConversationInput> {
  if (!input.vendorId.trim()) {
    return { ok: false, error: 'Vendor tujuan wajib dipilih.' };
  }
  if (input.vendorId === actorId) {
    return { ok: false, error: 'Tidak dapat membuka chat vendor dengan akun sendiri.' };
  }
  const initialMessage = input.initialMessage
    ? sanitizeText(input.initialMessage, { maxLength: 1000, preserveNewlines: true })
    : undefined;
  return {
    ok: true,
    data: {
      ...input,
      initialMessage: initialMessage || undefined,
    },
  };
}

export function validateCreatePrivateConversationInput(
  input: CreatePrivateConversationInput,
  creatorId: string,
): ValidationResult<CreatePrivateConversationInput> {
  const uniqueOthers = Array.from(
    new Set(input.participantIds.map((id) => id.trim()).filter((id) => id && id !== creatorId)),
  );
  if (uniqueOthers.length === 0) {
    return { ok: false, error: 'Pilih minimal 1 pengguna lain untuk memulai diskusi.' };
  }
  if (uniqueOthers.length > 11) {
    return { ok: false, error: 'Grup privat dibatasi maksimal 12 anggota.' };
  }
  const isGroup = uniqueOthers.length > 1 || Boolean(input.title?.trim());
  const title = input.title ? sanitizeText(input.title, { maxLength: 60, preserveNewlines: false }) : undefined;
  if (isGroup && (!title || title.length < 3)) {
    return { ok: false, error: 'Nama grup privat minimal 3 karakter.' };
  }
  const initialMessage = input.initialMessage
    ? sanitizeText(input.initialMessage, { maxLength: 1000, preserveNewlines: true })
    : undefined;
  return {
    ok: true,
    data: {
      participantIds: uniqueOthers,
      title,
      initialMessage: initialMessage || undefined,
    },
  };
}

export function validateSafetyReport(
  reason: ReportReason,
  details: string,
): ValidationResult<{ reason: ReportReason; details: string }> {
  const cleanDetails = sanitizeText(details, { maxLength: 500, preserveNewlines: true });
  if (cleanDetails.length < 10) {
    return { ok: false, error: 'Jelaskan alasan laporan minimal 10 karakter.' };
  }
  return { ok: true, data: { reason, details: cleanDetails } };
}
