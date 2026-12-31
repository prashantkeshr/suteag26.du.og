/** Unix timestamp helpers. Pure and side-effect free so they can be unit-tested. */

export type Unit = 's' | 'ms';

/** Guess whether a numeric epoch is in seconds or milliseconds.
 * Millisecond epochs for any plausible modern/near date are >= 1e11
 * (seconds would need year ~5138 to reach that), so the split is safe. */
export function detectUnit(n: number): Unit {
  return Math.abs(n) >= 1e11 ? 'ms' : 's';
}

export function fromEpoch(n: number, unit: Unit): Date {
  return new Date(unit === 's' ? n * 1000 : n);
}

export function toEpochSeconds(d: Date): number {
  return Math.floor(d.getTime() / 1000);
}

export function toEpochMillis(d: Date): number {
  return d.getTime();
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** Human "3 hours ago" / "in 2 days" string for a date relative to `now` (ms). */
export function relative(date: Date, now: number = Date.now()): string {
  const diffSec = Math.round((date.getTime() - now) / 1000);
  if (Math.abs(diffSec) < 1) return 'just now';
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, secs] of UNITS) {
    if (abs >= secs) return rtf.format(Math.trunc(diffSec / secs), unit);
  }
  return 'just now';
}
