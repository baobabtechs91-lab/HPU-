export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export interface Article {
  id: string;
  title: string;
  url: string;
  summary: string | null;
  published_at: string | null;
  keywords: string[];
  source_name: string | null;
  source_type: string | null;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  type: string;
  active: boolean;
  article_count: number;
}

export interface User {
  id: string;
  email: string;
}

interface ListResponse<T> {
  items: T[];
  total?: number;
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string) =>
    request<{ accessToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  articles: (params: { q?: string; keywords?: string; source?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.keywords) qs.set('keywords', params.keywords);
    if (params.source) qs.set('source', params.source);
    if (params.page) qs.set('page', String(params.page));
    return request<ListResponse<Article>>(`/articles?${qs.toString()}`);
  },
  favorites: (token: string) => request<ListResponse<Article>>('/favorites', {}, token),
  addFavorite: (token: string, articleId: string) =>
    request<{ ok: boolean }>(`/favorites/${articleId}`, { method: 'POST' }, token),
  removeFavorite: (token: string, articleId: string) =>
    request<{ ok: boolean }>(`/favorites/${articleId}`, { method: 'DELETE' }, token),
  sources: () => request<Source[]>('/sources'),
  addSource: (token: string, name: string, url: string) =>
    request<Source>('/sources', { method: 'POST', body: JSON.stringify({ name, url }) }, token),
  removeSource: (token: string, id: string) =>
    request<{ ok: boolean }>(`/sources/${id}`, { method: 'DELETE' }, token),
  triggerIngest: (token: string) => request<{ queued: boolean }>('/ingest/run', { method: 'POST' }, token),
};
