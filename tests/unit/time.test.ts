import { describe, it, expect } from 'vitest';
import { formatTime, parseTime, formatTimestamp } from '../../src/lib/utils/time';

describe('formatTime', () => {
  it('formats zero seconds', () => {
    expect(formatTime(0)).toBe('0:00');
  });

  it('formats sub-minute seconds', () => {
    expect(formatTime(45)).toBe('0:45');
  });

  it('formats exactly one minute', () => {
    expect(formatTime(60)).toBe('1:00');
  });

  it('formats minutes and seconds', () => {
    expect(formatTime(90)).toBe('1:30');
  });

  it('formats hours when >= 3600 seconds', () => {
    expect(formatTime(3661)).toBe('1:01:01');
  });

  it('formats exactly one hour', () => {
    expect(formatTime(3600)).toBe('1:00:00');
  });

  it('formats large times', () => {
    expect(formatTime(7261)).toBe('2:01:01');
  });

  it('pads single-digit seconds', () => {
    expect(formatTime(61)).toBe('1:01');
  });

  it('pads single-digit minutes in hour format', () => {
    expect(formatTime(3661)).toBe('1:01:01');
  });

  it('handles floating point by flooring', () => {
    expect(formatTime(90.9)).toBe('1:30');
  });
});

describe('parseTime', () => {
  it('parses MM:SS format', () => {
    expect(parseTime('1:30')).toBe(90);
  });

  it('parses HH:MM:SS format', () => {
    expect(parseTime('1:01:01')).toBe(3661);
  });

  it('parses 0:00', () => {
    expect(parseTime('0:00')).toBe(0);
  });

  it('returns null for invalid input', () => {
    expect(parseTime('invalid')).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(parseTime('')).toBeNull();
  });

  it('returns null for negative values', () => {
    expect(parseTime('-1:00')).toBeNull();
  });

  it('handles zero-padded minutes', () => {
    expect(parseTime('0:05')).toBe(5);
  });
});

describe('formatTimestamp', () => {
  it('wraps time in square brackets', () => {
    expect(formatTimestamp(90)).toBe('[1:30]');
  });

  it('formats zero as [0:00]', () => {
    expect(formatTimestamp(0)).toBe('[0:00]');
  });

  it('includes hours when >= 3600', () => {
    expect(formatTimestamp(3661)).toBe('[1:01:01]');
  });
});

describe('round-trip property', () => {
  it('parseTime(formatTime(n)) === floor(n) for values in [0, 7200]', () => {
    const testValues = [0, 1, 59, 60, 61, 90, 3599, 3600, 3661, 7200];
    for (const n of testValues) {
      const formatted = formatTime(n);
      const parsed = parseTime(formatted);
      expect(parsed).toBe(Math.floor(n));
    }
  });
});
