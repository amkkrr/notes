// SPEC-001 §3.2: LocalNoteMeta
export interface LocalNoteMeta {
  id: string;
  title: string;
  excerpt: string;
  updatedAt: string;
  createdAt: string;
  deleted: boolean;
  syncStatus: 'synced' | 'pending' | 'local_only';
}

// SPEC-001 §5.2: REST API types
export interface NoteDTO {
  id: string;
  title: string;
  excerpt: string;
  updatedAt: string;
  createdAt: string;
  deleted: 0 | 1;
}

export interface NotesListResponse {
  notes: NoteDTO[];
}

export interface CreateNoteRequest {
  id: string;
  title: string;
  canonical_markdown: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateCanonicalRequest {
  title: string;
  canonical_markdown: string;
  updatedAt: string;
}

export interface PatchNoteRequest {
  deleted: 0 | 1;
}

export interface SearchResponse {
  notes: NoteDTO[];
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    status: number;
  };
}

export interface NoteDetailDTO {
  id: string;
  title: string;
  canonical_markdown: string;
  updatedAt: string;
  createdAt: string;
}

// SPEC-001 §7.4: Sync status
export type SyncStatus = 'connecting' | 'connected' | 'offline' | 'saving' | 'saved';
