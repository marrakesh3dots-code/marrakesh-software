import { describe, expect, it } from 'vitest';
import { addDays, clock, inr, phone, toPaise } from '@/utils/format';

describe('money', () => {
  it('parses rupees to whole paise without drift', () => {
    expect(toPaise('19.99')).toBe(1999); expect(toPaise('1,234.5')).toBe(123450); expect(toPaise('0.07')).toBe(7);
    for (const bad of ['', 'abc', '-5', '1.234', '1e5']) expect(toPaise(bad)).toBeNull();
  });
  it('formats in Indian style', () => { expect(inr(12345678)).toBe('₹1,23,456.78'); expect(inr(50000)).toBe('₹500'); expect(inr(-100)).toBe('−₹1'); expect(inr(null)).toBe('—'); });
});
it('dates and phones', () => { expect(addDays('2026-02-28', 1)).toBe('2026-03-01'); expect(clock('00:05')).toBe('12:05 AM'); expect(clock('13:30')).toBe('1:30 PM'); expect(phone('+919876543210')).toBe('98765 43210'); });
