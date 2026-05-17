import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { WebsocketProvider } from 'y-websocket';
import type { SyncStatus } from '@/lib/types';
import { getToken } from '@/lib/auth';
import { fetchNote } from '@/lib/api';

let wsBase: string | null = null;
function getWsBase(): string {
  if (!wsBase) {
    wsBase = typeof window !== 'undefined'
      ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`
      : '';
  }
  return wsBase;
}

const docCache = new Map<string, { doc: Y.Doc; provider: WebsocketProvider | null; indexeddb: IndexeddbPersistence }>();

export function createYjsDoc(noteId: string): Y.Doc {
  const cached = docCache.get(noteId);
  if (cached) return cached.doc;

  const doc = new Y.Doc();
  const indexeddb = new IndexeddbPersistence(`yjs-${noteId}`, doc);

  let provider: WebsocketProvider | null = null;
  const token = getToken();
  if (token) {
    provider = new WebsocketProvider(
      getWsBase() + '/api/sync',
      noteId,
      doc,
      { params: { token } },
    );
  }

  docCache.set(noteId, { doc, provider, indexeddb });

  // 回填：IndexedDB 空时从 D1 拉取 canonical_markdown 初始化 Y.Text
  indexeddb.whenSynced.then(() => {
    const ytext = doc.getText('content');
    if (ytext.length > 0) return;
    return fetchNote(noteId).then((note) => {
      if (note.canonical_markdown) {
        doc.transact(() => {
          ytext.insert(0, note.canonical_markdown);
        });
      }
    }).catch(() => {});
  });

  return doc;
}

export function destroyYjsDoc(noteId: string): void {
  const cached = docCache.get(noteId);
  if (!cached) return;
  cached.provider?.disconnect();
  cached.indexeddb.destroy();
  cached.doc.destroy();
  docCache.delete(noteId);
}

export function getYText(doc: Y.Doc): Y.Text {
  return doc.getText('content');
}

export function getSyncStatus(noteId: string): SyncStatus {
  const cached = docCache.get(noteId);
  if (!cached) return 'offline';
  const { provider } = cached;
  if (!provider) return 'offline';
  switch (provider.wsconnected) {
    case true: return 'connected';
    case false: return 'offline';
    default: return 'connecting';
  }
}

const destroyTimers = new Map<string, ReturnType<typeof setTimeout>>();
const DESTROY_DELAY = 60_000;

export function retainYjsDoc(noteId: string): Y.Doc {
  const timer = destroyTimers.get(noteId);
  if (timer) {
    clearTimeout(timer);
    destroyTimers.delete(noteId);
  }
  return createYjsDoc(noteId);
}

export function releaseYjsDoc(noteId: string): void {
  const existing = destroyTimers.get(noteId);
  if (existing) clearTimeout(existing);
  destroyTimers.set(noteId, setTimeout(() => {
    destroyTimers.delete(noteId);
    destroyYjsDoc(noteId);
  }, DESTROY_DELAY));
}

export { docCache };
