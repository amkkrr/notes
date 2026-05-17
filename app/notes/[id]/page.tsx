'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useYjsDoc } from '@/hooks/use-yjs-doc';
import { MarkdownEditor } from '@/components/markdown-editor';
import { EditorToolbar } from '@/components/editor-toolbar';
import { useNotes } from '@/hooks/use-notes';
import { useDeleteNote } from '@/hooks/use-delete-note';
import { updateCanonical } from '@/lib/api';
import { exportCanonical, getTitle, getExcerpt } from '@/lib/yjs/canonical';
import { putNoteMeta } from '@/lib/db';
import { CANONICAL_DEBOUNCE_MS } from '@/lib/constants';

export default function NotePage() {
  const params = useParams();
  const router = useRouter();
  const noteId = params?.id as string;
  const { doc, ytext } = useYjsDoc(noteId);
  const { data: notes } = useNotes();
  const { softDelete } = useDeleteNote();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDeletingRef = useRef(false);
  const wordCount = ytext ? ytext.toString().length : 0;

  const handleCanonicalFlush = useCallback(() => {
    if (!doc || !noteId) return;
    const text = exportCanonical(doc);
    const title = getTitle(doc);
    const excerpt = getExcerpt(doc);
    const now = new Date().toISOString();

    putNoteMeta({
      id: noteId,
      title,
      excerpt,
      updatedAt: now,
      createdAt: notes?.find((n) => n.id === noteId)?.createdAt ?? now,
      deleted: false,
      syncStatus: 'pending',
    });

    updateCanonical(noteId, { title, canonical_markdown: text, updatedAt: now }).catch(() => {
      // offline — will sync on reconnect
    });
  }, [doc, noteId, notes]);

  useEffect(() => {
    if (!doc || !ytext) return;
    const observer = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(handleCanonicalFlush, CANONICAL_DEBOUNCE_MS);
    };
    ytext.observe(observer);
    return () => {
      ytext.unobserve(observer);
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        if (!isDeletingRef.current) {
          handleCanonicalFlush();
        }
      }
    };
  }, [doc, ytext, handleCanonicalFlush]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isDeletingRef.current) handleCanonicalFlush();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [handleCanonicalFlush]);

  if (!noteId) return null;

  const handleDelete = () => {
    isDeletingRef.current = true;
    softDelete.mutate(noteId);
    router.push('/notes');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-muted md:bg-background">
      <div className="flex-1 overflow-hidden md:overflow-y-auto mx-4 md:mx-0 my-3 md:my-0 rounded-xl md:rounded-none border border-border md:border-0 bg-background">
        <MarkdownEditor ytext={ytext ?? null} className="h-full" />
      </div>
      <EditorToolbar wordCount={wordCount} onDelete={handleDelete} />
    </div>
  );
}
