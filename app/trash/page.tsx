'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { TrashList } from '@/components/trash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getTrashNotesMeta } from '@/lib/db';
import { patchNote, fetchNotes } from '@/lib/api';
import { putNoteMeta, deleteNoteMeta } from '@/lib/db';
import { destroyYjsDoc } from '@/lib/yjs/provider';
import type { LocalNoteMeta } from '@/lib/types';

export default function TrashPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: notes = [] } = useQuery({
    queryKey: ['trash'],
    queryFn: getTrashNotesMeta,
  });

  const handleRestore = async (id: string) => {
    await putNoteMeta({
      id,
      title: '',
      excerpt: '',
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      deleted: false,
      syncStatus: 'pending',
    });
    try {
      await patchNote(id, { deleted: 0 });
    } catch { /* offline ok */ }
    queryClient.invalidateQueries({ queryKey: ['trash'] });
    queryClient.invalidateQueries({ queryKey: ['notes'] });
  };

  const handlePermanentDelete = async (id: string) => {
    destroyYjsDoc(id);
    await deleteNoteMeta(id);
    queryClient.invalidateQueries({ queryKey: ['trash'] });
    queryClient.invalidateQueries({ queryKey: ['notes'] });
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-lg md:text-xl font-semibold mb-6">回收站</h1>
      <TrashList notes={notes} onRestore={handleRestore} onPermanentDelete={handlePermanentDelete} />
    </div>
  );
}
