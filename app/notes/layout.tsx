'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Plus, Trash2, Settings } from 'lucide-react';
import { Navbar } from '@/components/navbar';
import { Sidebar } from '@/components/sidebar';
import { useNotes } from '@/hooks/use-notes';
import { useCreateNote } from '@/hooks/use-create-note';
import { useNoteSearch } from '@/hooks/use-note-search';
import { hasToken } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/search-input';
import { NoteList } from '@/components/note-list';
import { NoteListItem } from '@/components/note-list-item';
import { Sheet, SheetContent, SheetClose } from '@/components/ui/sheet';
import { useScrollHide } from '@/hooks/use-scroll-hide';
import type { LocalNoteMeta } from '@/lib/types';

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const params = useParams();
  const activeId = params?.id as string | undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const { data: notes = [] } = useNotes();
  const searchResults = useNoteSearch(searchQuery);
  const createNote = useCreateNote();
  const [mounted, setMounted] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState('');
  const mobileSearchResults = useNoteSearch(mobileSearchQuery);
  const { hidden, handleScroll } = useScrollHide();

  useEffect(() => {
    setMounted(true);
    if (!hasToken()) {
      router.push('/settings');
    }
  }, [router]);

  if (!mounted) return null;

  const displayNotes = searchQuery.trim()
    ? (searchResults.data ?? [])
    : notes;

  const mobileDisplayNotes = mobileSearchQuery.trim()
    ? (mobileSearchResults.data ?? [])
    : notes;

  return (
    <div className="h-dvh flex flex-col">
      <Navbar
        noteId={activeId}
        onMenuClick={() => setMobileSheetOpen(true)}
      />
      <div className="flex flex-1 overflow-hidden">
      <div className="hidden md:flex">
        <Sidebar
          notes={displayNotes}
          activeId={activeId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectNote={(id) => router.push(`/notes/${id}`)}
          onCreateNote={() => createNote.mutate()}
        />
      </div>
        <main className="flex-1 flex flex-col overflow-hidden">
          {children}
        </main>
      </div>
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent side="left" className="w-[280px] p-0 sm:max-w-[280px]">
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto" onScroll={handleScroll}>
              <div className={`sticky top-0 z-10 bg-background transition-transform duration-200 ${
                hidden ? '-translate-y-full' : 'translate-y-0'
              }`}>
                <div className="p-3 space-y-3">
                  <SearchInput value={mobileSearchQuery} onChange={setMobileSearchQuery} />
                  <Button className="w-full" onClick={() => { createNote.mutate(); setMobileSheetOpen(false); }}>
                    <Plus className="size-4 mr-1.5" /> 新建笔记
                  </Button>
                </div>
              </div>
              {mobileDisplayNotes.map((note) => (
                <NoteListItem
                  key={note.id}
                  note={note}
                  active={note.id === activeId}
                  onClick={() => {
                    setMobileSheetOpen(false);
                    router.push(`/notes/${note.id}`);
                  }}
                />
              ))}
            </div>
            <nav className="border-t border-border p-2 space-y-1 shrink-0">
              <Button variant="ghost" className="w-full justify-start text-sm h-11" asChild>
                <a onClick={() => setMobileSheetOpen(false)} href="/trash"><Trash2 className="size-4 mr-2" /> 回收站</a>
              </Button>
              <Button variant="ghost" className="w-full justify-start text-sm h-11" asChild>
                <a onClick={() => setMobileSheetOpen(false)} href="/settings"><Settings className="size-4 mr-2" /> 设置</a>
              </Button>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
      {!activeId && (
        <button
          className="md:hidden fixed bottom-6 right-6 size-14 rounded-full shadow-lg bg-primary text-primary-foreground flex items-center justify-center z-50 active:scale-95 transition-transform"
          onClick={() => createNote.mutate()}
          aria-label="新建笔记"
        >
          <Plus className="size-6" />
        </button>
      )}
    </div>
  );
}
