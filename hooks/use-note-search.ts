'use client';

import { useQuery } from '@tanstack/react-query';
import { searchLocalNotes } from '@/lib/db';
import { searchNotes } from '@/lib/api';
import type { LocalNoteMeta } from '@/lib/types';
import { SEARCH_DEBOUNCE_MS } from '@/lib/constants';

async function search(query: string): Promise<LocalNoteMeta[]> {
  if (!query.trim()) return [];
  const local = await searchLocalNotes(query);
  try {
    const remote = await searchNotes(query);
    const seen = new Set(local.map((n) => n.id));
    for (const n of remote.notes) {
      if (!seen.has(n.id)) {
        local.push({
          id: n.id,
          title: n.title,
          excerpt: n.excerpt || '',
          updatedAt: n.updatedAt,
          createdAt: n.createdAt,
          deleted: false,
          syncStatus: 'synced',
        });
      }
    }
  } catch {
    // local-only results are fine
  }
  return local.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function useNoteSearch(query: string) {
  return useQuery({
    queryKey: ['notes', 'search', query],
    queryFn: () => search(query),
    enabled: query.trim().length > 0,
    staleTime: 10_000,
    debounceMs: SEARCH_DEBOUNCE_MS,
  });
}
