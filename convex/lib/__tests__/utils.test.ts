/// <reference types="vite/client" />
import { describe, it, expect } from 'vitest';
import { generateToken, validatePasswordStrength, paginateArray } from '../utils';

describe('validatePasswordStrength', () => {
  it('rejects passwords shorter than 8 characters', () => {
    expect(validatePasswordStrength('Ab1')).toMatch(/at least 8/);
  });

  it('rejects passwords missing an uppercase letter', () => {
    expect(validatePasswordStrength('lowercase1')).toMatch(/uppercase/);
  });

  it('rejects passwords missing a lowercase letter', () => {
    expect(validatePasswordStrength('UPPERCASE1')).toMatch(/uppercase|lowercase|number/);
  });

  it('rejects passwords missing a number', () => {
    expect(validatePasswordStrength('NoNumbersHere')).toMatch(/number/);
  });

  it('accepts a password meeting all requirements', () => {
    expect(validatePasswordStrength('GoodPass1')).toBeNull();
    expect(validatePasswordStrength('Str0ngP@ssword')).toBeNull();
  });
});

describe('generateToken (CSPRNG)', () => {
  it('produces a hex string of length*2 characters', () => {
    expect(generateToken(32)).toHaveLength(64);
    expect(generateToken(16)).toHaveLength(32);
  });

  it('produces only hexadecimal characters', () => {
    expect(generateToken(64)).toMatch(/^[0-9a-f]+$/);
  });

  it('does not repeat across calls (cryptographically unique)', () => {
    const tokens = new Set(Array.from({ length: 100 }, () => generateToken(32)));
    expect(tokens.size).toBe(100);
  });
});

describe('paginateArray', () => {
  const items = Array.from({ length: 25 }, (_, i) => i);

  it('returns the requested page slice with correct meta', () => {
    const result = paginateArray(items, 1, 10);
    expect(result.data).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(result.meta).toEqual({ total: 25, page: 1, limit: 10, totalPages: 3 });
  });

  it('returns the final partial page', () => {
    const result = paginateArray(items, 3, 10);
    expect(result.data).toEqual([20, 21, 22, 23, 24]);
    expect(result.meta.totalPages).toBe(3);
  });

  it('returns an empty slice past the end', () => {
    expect(paginateArray(items, 99, 10).data).toEqual([]);
  });
});
