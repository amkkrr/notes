import * as Y from 'yjs';
import { getYText } from './provider';
import { deriveTitle } from '@/lib/formatters';

export function exportCanonical(doc: Y.Doc): string {
  return getYText(doc).toString();
}

export function getTitle(doc: Y.Doc): string {
  return deriveTitle(exportCanonical(doc));
}

export function getExcerpt(doc: Y.Doc, max = 100): string {
  const text = exportCanonical(doc);
  return text.replace(/^#+\s+/gm, '').trim().slice(0, max).replace(/\n/g, ' ');
}
