'use client';

import { useQuery } from '@tanstack/react-query';
import { getAllNotesMeta as getLocalNotes } from '@/lib/db';
import { fetchNotes } from '@/lib/api';
import { hasToken } from '@/lib/auth';
import type { LocalNoteMeta } from '@/lib/types';

async function loadNotes(): Promise<LocalNoteMeta[]> {
  if (!hasToken()) return [];
  const local = await getLocalNotes();
  if (local.length > 0) return local;
  try {
    const remote = await fetchNotes();
    return remote.notes.map((n) => ({
      id: n.id,
      title: n.title,
      excerpt: n.excerpt || '',
      updatedAt: n.updatedAt,
      createdAt: n.createdAt,
      deleted: false,
      syncStatus: 'synced' as const,
    }));
  } catch {
    return local;
  }
}

export function useNotes() {
  return useQuery({
    queryKey: ['notes'],
    queryFn: loadNotes,
    staleTime: 30_000,
  });
}
