'use client';

import { formatWordCount } from '@/lib/formatters';

export function EditorToolbar({ wordCount }: { wordCount: number }) {
  return (
    <div className="border-t border-border px-4 md:px-6 py-2 text-xs text-muted-foreground flex items-center justify-between">
      <span>{formatWordCount(String(wordCount))}</span>
      <span>Markdown</span>
    </div>
  );
}
