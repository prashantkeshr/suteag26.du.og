import { describe, it, expect } from 'vitest';
import { detectUnit, fromEpoch, toEpochSeconds, toEpochMillis, relative } from './timestamp';

describe('detectUnit', () => {
  it('splits seconds from milliseconds', () => {
    expect(detectUnit(1700000000)).toBe('s');
    expect(detectUnit(1700000000000)).toBe('ms');
    expect(detectUnit(0)).toBe('s');
  });
});

describe('fromEpoch / toEpoch', () => {
  it('converts the Unix epoch', () => {
    expect(fromEpoch(0, 's').toISOString()).toBe('1970-01-01T00:00:00.000Z');
  });
  it('round-trips a known timestamp', () => {
    const d = fromEpoch(1700000000, 's');
    expect(d.getTime()).toBe(1700000000000);
    expect(toEpochSeconds(d)).toBe(1700000000);
    expect(toEpochMillis(d)).toBe(1700000000000);
  });
  it('reads millisecond epochs', () => {
    expect(fromEpoch(1700000000000, 'ms').toISOString()).toBe(fromEpoch(1700000000, 's').toISOString());
  });
});

describe('relative', () => {
  const now = Date.UTC(2023, 0, 1, 12, 0, 0);
  it('describes past and future', () => {
    expect(relative(new Date(now - 3600 * 1000), now)).toMatch(/hour/);
    expect(relative(new Date(now + 2 * 86400 * 1000), now)).toMatch(/day/);
    expect(relative(new Date(now), now)).toBe('just now');
  });
});
