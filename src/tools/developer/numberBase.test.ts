import { describe, it, expect } from 'vitest';
import { parseInBase, toBase, groupDigits } from './numberBase';

describe('parseInBase', () => {
  it('parses common bases', () => {
    expect(parseInBase('ff', 16)).toBe(255n);
    expect(parseInBase('1010', 2)).toBe(10n);
    expect(parseInBase('777', 8)).toBe(511n);
    expect(parseInBase('z', 36)).toBe(35n);
  });
  it('ignores underscores, spaces and is case-insensitive', () => {
    expect(parseInBase('1010_1100', 2)).toBe(0b10101100n);
    expect(parseInBase('DE AD', 16)).toBe(0xdeadn);
  });
  it('handles sign', () => {
    expect(parseInBase('-10', 2)).toBe(-2n);
    expect(parseInBase('+10', 10)).toBe(10n);
  });
  it('rejects invalid digits and empty input', () => {
    expect(parseInBase('2', 2)).toBeNull();
    expect(parseInBase('g', 16)).toBeNull();
    expect(parseInBase('   ', 10)).toBeNull();
    expect(parseInBase('-', 10)).toBeNull();
  });
  it('keeps full precision for 64-bit values', () => {
    expect(parseInBase('ffffffffffffffff', 16)).toBe(18446744073709551615n);
  });
});

describe('toBase', () => {
  it('renders common bases', () => {
    expect(toBase(255n, 2)).toBe('11111111');
    expect(toBase(255n, 16)).toBe('ff');
    expect(toBase(0n, 10)).toBe('0');
    expect(toBase(35n, 36)).toBe('z');
  });
  it('handles negatives and round-trips big values', () => {
    expect(toBase(-2n, 2)).toBe('-10');
    const big = parseInBase('ffffffffffffffff', 16)!;
    expect(toBase(big, 16)).toBe('ffffffffffffffff');
    expect(toBase(big, 10)).toBe('18446744073709551615');
  });
});

describe('groupDigits', () => {
  it('groups from the right', () => {
    expect(groupDigits('11111111', 4)).toBe('1111 1111');
    expect(groupDigits('100', 4)).toBe('100');
    expect(groupDigits('-11110000', 4)).toBe('-1111 0000');
  });
});
