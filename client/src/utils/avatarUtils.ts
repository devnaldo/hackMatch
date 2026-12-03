import { User } from '../types';
import { API_BASE_URL } from '../api';

export const AVATAR_MAX_BYTES = 150 * 1024;
export const AVATAR_SIZE = 256;
export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const AVATAR_COLORS = ['#4f46e5', '#0f766e', '#9a3412', '#7c3aed', '#1d4ed8', '#be123c', '#065f46', '#4338ca'];

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
}

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_TYPES.includes(file.type)) {
    return 'Choose a PNG, JPG, or WEBP image.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'The original image must be smaller than 5 MB.';
  }
  return null;
}

export function getAvatarUrl(user: Pick<User, '_id' | 'hasAvatar' | 'updatedAt'>): string {
  return `${API_BASE_URL}/api/users/${user._id}/avatar?v=${encodeURIComponent(user.updatedAt || '')}`;
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not read that image.'));
    image.src = dataUrl;
  });
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

function base64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
}

/**
 * Center-crops an image to a 256x256 square, converts it to WEBP, and lowers
 * quality until the result fits the 150 KB budget.
 */
export async function processAvatarFile(file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) throw new Error(validationError);

  const source = await loadImage(await readFile(file));
  const side = Math.min(source.width, source.height);
  const sx = (source.width - side) / 2;
  const sy = (source.height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Your browser could not process this image.');

  context.drawImage(source, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

  for (const quality of [0.9, 0.8, 0.7, 0.6, 0.5]) {
    const dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      throw new Error('Your browser could not convert this image to WEBP.');
    }
    if (base64Bytes(dataUrl) <= AVATAR_MAX_BYTES) {
      return dataUrl;
    }
  }

  throw new Error('That image is still over 150 KB after resizing. Try a simpler image.');
}
