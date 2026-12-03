export function formatDate(value: string | undefined): string {
  if (!value) return '';
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function errorMessage(error: unknown, fallback: string): string {
  const response = (error as { response?: { data?: { message?: string; errors?: { message: string }[] } } })?.response;
  return response?.data?.errors?.[0]?.message || response?.data?.message || fallback;
}
