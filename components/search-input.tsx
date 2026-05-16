'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <Input
        className="h-11 md:h-9 pl-9 text-base md:text-sm"
        placeholder="搜索笔记..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
