export const DB = 'notes-db';
export const NOTES_STORE = 'notes_meta';
export const REVISIONS_STORE = 'revisions';
export const DB_VERSION = 1;

export const MAX_REVISIONS = 10;
export const CANONICAL_DEBOUNCE_MS = 2000;
export const SEARCH_DEBOUNCE_MS = 300;
export const WS_HEARTBEAT_INTERVAL_MS = 30000;

export const AUTH_TOKEN_KEY = 'notes_auth_token';

export const SYNC_STATUS_LABELS: Record<string, string> = {
  saving: '保存中...',
  saved: '已保存',
  offline: '离线',
  connecting: '连接中...',
  error: '同步失败',
} as const;
