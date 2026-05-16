'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateNote } from '@/hooks/use-create-note';

export default function NewNotePage() {
  const router = useRouter();
  const createNote = useCreateNote();

  useEffect(() => {
    createNote.mutate(undefined, {
      onSuccess: (id) => {
        router.replace(`/notes/${id}`);
      },
    });
  }, []);

  return null;
}
