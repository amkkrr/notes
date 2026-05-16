import { openDB, type IDBPDatabase } from 'idb';
import type { LocalNoteMeta } from '@/lib/types';
import { DB, NOTES_STORE, REVISIONS_STORE, DB_VERSION } from '@/lib/constants';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(NOTES_STORE)) {
          db.createObjectStore(NOTES_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(REVISIONS_STORE)) {
          db.createObjectStore(REVISIONS_STORE, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllNotesMeta(): Promise<LocalNoteMeta[]> {
  const db = await getDb();
  const all = await db.getAll(NOTES_STORE);
  return all.filter((n: LocalNoteMeta) => !n.deleted)
    .sort((a: LocalNoteMeta, b: LocalNoteMeta) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getTrashNotesMeta(): Promise<LocalNoteMeta[]> {
  const db = await getDb();
  const all = await db.getAll(NOTES_STORE);
  return all.filter((n: LocalNoteMeta) => n.deleted)
    .sort((a: LocalNoteMeta, b: LocalNoteMeta) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function putNoteMeta(meta: LocalNoteMeta): Promise<void> {
  const db = await getDb();
  await db.put(NOTES_STORE, meta);
}

export async function deleteNoteMeta(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(NOTES_STORE, id);
}

export async function clearAllMeta(): Promise<void> {
  const db = await getDb();
  await db.clear(NOTES_STORE);
}

export async function searchLocalNotes(query: string): Promise<LocalNoteMeta[]> {
  const all = await getAllNotesMeta();
  const q = query.toLowerCase();
  return all.filter(
    (n) => n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q),
  );
}
