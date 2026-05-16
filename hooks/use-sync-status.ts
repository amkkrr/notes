'use client';

import { useEffect, useState } from 'react';
import type { SyncStatus } from '@/lib/types';
import { docCache } from '@/lib/yjs/provider';

export function useSyncStatus(noteId: string | undefined): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>('offline');

  useEffect(() => {
    if (!noteId) {
      setStatus('offline');
      return;
    }

    const check = () => {
      const cached = docCache.get(noteId);
      if (!cached) {
        setStatus('offline');
        return;
      }
      const { provider } = cached;
      if (!provider) {
        setStatus('offline');
        return;
      }
      setStatus(provider.wsconnected ? 'connected' : 'offline');
    };

    check();
    const interval = setInterval(check, 1000);
    return () => clearInterval(interval);
  }, [noteId]);

  return status;
}
