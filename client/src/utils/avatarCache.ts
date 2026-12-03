import api from '../api';

const avatarUrls = new Map<string, string>();
const pendingAvatars = new Map<string, Promise<string>>();
let generation = 0;

function avatarKey(userId: string, version: string | undefined): string {
  const token = localStorage.getItem('hackmatch_token') || 'anonymous';
  return `${token}|${userId}|${version || ''}`;
}

export async function loadAvatar(userId: string, version?: string): Promise<string> {
  const key = avatarKey(userId, version);
  const cached = avatarUrls.get(key);
  if (cached) return cached;

  const pending = pendingAvatars.get(key);
  if (pending) return pending;

  const requestGeneration = generation;
  const request = api
    .get(`/users/${userId}/avatar`, { responseType: 'blob' })
    .then((response) => {
      if (requestGeneration !== generation) {
        throw new Error('Avatar request was cancelled.');
      }
      const url = URL.createObjectURL(response.data as Blob);
      avatarUrls.set(key, url);
      return url;
    })
    .finally(() => {
      if (pendingAvatars.get(key) === request) pendingAvatars.delete(key);
    });

  pendingAvatars.set(key, request);
  return request;
}

export function clearAvatarCache(): void {
  generation += 1;
  for (const url of avatarUrls.values()) {
    URL.revokeObjectURL(url);
  }
  avatarUrls.clear();
  pendingAvatars.clear();
}
