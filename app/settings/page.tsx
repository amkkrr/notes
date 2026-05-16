'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { TokenInput } from '@/components/token-input';
import { getToken, setToken, clearToken } from '@/lib/auth';
import { Trash2 } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const [token, setTokenState] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setTokenState(getToken() ?? '');
  }, []);

  const handleSave = () => {
    if (token.trim()) {
      setToken(token.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.push('/notes');
    }
  };

  const handleClear = () => {
    clearToken();
    setTokenState('');
    if (typeof window !== 'undefined') {
      indexedDB.databases().then((dbs) => {
        dbs.forEach((db) => {
          if (db.name) indexedDB.deleteDatabase(db.name);
        });
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 space-y-8">
      <h1 className="text-lg md:text-xl font-semibold">设置</h1>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-medium">鉴权</h2>
        <TokenInput value={token} onChange={setTokenState} />
        <p className="text-[13px] text-muted-foreground">
          连接到 Cloudflare Workers 后端使用。
        </p>
        <Button onClick={handleSave}>{saved ? '已保存' : '保存'}</Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-medium">外观</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">系统</Button>
          <Button variant="outline" size="sm">浅色</Button>
          <Button variant="outline" size="sm">深色</Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-medium">关于</h2>
        <p className="text-sm text-muted-foreground">版本: 1.0.0</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs uppercase tracking-wide text-muted-foreground font-medium text-destructive">危险操作</h2>
        <Button variant="destructive" onClick={handleClear}>
          <Trash2 className="size-4 mr-1.5" /> 清除本地数据
        </Button>
        <p className="text-[13px] text-muted-foreground">⚠️ 清除后本地离线数据将丢失</p>
      </section>
    </div>
  );
}
