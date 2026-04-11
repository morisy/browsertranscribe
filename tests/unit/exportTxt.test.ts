import { describe, it, expect } from 'vitest';
import { htmlToPlainText } from '../../src/lib/export/exportTxt';

describe('htmlToPlainText', () => {
  it('strips HTML tags', () => {
    expect(htmlToPlainText('<p>Hello world</p>')).toBe('Hello world');
  });

  it('converts paragraph breaks to double newlines', () => {
    const result = htmlToPlainText('<p>First</p><p>Second</p>');
    expect(result).toBe('First\n\nSecond');
  });

  it('converts <br> to single newline', () => {
    const result = htmlToPlainText('<p>Line one<br>Line two</p>');
    expect(result).toBe('Line one\nLine two');
  });

  it('strips bold formatting', () => {
    expect(htmlToPlainText('<p>Hello <strong>world</strong></p>')).toBe('Hello world');
  });

  it('strips italic formatting', () => {
    expect(htmlToPlainText('<p>Hello <em>world</em></p>')).toBe('Hello world');
  });

  it('preserves timestamp spans as [M:SS]', () => {
    const result = htmlToPlainText(
      '<p>Hello <span class="timestamp" data-time="90">1:30</span> world</p>'
    );
    expect(result).toContain('[1:30]');
  });

  it('trims leading and trailing whitespace', () => {
    expect(htmlToPlainText('<p>  Hello  </p>')).toBe('Hello');
  });

  it('handles empty content', () => {
    expect(htmlToPlainText('')).toBe('');
  });

  it('handles content with only whitespace', () => {
    expect(htmlToPlainText('<p>   </p>')).toBe('');
  });
});
