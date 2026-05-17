import type { NoteDTO, NoteDetailDTO, NotesListResponse, SearchResponse, ApiError } from '@/lib/types';

const BASE_URL = '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    ...options.headers,
  };
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err: ApiError = await res.json().catch(() => ({
      error: { code: 'UNKNOWN', message: 'Request failed', status: res.status },
    }));
    throw new Error(err.error.message);
  }
  return res.json();
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('notes_auth_token');
}

export function setToken(token: string) {
  localStorage.setItem('notes_auth_token', token);
}

export function clearToken() {
  localStorage.removeItem('notes_auth_token');
}

// GET /api/notes?since={ISO8601}&deleted=0
export function fetchNotes(since?: string, deleted: 0 | 1 = 0) {
  const params = new URLSearchParams();
  if (since) params.set('since', since);
  params.set('deleted', String(deleted));
  return request<NotesListResponse>(`/notes?${params.toString()}`);
}

// POST /api/notes
export function createNote(body: { id: string; title: string; canonical_markdown: string; createdAt: string; updatedAt: string }) {
  return request<NoteDTO>('/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// GET /api/notes/:id
export function fetchNote(id: string) {
  return request<NoteDetailDTO>(`/notes/${id}`);
}

// PUT /api/notes/:id/canonical
export function updateCanonical(id: string, body: { title: string; canonical_markdown: string; updatedAt: string }) {
  return request<void>(`/notes/${id}/canonical`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// PATCH /api/notes/:id
export function patchNote(id: string, body: { deleted: 0 | 1 }) {
  return request<void>(`/notes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// GET /api/notes/search?q={keyword}
export function searchNotes(q: string) {
  return request<SearchResponse>(`/notes/search?q=${encodeURIComponent(q)}`);
}

export { getToken };
