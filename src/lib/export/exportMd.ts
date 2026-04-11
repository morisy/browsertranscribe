import { formatTime } from '../utils/time';

/**
 * Convert HTML transcript to Markdown.
 * - Timestamps become [M:SS]
 * - Bold → **text**
 * - Italic → _text_
 * - Paragraphs become double-newline separated blocks
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';

  // Replace timestamp spans
  let text = html.replace(
    /<span[^>]*class="timestamp"[^>]*data-time="([^"]*)"[^>]*>.*?<\/span>/gi,
    (_, time) => `[${formatTime(parseFloat(time))}]`
  );

  // Convert inline formatting
  text = text.replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**');
  text = text.replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**');
  text = text.replace(/<em[^>]*>(.*?)<\/em>/gi, '_$1_');
  text = text.replace(/<i[^>]*>(.*?)<\/i>/gi, '_$1_');
  text = text.replace(/<u[^>]*>(.*?)<\/u>/gi, '$1');  // underline has no md equivalent

  // Convert block elements
  text = text.replace(/<\/p>\s*<p[^>]*>/gi, '\n\n');
  text = text.replace(/<p[^>]*>/gi, '');
  text = text.replace(/<\/p>/gi, '');
  text = text.replace(/<br\s*\/?>/gi, '\n');

  // Strip any remaining tags
  text = text.replace(/<[^>]+>/g, '');

  // Decode HTML entities
  text = decodeHtmlEntities(text);

  // Trim each line
  text = text
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');

  // Collapse multiple blank lines
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}

export function downloadMd(html: string, filename?: string): void {
  const markdown = htmlToMarkdown(html);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `transcript-${Date.now()}.md`;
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
