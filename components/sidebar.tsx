'use client';

import { Plus, Trash2, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/search-input';
import { NoteList } from '@/components/note-list';
import type { LocalNoteMeta } from '@/lib/types';

export function Sidebar({
  notes,
  activeId,
  searchQuery,
  onSearchChange,
  onSelectNote,
  onCreateNote,
}: {
  notes: LocalNoteMeta[];
  activeId?: string;
  searchQuery: string;
  onSearchChange: (v: string) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
}) {
  return (
    <aside className="w-[280px] border-r border-border flex flex-col bg-background">
      <div className="p-3 space-y-3">
        <SearchInput value={searchQuery} onChange={onSearchChange} />
        <Button className="w-full" onClick={onCreateNote}>
          <Plus className="size-4 mr-1.5" /> 新建笔记
        </Button>
      </div>
      <NoteList notes={notes} activeId={activeId} onSelect={onSelectNote} />
      <nav className="border-t border-border p-2 space-y-1">
        <Button variant="ghost" className="w-full justify-start text-sm" asChild>
          <a href="/trash"><Trash2 className="size-4 mr-2" /> 回收站</a>
        </Button>
        <Button variant="ghost" className="w-full justify-start text-sm" asChild>
          <a href="/settings"><Settings className="size-4 mr-2" /> 设置</a>
        </Button>
      </nav>
    </aside>
  );
}
