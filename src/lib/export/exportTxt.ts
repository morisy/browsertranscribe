import { formatTime } from '../utils/time';

/**
 * Convert HTML transcript to plain text.
 * - Timestamps become [M:SS]
 * - Paragraphs become double-newline separated text
 * - All other HTML tags are stripped
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';

  // Replace timestamp spans before stripping tags
  let text = html.replace(
    /<span[^>]*class="timestamp"[^>]*data-time="([^"]*)"[^>]*>.*?<\/span>/gi,
    (_, time) => `[${formatTime(parseFloat(time))}]`
  );

  // Convert block-level breaks
  text = text.replace(/<\/p>\s*<p[^>]*>/gi, '\n\n');
  text = text.replace(/<p[^>]*>/gi, '');
  text = text.replace(/<\/p>/gi, '');
  text = text.replace(/<br\s*\/?>/gi, '\n');

  // Strip all remaining tags
  text = text.replace(/<[^>]+>/g, '');

  // Decode HTML entities
  text = decodeHtmlEntities(text);

  // Trim each line
  text = text
    .split('\n')
    .map((line) => line.trim())
    .join('\n');

  // Collapse multiple blank lines
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

export function downloadTxt(html: string, filename?: string): void {
  const text = htmlToPlainText(html);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `transcript-${Date.now()}.txt`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}
