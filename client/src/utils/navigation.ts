export function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return '/dashboard';
  }

  if (value.startsWith('/login') || value.startsWith('/register')) {
    return '/dashboard';
  }

  return value;
}
