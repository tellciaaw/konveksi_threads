export interface SanitizeTextOptions {
  maxLength?: number;
  preserveNewlines?: boolean;
}

const ZERO_WIDTH_AND_BIDI = /[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g;
const CONTROL_CHARS_NO_NEWLINE = /[\u0000-\u0009\u000B-\u001F\u007F]/g;
const ALL_CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;
const ANGLE_BRACKET_TAGS = /<\/?[^>]+(>|$)/g;

/**
 * Membersihkan input teks pengguna dari karakter kontrol tersembunyi,
 * tag HTML mentah, dan spasi berlebih sebelum validasi atau penyimpanan.
 */
export function sanitizeText(raw: string, options: SanitizeTextOptions = {}): string {
  const { maxLength = 1500, preserveNewlines = true } = options;
  let cleaned = String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(ZERO_WIDTH_AND_BIDI, '')
    .replace(ANGLE_BRACKET_TAGS, '');

  if (preserveNewlines) {
    cleaned = cleaned
      .replace(CONTROL_CHARS_NO_NEWLINE, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n');
  } else {
    cleaned = cleaned.replace(ALL_CONTROL_CHARS, ' ').replace(/\s{2,}/g, ' ');
  }

  cleaned = cleaned.trim();
  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength).trimEnd();
  }
  return cleaned;
}

export function sanitizeTag(raw: string): string {
  return String(raw ?? '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '')
    .slice(0, 32);
}

export function sanitizeSearchQuery(raw: string): string {
  return sanitizeText(raw, { maxLength: 80, preserveNewlines: false });
}

const ALLOWED_URI_PREFIXES = [
  'https://',
  'http://',
  'file://',
  'content://',
  'ph://',
  'data:image/',
  'threadkonveksi://',
];

export function isSafeUri(uri: string): boolean {
  const normalized = String(uri ?? '').trim();
  if (!normalized || normalized.length > 2048) return false;
  const lower = normalized.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/')) {
    return false;
  }
  return ALLOWED_URI_PREFIXES.some((prefix) => lower.startsWith(prefix));
}
