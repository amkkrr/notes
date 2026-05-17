'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { TrashList } from '@/components/trash-list';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getTrashNotesMeta } from '@/lib/db';
import { patchNote, fetchNotes } from '@/lib/api';
import { putNoteMeta, deleteNoteMeta } from '@/lib/db';
import { destroyYjsDoc } from '@/lib/yjs/provider';
import { ArrowLeft } from 'lucide-react';
import type { LocalNoteMeta } from '@/lib/types';

export default function TrashPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: notes = [] } = useQuery({
    queryKey: ['trash'],
    queryFn: getTrashNotesMeta,
  });

  const handleRestore = async (id: string) => {
    const existing = notes.find((n) => n.id === id);
    const now = new Date().toISOString();
    await putNoteMeta({
      id,
      title: existing?.title ?? '',
      excerpt: existing?.excerpt ?? '',
      updatedAt: now,
      createdAt: existing?.createdAt ?? now,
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
      <Link href="/notes" className="md:hidden inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-2 min-h-[44px]">
        <ArrowLeft className="size-4" /> 返回笔记
      </Link>
      <h1 className="text-lg md:text-xl font-semibold mb-6">回收站</h1>
      <TrashList notes={notes} onRestore={handleRestore} onPermanentDelete={handlePermanentDelete} />
    </div>
  );
}
