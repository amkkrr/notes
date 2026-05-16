'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createYjsDoc } from '@/lib/yjs/provider';
import { createNote } from '@/lib/api';
import { putNoteMeta } from '@/lib/db';

export function useCreateNote() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      createYjsDoc(id);

      await putNoteMeta({
        id,
        title: '无标题笔记',
        excerpt: '',
        updatedAt: now,
        createdAt: now,
        deleted: false,
        syncStatus: 'local_only',
      });

      try {
        await createNote({
          id,
          title: '',
          canonical_markdown: '',
          createdAt: now,
          updatedAt: now,
        });
        await putNoteMeta({
          id,
          title: '无标题笔记',
          excerpt: '',
          updatedAt: now,
          createdAt: now,
          deleted: false,
          syncStatus: 'synced',
        });
      } catch {
        // local_only is fine offline
      }

      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      router.push(`/notes/${id}`);
    },
  });
}
