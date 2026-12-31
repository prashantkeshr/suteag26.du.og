/** Arbitrary-base integer conversion (bases 2–36) using BigInt, so very large
 * values (64-bit hex and beyond) convert without losing precision. */

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

export const MIN_BASE = 2;
export const MAX_BASE = 36;

function digitValue(ch: string): number {
  const c = ch.charCodeAt(0);
  if (c >= 48 && c <= 57) return c - 48; // 0-9
  if (c >= 97 && c <= 122) return c - 87; // a-z -> 10-35
  return -1;
}

/** Parse a string written in `base` into a BigInt, or null if invalid.
 * Underscores and spaces are ignored so grouped input like "1010_1100" works. */
export function parseInBase(input: string, base: number): bigint | null {
  if (base < MIN_BASE || base > MAX_BASE) return null;
  let s = input.trim().toLowerCase().replace(/[_\s]/g, '');
  if (!s) return null;
  let negative = false;
  if (s[0] === '+' || s[0] === '-') {
    negative = s[0] === '-';
    s = s.slice(1);
  }
  if (!s) return null;
  const B = BigInt(base);
  let acc = 0n;
  for (const ch of s) {
    const d = digitValue(ch);
    if (d < 0 || d >= base) return null;
    acc = acc * B + BigInt(d);
  }
  return negative ? -acc : acc;
}

/** Render a BigInt in the given base (lower-case digits). */
export function toBase(value: bigint, base: number): string {
  if (base < MIN_BASE || base > MAX_BASE) throw new RangeError(`base ${base} out of range`);
  if (value === 0n) return '0';
  const negative = value < 0n;
  let v = negative ? -value : value;
  const B = BigInt(base);
  let out = '';
  while (v > 0n) {
    out = DIGITS[Number(v % B)] + out;
    v /= B;
  }
  return (negative ? '-' : '') + out;
}

/** Group a digit string from the right, e.g. groupDigits("11111111", 4) -> "1111 1111". */
export function groupDigits(s: string, size: number): string {
  if (size <= 0) return s;
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const parts: string[] = [];
  for (let i = body.length; i > 0; i -= size) parts.unshift(body.slice(Math.max(0, i - size), i));
  return (neg ? '-' : '') + parts.join(' ');
}
