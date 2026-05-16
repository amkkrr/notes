export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return '刚刚';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  const months = Math.floor(days / 30);
  return `${months} 个月前`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatWordCount(text: string): string {
  const count = text.length;
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万`;
  return `${count} 字`;
}

export function deriveTitle(text: string): string {
  const firstLine = text.split('\n')[0]?.trim() || '';
  return firstLine.replace(/^#\s+/, '').slice(0, 100) || '无标题笔记';
}

export function deriveExcerpt(text: string, max = 100): string {
  return text.replace(/^#+\s+/gm, '').trim().slice(0, max).replace(/\n/g, ' ');
}
