'use client';

import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import { useTheme } from 'next-themes';
import * as Y from 'yjs';
import { yCollab } from 'y-codemirror.next';

export function MarkdownEditor({
  ytext,
  className,
}: {
  ytext: Y.Text | null;
  className?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!editorRef.current || !ytext) return;

    const extensions = [
      basicSetup,
      EditorView.lineWrapping,
      markdown({ base: markdownLanguage }),
      resolvedTheme === 'dark' ? oneDark : [],
      yCollab(ytext, null),
      EditorView.theme({
        '&': { height: '100%' },
        '.cm-scroller': { overflow: 'auto', fontFamily: 'inherit' },
        '.cm-content': { fontFamily: 'var(--font-sans)', fontSize: '14px', padding: '24px 32px' },
        '.cm-gutters': { display: 'none' },
        '.cm-line': { lineHeight: '1.7' },
        '&.cm-focused': { outline: 'none' },
      }),
    ].flat();

    const state = EditorState.create({
      doc: ytext.toString(),
      extensions,
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [ytext, resolvedTheme]);

  return <div ref={editorRef} className={className} />;
}
