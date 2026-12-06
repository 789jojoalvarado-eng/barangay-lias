import type { ResidentRecord } from '../types/schema';

export function formatFullName(r: Pick<ResidentRecord, 'first_name' | 'middle_name' | 'last_name' | 'suffix'>): string {
  const middleInitial = r.middle_name?.trim() ? `${r.middle_name.trim().charAt(0).toUpperCase()}.` : '';
  const suffix = r.suffix?.trim() ? ` ${r.suffix.trim()}` : '';
  return [r.first_name.trim(), middleInitial, r.last_name.trim()].filter(Boolean).join(' ') + suffix;
}

export function formatLastNameFirst(r: Pick<ResidentRecord, 'first_name' | 'middle_name' | 'last_name' | 'suffix'>): string {
  const suffix = r.suffix?.trim() ? ` ${r.suffix.trim()}` : '';
  const middle = r.middle_name?.trim() ? ` ${r.middle_name.trim().charAt(0).toUpperCase()}.` : '';
  return `${r.last_name.trim()}${suffix}, ${r.first_name.trim()}${middle}`;
}

export function calculateAge(birthdateIso: string, referenceDate: Date = new Date()): number {
  if (!birthdateIso) return 0;
  const dob = new Date(birthdateIso);
  if (Number.isNaN(dob.getTime())) return 0;
  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < dob.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function formatDatePH(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateLongPH(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateTimePH(isoDateTime: string): string {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getOrdinalDay(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = d.getDate();
  const mod100 = day % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (day % 10 === 1) suffix = 'st';
    else if (day % 10 === 2) suffix = 'nd';
    else if (day % 10 === 3) suffix = 'rd';
  }
  const month = d.toLocaleDateString('en-PH', { month: 'long' });
  const year = d.getFullYear();
  return `${day}${suffix} day of ${month}, ${year}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

export function isValidPHMobile(value: string): boolean {
  if (!value.trim()) return true; // optional field when blank
  const cleaned = value.replace(/[\s-]/g, '');
  return /^(\+639|09)\d{9}$/.test(cleaned);
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const escapeCell = (cell: string | number | boolean): string => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  // Add UTF-8 BOM for proper Excel rendering of Philippine characters (Ñ/ñ, ₱)
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
