const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatThousands(value: number | string): string {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRupiah(value: number): string {
  return `Rp ${formatThousands(Math.round(value))}`;
}

/** Contoh: 9.750.000 -> "Rp 9,75 jt", 450.000 -> "Rp 450 rb". */
export function formatRupiahCompact(value: number): string {
  if (value >= 1_000_000) {
    const v = Math.round((value / 1_000_000) * 100) / 100;
    return `Rp ${String(v).replace('.', ',')} jt`;
  }
  if (value >= 1_000) {
    const v = Math.round((value / 1_000) * 10) / 10;
    return `Rp ${String(v).replace('.', ',')} rb`;
  }
  return formatRupiah(value);
}

/** Parse "YYYY-MM-DD" sebagai tanggal lokal (menghindari geseran zona waktu). */
export function parseDateOnly(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

export function toDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toDateOnly(d);
}

export function formatDate(value: string): string {
  const date = value.length <= 10 ? parseDateOnly(value) : new Date(value);
  if (!date || isNaN(date.getTime())) return value;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Sisa hari menuju tenggat (negatif bila lewat). */
export function daysLeft(deadline: string): number | null {
  const date = parseDateOnly(deadline);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}

export function deadlineLabel(deadline: string): string {
  const left = daysLeft(deadline);
  if (left === null) return deadline;
  if (left < 0) return 'Lewat tenggat';
  if (left === 0) return 'Hari ini';
  return `${left} hari lagi`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'baru saja';
  if (min < 60) return `${min} mnt`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} hari`;
  return formatDate(iso);
}
