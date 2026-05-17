'use client';

import { Trash2 } from 'lucide-react';
import { formatWordCount } from '@/lib/formatters';

export function EditorToolbar({
  wordCount,
  onDelete,
}: {
  wordCount: number;
  onDelete?: () => void;
}) {
  return (
    <div className="border-t border-border px-4 md:px-6 py-2 text-xs text-muted-foreground flex items-center justify-between">
      <span>{formatWordCount(String(wordCount))}</span>
      <div className="flex items-center gap-3">
        <span>Markdown</span>
        {onDelete && (
          <button
            onClick={onDelete}
            className="text-muted-foreground hover:text-destructive transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="删除笔记"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
