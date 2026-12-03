import api from '../api';

const avatarUrls = new Map<string, string>();
const pendingAvatars = new Map<string, Promise<string>>();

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

  const request = api
    .get(`/users/${userId}/avatar`, { responseType: 'blob' })
    .then((response) => {
      const url = URL.createObjectURL(response.data as Blob);
      avatarUrls.set(key, url);
      return url;
    })
    .finally(() => {
      pendingAvatars.delete(key);
    });

  pendingAvatars.set(key, request);
  return request;
}

export function clearAvatarCache(): void {
  for (const url of avatarUrls.values()) {
    URL.revokeObjectURL(url);
  }
  avatarUrls.clear();
  pendingAvatars.clear();
}
