'use client';

import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Y from 'yjs';
import { createYjsDoc, destroyYjsDoc, getYText } from '@/lib/yjs/provider';

async function loadDoc({ noteId }: { noteId: string }): Promise<Y.Doc> {
  return createYjsDoc(noteId);
}

export function useYjsDoc(noteId: string | undefined) {
  const { data: doc } = useQuery({
    queryKey: ['yjs-doc', noteId],
    queryFn: () => loadDoc({ noteId: noteId! }),
    enabled: !!noteId,
    staleTime: Infinity,
  });

  useEffect(() => {
    return () => {
      if (noteId) destroyYjsDoc(noteId);
    };
  }, [noteId]);

  const ytext = doc ? getYText(doc) : null;

  return { doc, ytext };
}
