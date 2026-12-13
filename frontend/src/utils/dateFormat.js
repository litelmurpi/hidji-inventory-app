/**
 * Format tanggal seragam untuk seluruh komponen (contoh: "23 Nov 2026" / "23 Nov").
 * String "YYYY-MM-DD" diparse sebagai tanggal lokal agar tidak bergeser karena zona waktu.
 */
function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "23 Nov 2026" */
export function formatDate(value) {
  const date = toDate(value);
  if (!date) return value ? String(value) : '-';
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** "23 Nov" — untuk label sumbu grafik yang sempit */
export function formatDateShort(value) {
  const date = toDate(value);
  if (!date) return value ? String(value) : '-';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

/** "13.45" */
export function formatTime(value) {
  const date = toDate(value);
  if (!date) return '-';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

/** Tanggal lokal "YYYY-MM-DD" (bukan UTC) */
export function toIsoDate(value = new Date()) {
  const date = toDate(value) || new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Angka dengan format Indonesia (koma desimal), maksimal 3 digit desimal. */
export function formatQty(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return num.toLocaleString('id-ID', { maximumFractionDigits: 3 });
}
