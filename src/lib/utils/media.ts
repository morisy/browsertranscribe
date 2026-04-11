const ACCEPTED_AUDIO_TYPES = [
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg',
  'audio/flac', 'audio/aac', 'audio/m4a', 'audio/mp4',
  'audio/webm', 'audio/x-m4a'
];

const ACCEPTED_VIDEO_TYPES = [
  'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime',
  'video/x-msvideo', 'video/mpeg'
];

export function isAcceptedMediaType(file: File): boolean {
  return (
    ACCEPTED_AUDIO_TYPES.includes(file.type) ||
    ACCEPTED_VIDEO_TYPES.includes(file.type) ||
    file.name.match(/\.(mp3|wav|ogg|flac|aac|m4a|mp4|webm|mov|avi|mpeg)$/i) !== null
  );
}

export function isVideoFile(file: File): boolean {
  return (
    ACCEPTED_VIDEO_TYPES.includes(file.type) ||
    file.name.match(/\.(mp4|webm|ogg|mov|avi|mpeg)$/i) !== null
  );
}

export function getAcceptAttribute(): string {
  return [...ACCEPTED_AUDIO_TYPES, ...ACCEPTED_VIDEO_TYPES].join(',');
}
