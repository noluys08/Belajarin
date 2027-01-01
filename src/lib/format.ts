export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp' + new Intl.NumberFormat('id-ID').format(safe);
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  return `${d} ${MONTHS_ID[(m - 1) % 12] || ''} ${y}`;
}

export function formatDateShortID(dateStr?: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  return `${d} ${MONTHS_SHORT_ID[(m - 1) % 12] || ''} ${y}`;
}

export function formatMonthYearID(year: number, monthIndex: number): string {
  return `${MONTHS_ID[monthIndex % 12]} ${year}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7);
}

export function generateSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function generateShareToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return (
    'blj_' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function isSafeUrl(url?: string): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  return digits;
}

export function computeBillingStatus(
  tuitionAmount: number,
  paidAmount: number,
  dueDate: string,
  cancelled = false,
): { remainingBalance: number; status: 'paid' | 'unpaid' | 'partially_paid' | 'overdue' | 'cancelled' } {
  const remaining = Math.max(0, Math.round(tuitionAmount - paidAmount));
  if (cancelled) return { remainingBalance: remaining, status: 'cancelled' };
  if (remaining <= 0 && tuitionAmount >= 0) return { remainingBalance: 0, status: 'paid' };
  const today = todayISO();
  if (paidAmount > 0 && remaining > 0) {
    return { remainingBalance: remaining, status: 'partially_paid' };
  }
  if (dueDate && dueDate < today) {
    return { remainingBalance: remaining, status: 'overdue' };
  }
  return { remainingBalance: remaining, status: 'unpaid' };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseFriendlyError(err: unknown): string {
  if (!err) return 'Terjadi kesalahan yang tidak diketahui.';
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed.error) {
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Akses ditolak untuk ${parsed.operationType || 'operasi'} pada ${parsed.path || 'data'}. Pastikan akun Anda memiliki izin yang sesuai.`;
      }
      if (parsed.error.toLowerCase().includes('quota')) {
        return 'Kuota harian database tercapai. Silakan coba kembali besok setelah reset.';
      }
      return parsed.error;
    }
  } catch {
    // plain error string
  }
  return raw;
}
