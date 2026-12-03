export function parseCorsOrigins(clientUrl: string | undefined): string | string[] {
  const value = (clientUrl ?? '').trim();
  if (!value || value === '*') {
    return '*';
  }
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}
