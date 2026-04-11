import { describe, it, expect } from 'vitest';
import { htmlToMarkdown } from '../../src/lib/export/exportMd';

describe('htmlToMarkdown', () => {
  it('converts bold to **text**', () => {
    expect(htmlToMarkdown('<p>Hello <strong>world</strong></p>')).toContain('**world**');
  });

  it('converts italic to _text_', () => {
    expect(htmlToMarkdown('<p>Hello <em>world</em></p>')).toContain('_world_');
  });

  it('converts <b> to **text**', () => {
    expect(htmlToMarkdown('<p>Hello <b>world</b></p>')).toContain('**world**');
  });

  it('converts <i> to _text_', () => {
    expect(htmlToMarkdown('<p>Hello <i>world</i></p>')).toContain('_world_');
  });

  it('separates paragraphs with double newlines', () => {
    const result = htmlToMarkdown('<p>First</p><p>Second</p>');
    expect(result).toBe('First\n\nSecond');
  });

  it('converts <br> to single newline', () => {
    const result = htmlToMarkdown('<p>Line one<br>Line two</p>');
    expect(result).toBe('Line one\nLine two');
  });

  it('converts timestamp spans to [M:SS] inline', () => {
    const result = htmlToMarkdown(
      '<p>Hello <span class="timestamp" data-time="90">1:30</span> world</p>'
    );
    expect(result).toContain('[1:30]');
  });

  it('handles empty content', () => {
    expect(htmlToMarkdown('')).toBe('');
  });

  it('does not wrap plain paragraphs in markdown syntax', () => {
    const result = htmlToMarkdown('<p>Plain text paragraph</p>');
    expect(result).toBe('Plain text paragraph');
  });

  it('trims trailing whitespace from lines', () => {
    const result = htmlToMarkdown('<p>Hello   </p>');
    expect(result).toBe('Hello');
  });
});
