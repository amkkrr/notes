'use client';

import { Menu, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { SyncStatus } from '@/components/sync-status';
import { useSyncStatus } from '@/hooks/use-sync-status';
import type { SyncStatus as SyncStatusType } from '@/lib/types';

export function Navbar({
  title,
  noteId,
  onMenuClick,
}: {
  title?: string;
  noteId?: string;
  onMenuClick?: () => void;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const syncStatus = useSyncStatus(noteId) as SyncStatusType;

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-background/80 backdrop-blur sticky top-0 z-10">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <Button variant="ghost" size="icon" className="size-8 md:hidden" onClick={onMenuClick}>
            <Menu className="size-5" />
          </Button>
        )}
        <h1 className="text-sm font-semibold">{title || 'Notes'}</h1>
      </div>
      <div className="flex items-center gap-3">
        {noteId && <SyncStatus status={syncStatus} />}
        <Button variant="ghost" size="icon" className="size-8" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
          {resolvedTheme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </Button>
      </div>
    </header>
  );
}
