export const AVATAR_MAX_BYTES = 150 * 1024;
export const AVATAR_MIME = 'image/webp';

/**
 * Parses a WEBP data URL and returns the decoded bytes.
 * Returns null when the value is not a valid, small enough WEBP image.
 */
export function parseAvatarDataUrl(value: unknown): Buffer | null {
  if (typeof value !== 'string') return null;
  const match = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(value.trim());
  if (!match) return null;

  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[1], 'base64');
  } catch {
    return null;
  }

  if (buffer.length === 0 || buffer.length > AVATAR_MAX_BYTES) return null;

  const isWebp =
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';
  return isWebp ? buffer : null;
}

export function isValidAvatarDataUrl(value: unknown): boolean {
  return parseAvatarDataUrl(value) !== null;
}
