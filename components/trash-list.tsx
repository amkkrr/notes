'use client';

import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LocalNoteMeta } from '@/lib/types';

export function TrashList({
  notes,
  onRestore,
  onPermanentDelete,
}: {
  notes: LocalNoteMeta[];
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}) {
  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 md:py-16 space-y-3">
        <Trash2 className="size-12 text-muted-foreground" />
        <div className="text-base font-semibold">回收站是空的</div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {notes.map((note) => (
        <div key={note.id} className="flex items-center justify-between px-4 py-3 min-h-[44px] border-b border-border">
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{note.title || '无标题笔记'}</div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Button variant="outline" size="sm" className="min-h-[44px]" onClick={() => onRestore(note.id)}>恢复</Button>
            <Button variant="destructive" size="sm" className="min-h-[44px]" onClick={() => onPermanentDelete(note.id)}>永久删除</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
