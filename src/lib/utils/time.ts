/**
 * Format seconds into a human-readable time string (M:SS or H:MM:SS).
 * Floors the input to ignore sub-second precision.
 */
export function formatTime(seconds: number): string {
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  const paddedSecs = String(secs).padStart(2, '0');

  if (hrs > 0) {
    const paddedMins = String(mins).padStart(2, '0');
    return `${hrs}:${paddedMins}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

/**
 * Parse a time string (M:SS or H:MM:SS) into seconds.
 * Returns null for invalid input.
 */
export function parseTime(value: string): number | null {
  if (!value || typeof value !== 'string') return null;

  const parts = value.trim().split(':');
  if (parts.length < 2 || parts.length > 3) return null;

  const nums = parts.map(Number);
  if (nums.some((n) => isNaN(n) || n < 0)) return null;

  if (parts.length === 2) {
    const [mins, secs] = nums;
    if (secs >= 60) return null;
    return mins * 60 + secs;
  }

  const [hrs, mins, secs] = nums;
  if (mins >= 60 || secs >= 60) return null;
  return hrs * 3600 + mins * 60 + secs;
}

/**
 * Format seconds as a clickable timestamp marker, e.g. [1:30].
 */
export function formatTimestamp(seconds: number): string {
  return `[${formatTime(seconds)}]`;
}
