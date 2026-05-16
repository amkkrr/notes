'use client';

import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function EmptyState({ onCreate }: { onCreate?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 md:py-16 space-y-3">
      <FileText className="size-12 text-muted-foreground" />
      <div className="text-base font-semibold">还没有笔记</div>
      <div className="text-sm text-muted-foreground">创建第一篇笔记开始使用</div>
      {onCreate && <Button onClick={onCreate}>新建笔记</Button>}
    </div>
  );
}
