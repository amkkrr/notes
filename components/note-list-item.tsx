'use client';

import type { LocalNoteMeta } from '@/lib/types';
import { formatRelativeTime } from '@/lib/formatters';

export function NoteListItem({
  note,
  active,
  onClick,
}: {
  note: LocalNoteMeta;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      className={`px-3 py-3 min-h-[44px] cursor-pointer hover:bg-muted/50 border-b border-border ${
        active ? 'bg-muted border-l-2 border-l-primary' : ''
      }`}
      onClick={onClick}
    >
      <div className="text-sm font-medium truncate">
        {note.title || <span className="text-muted-foreground italic">无标题笔记</span>}
      </div>
      <div className="mt-1 text-[13px] text-muted-foreground line-clamp-2">
        {note.excerpt}
      </div>
      <div className="mt-1.5 text-xs text-muted-foreground">
        {formatRelativeTime(note.updatedAt)}
      </div>
    </div>
  );
}
