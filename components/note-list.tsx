'use client';

import type { LocalNoteMeta } from '@/lib/types';
import { NoteListItem } from '@/components/note-list-item';

export function NoteList({
  notes,
  activeId,
  onSelect,
}: {
  notes: LocalNoteMeta[];
  activeId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto">
      {notes.map((note) => (
        <NoteListItem
          key={note.id}
          note={note}
          active={note.id === activeId}
          onClick={() => onSelect(note.id)}
        />
      ))}
    </div>
  );
}
