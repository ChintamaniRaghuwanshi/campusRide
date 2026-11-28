export async function api(path, options = {}) {
  const response = await fetch(`/api/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include'
  });
  const data = await response.json().catch(() => ({ error: 'The server returned an unreadable response' }));
  if (!response.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
