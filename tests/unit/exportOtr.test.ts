import { describe, it, expect } from 'vitest';
import { buildOtrDocument, serializeOtr, parseOtr } from '../../src/lib/export/exportOtr';

const SAMPLE_HTML = '<p>Hello <strong>world</strong></p>';

describe('buildOtrDocument', () => {
  it('creates a valid OtrDocument with all required keys', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, 'test.mp3', 'blob:test', 42.5);
    expect(doc).toHaveProperty('text');
    expect(doc).toHaveProperty('media');
    expect(doc).toHaveProperty('media-source');
    expect(doc).toHaveProperty('media-time');
  });

  it('stores HTML in text field verbatim', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, 'test.mp3', '', 0);
    expect(doc.text).toBe(SAMPLE_HTML);
  });

  it('stores media filename', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, 'interview.wav', '', 0);
    expect(doc.media).toBe('interview.wav');
  });

  it('stores media-time as a float', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, '', '', 42.5);
    expect(typeof doc['media-time']).toBe('number');
    expect(doc['media-time']).toBe(42.5);
  });

  it('stores media-source as string', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, '', 'blob:http://localhost/abc', 0);
    expect(doc['media-source']).toBe('blob:http://localhost/abc');
  });

  it('handles empty media fields', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, '', '', 0);
    expect(doc.media).toBe('');
    expect(doc['media-source']).toBe('');
    expect(doc['media-time']).toBe(0);
  });
});

describe('serializeOtr', () => {
  it('produces valid JSON', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, 'test.mp3', '', 0);
    const json = serializeOtr(doc);
    expect(() => JSON.parse(json)).not.toThrow();
  });

  it('JSON includes all four required keys', () => {
    const doc = buildOtrDocument(SAMPLE_HTML, 'test.mp3', '', 10);
    const parsed = JSON.parse(serializeOtr(doc));
    expect(parsed).toHaveProperty('text');
    expect(parsed).toHaveProperty('media');
    expect(parsed).toHaveProperty('media-source');
    expect(parsed).toHaveProperty('media-time');
  });
});

describe('parseOtr', () => {
  it('parses a valid .otr JSON string', () => {
    const input = JSON.stringify({
      text: '<p>Hello</p>',
      media: 'test.mp3',
      'media-source': '',
      'media-time': 10.0
    });
    const doc = parseOtr(input);
    expect(doc.text).toBe('<p>Hello</p>');
    expect(doc.media).toBe('test.mp3');
    expect(doc['media-time']).toBe(10.0);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseOtr('not json')).toThrow();
  });

  it('throws when text field is missing', () => {
    const input = JSON.stringify({ media: 'test.mp3', 'media-source': '', 'media-time': 0 });
    expect(() => parseOtr(input)).toThrow();
  });
});
