'use client';

import { NoteList } from '@/components/note-list';
import { useRouter } from 'next/navigation';
import { useNotes } from '@/hooks/use-notes';
import { EmptyState } from '@/components/empty-state';
import { useCreateNote } from '@/hooks/use-create-note';
import { useEffect } from 'react';

export default function NotesPage() {
  const router = useRouter();
  const { data: notes = [] } = useNotes();
  const createNote = useCreateNote();

  useEffect(() => {
    if (window.innerWidth >= 768 && notes.length > 0) {
      router.replace(`/notes/${notes[0].id}`);
    }
  }, [notes, router]);

  if (notes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <EmptyState onCreate={() => createNote.mutate()} />
      </div>
    );
  }

  return (
    <>
      {/* Mobile: note list full screen */}
      <div className="md:hidden flex-1 flex flex-col overflow-hidden">
        <NoteList
          notes={notes}
          onSelect={(id) => router.push(`/notes/${id}`)}
        />
      </div>
      {/* Desktop: select a note hint */}
      <div className="hidden md:flex flex-1 items-center justify-center text-sm text-muted-foreground">
        选择一篇笔记开始编辑
      </div>
    </>
  );
}
