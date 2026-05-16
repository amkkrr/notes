'use client';

import type { SyncStatus as SyncStatusType } from '@/lib/types';

const config: Record<SyncStatusType, { label: string; dotClass: string }> = {
  saving: { label: '保存中...', dotClass: 'bg-amber-500 animate-pulse' },
  saved: { label: '已保存', dotClass: 'bg-emerald-500' },
  offline: { label: '离线', dotClass: 'bg-zinc-400' },
  connecting: { label: '连接中...', dotClass: 'bg-amber-500 animate-pulse' },
  connected: { label: '已保存', dotClass: 'bg-emerald-500' },
};

export function SyncStatus({ status }: { status: SyncStatusType }) {
  const c = config[status];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={`size-1.5 rounded-full ${c.dotClass}`} />
      {c.label}
    </span>
  );
}
