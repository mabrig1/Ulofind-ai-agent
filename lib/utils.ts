/**
 * Normalizes Nigerian and international phone numbers for WhatsApp wa.me links.
 * Converts local Nigerian numbers like 08012345678 -> 2348012345678.
 */
export function formatWhatsAppNumber(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `234${digits}`;
  }
  return digits;
}

/**
 * Escapes user-supplied strings before embedding inside HTML email templates.
 */
export function escapeHtml(unsafe: unknown): string {
  return String(unsafe ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Escapes special regex characters to prevent ReDoS or invalid RegExp errors on search queries.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Formats Naira currency amounts cleanly.
 */
export function formatNaira(amount: number): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

const SLUG_MAP: Record<string, string> = {
  'room': 'Single Room',
  'self-contained': 'Self-Contained',
  'room-and-parlour': 'Room & Parlour',
  'mini-flat': 'Mini Flat',
  'boys-quarter': "Boys' Quarter",
  'flat': 'Flat',
  'apartment': 'Apartment',
  'SUB': 'SUB',
  'faculty-canteen': 'Faculty Canteen',
  'hostel-area': 'Hostel Area',
  'library-axis': 'Library Axis',
  'engineering-area': 'Engineering Area',
  'medical-area': 'Medical Area',
  'main-gate': 'Main Gate',
  'back-gate': 'Back Gate',
  'sports-complex': 'Sports Complex',
  'ogige-market': 'Ogige Market',
  'international-market': "Int'l Market",
  'university-road': 'University Road',
  'hilltop': 'Hilltop',
  'odim': 'Odim',
  'town-center': 'Town Center',
  'enugu-road': 'Enugu Road',
};

export function formatLabel(slug?: string | null): string {
  if (!slug) return '';
  if (SLUG_MAP[slug]) return SLUG_MAP[slug];
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
