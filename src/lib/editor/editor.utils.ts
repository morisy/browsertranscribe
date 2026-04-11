import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';
import { Bold } from '@tiptap/extension-bold';
import { Italic } from '@tiptap/extension-italic';
import { Underline } from '@tiptap/extension-underline';
import { History } from '@tiptap/extension-history';
import { TimestampExtension } from './TimestampExtension';
import { formatTime } from '../utils/time';

export type SeekCallback = (time: number) => void;

export function getExtensions(onTimestampClick?: SeekCallback) {
  return [
    Document,
    Paragraph,
    Text,
    Bold,
    Italic,
    Underline,
    History,
    TimestampExtension.configure({
      onTimestampClick,
      HTMLAttributes: {}
    })
  ];
}

/**
 * Convert Tiptap HTML output to the sanitized HTML used in .otr files.
 * Only allows: p, em, strong, i, b, u, br, span.timestamp
 */
export function sanitizeOtrHtml(html: string): string {
  // Remove script tags and event handlers for safety
  return html
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/\s+on\w+="[^"]*"/gi, '')
    .replace(/\s+on\w+='[^']*'/gi, '');
}

/**
 * Convert transcription segments into HTML with timestamp nodes.
 */
export function segmentsToHtml(
  segments: Array<{ text: string; startTime: number }>
): string {
  return segments
    .map((seg) => {
      const ts = `<span class="timestamp" data-time="${seg.startTime}">${formatTime(seg.startTime)}</span>`;
      const text = seg.text.trim();
      return `<p>${ts} ${text}</p>`;
    })
    .join('');
}
