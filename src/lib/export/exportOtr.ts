import type { OtrDocument } from '../../types/otr';

export function buildOtrDocument(
  html: string,
  mediaFile: string,
  mediaSource: string,
  mediaTime: number
): OtrDocument {
  return {
    text: html,
    media: mediaFile,
    'media-source': mediaSource,
    'media-time': mediaTime
  };
}

export function serializeOtr(doc: OtrDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseOtr(json: string): OtrDocument {
  const parsed = JSON.parse(json); // throws on invalid JSON

  if (typeof parsed.text !== 'string') {
    throw new Error('Invalid .otr file: missing "text" field');
  }

  return {
    text: parsed.text,
    media: parsed.media ?? '',
    'media-source': parsed['media-source'] ?? '',
    'media-time': typeof parsed['media-time'] === 'number' ? parsed['media-time'] : 0
  };
}

export function downloadOtr(doc: OtrDocument, filename?: string): void {
  const json = serializeOtr(doc);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `transcript-${Date.now()}.otr`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
