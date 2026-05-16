'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { patchNote } from '@/lib/api';
import { putNoteMeta, deleteNoteMeta as removeLocal } from '@/lib/db';
import { destroyYjsDoc } from '@/lib/yjs/provider';

export function useDeleteNote() {
  const queryClient = useQueryClient();

  const softDelete = useMutation({
    mutationFn: async (id: string) => {
      await putNoteMeta({
        id,
        title: '',
        excerpt: '',
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        deleted: true,
        syncStatus: 'pending',
      });
      try {
        await patchNote(id, { deleted: 1 });
      } catch { /* offline ok */ }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });

  const hardDelete = useMutation({
    mutationFn: async (id: string) => {
      destroyYjsDoc(id);
      await removeLocal(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });

  return { softDelete, hardDelete };
}
