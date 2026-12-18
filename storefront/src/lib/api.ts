export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8000/api/v1';

export async function getApiHealth(): Promise<string> {
  try {
    const res = await fetch(`${API_URL}/health/`, { cache: 'no-store' });
    if (!res.ok) return `API error ${res.status}`;
    const data = (await res.json()) as { status?: string };
    return data.status ?? 'unknown';
  } catch {
    return 'offline';
  }
}
