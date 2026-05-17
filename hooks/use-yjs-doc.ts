'use client';

import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { retainYjsDoc, releaseYjsDoc, getYText } from '@/lib/yjs/provider';

export function useYjsDoc(noteId: string | undefined) {
  const [doc, setDoc] = useState<Y.Doc | null>(null);

  useEffect(() => {
    if (!noteId) {
      setDoc(null);
      return;
    }
    const d = retainYjsDoc(noteId);
    setDoc(d);
    return () => {
      releaseYjsDoc(noteId);
    };
  }, [noteId]);

  const ytext = doc ? getYText(doc) : null;

  return { doc, ytext };
}