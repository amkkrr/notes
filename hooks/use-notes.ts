'use client';

import { useQuery } from '@tanstack/react-query';
import { getAllNotesMeta as getLocalNotes, putNoteMeta } from '@/lib/db';
import { fetchNotes } from '@/lib/api';
import { hasToken } from '@/lib/auth';
import type { LocalNoteMeta } from '@/lib/types';

async function loadNotes(): Promise<LocalNoteMeta[]> {
  if (!hasToken()) return [];

  const local = await getLocalNotes();

  try {
    const remote = await fetchNotes();
    const remoteMap = new Map(remote.notes.map((n) => [n.id, n]));
    const merged: LocalNoteMeta[] = [];

    for (const rn of remote.notes) {
      merged.push({
        id: rn.id,
        title: rn.title,
        excerpt: rn.excerpt || '',
        updatedAt: rn.updatedAt,
        createdAt: rn.createdAt,
        deleted: false,
        syncStatus: 'synced' as const,
      });
    }

    for (const ln of local) {
      if (!remoteMap.has(ln.id) && ln.syncStatus !== 'synced') {
        merged.push(ln);
      }
    }

    for (const m of merged) {
      await putNoteMeta(m);
    }

    return merged.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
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