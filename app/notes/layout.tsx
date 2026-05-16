'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from '@/components/navbar';
import { Sidebar } from '@/components/sidebar';
import { useNotes } from '@/hooks/use-notes';
import { useCreateNote } from '@/hooks/use-create-note';
import { useNoteSearch } from '@/hooks/use-note-search';
import { hasToken } from '@/lib/auth';

const queryClient = new QueryClient();

function NotesLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const params = useParams();
  const activeId = params?.id as string | undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const { data: notes = [], isLoading } = useNotes();
  const searchResults = useNoteSearch(searchQuery);
  const createNote = useCreateNote();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!hasToken()) {
      router.push('/settings');
    }
  }, [router]);

  if (!mounted) return null;

  const displayNotes = searchQuery.trim()
    ? (searchResults.data ?? notes)
    : notes;

  return (
    <div className="h-dvh flex flex-col">
      <Navbar
        noteId={activeId}
        onMenuClick={() => {/* mobile drawer toggle */}}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          notes={displayNotes}
          activeId={activeId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectNote={(id) => router.push(`/notes/${id}`)}
          onCreateNote={() => createNote.mutate()}
        />
        <main className="flex-1 flex flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function NotesRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <NotesLayout>{children}</NotesLayout>
    </QueryClientProvider>
  );
}
