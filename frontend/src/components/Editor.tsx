'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import type { Monaco, OnMount } from '@monaco-editor/react';
import { getLanguage } from '@/lib/languages';
import { useTheme } from '@/lib/useTheme';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <p className="p-5 text-sm text-mute">Loading the editor</p>,
});

function setup(monaco: Monaco) {
  // Monaco has no assembly mode, so describe enough NASM to colour it.
  if (!monaco.languages.getLanguages().some((l: { id: string }) => l.id === 'nasm')) {
    monaco.languages.register({ id: 'nasm' });
    monaco.languages.setLanguageConfiguration('nasm', { comments: { lineComment: ';' }, brackets: [['[', ']'], ['(', ')']] });
    monaco.languages.setMonarchTokensProvider('nasm', {
      ignoreCase: true,
      tokenizer: {
        root: [
          [/;.*$/, 'comment'],
          [/'[^']*'|"[^"]*"/, 'string'],
          [/^\s*[.\w]+:/, 'type'],
          [/\b(section|global|extern|equ|times|db|dw|dd|dq|resb|resw|resd|resq|rel|byte|word|dword|qword)\b/, 'keyword'],
          [/\b(r(1[0-5]|[89])[dwb]?|[re]?(ax|bx|cx|dx|si|di|bp|sp)|[abcd][lh])\b/, 'variable'],
          [/\b(0x[0-9a-f]+|\d+)\b/, 'number'],
          [/\b(mov|lea|add|sub|imul|mul|idiv|div|inc|dec|xor|and|or|not|shl|shr|cmp|test|jmp|j[a-z]{1,3}|call|ret|push|pop|syscall|int|nop|loop)\b/, 'keyword'],
        ],
      },
    });
  }
  const shared = { lineHighlightBorder: '#00000000' };
  monaco.editor.defineTheme('cf-light', {
    base: 'vs', inherit: true,
    rules: [
      { token: 'comment', foreground: '706454', fontStyle: 'italic' }, { token: 'keyword', foreground: '2242CC' },
      { token: 'string', foreground: '166534' }, { token: 'number', foreground: 'B02E10' },
      { token: 'type', foreground: '85400E' }, { token: 'variable', foreground: '5C1F0F' },
    ],
    colors: {
      'editor.background': '#FDFCF7', 'editor.foreground': '#1D1814', 'editor.lineHighlightBackground': '#F7F1D9',
      'editor.lineHighlightBorder': shared.lineHighlightBorder, 'editorLineNumber.foreground': '#7E7260',
      'editorLineNumber.activeForeground': '#1D1814', 'editorCursor.foreground': '#1D1814',
    },
  });
  monaco.editor.defineTheme('cf-dark', {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'comment', foreground: '969696', fontStyle: 'italic' }, { token: 'keyword', foreground: '96B0FF' },
      { token: 'string', foreground: '96DCA0' }, { token: 'number', foreground: 'FFA078' },
      { token: 'type', foreground: 'F7E690' }, { token: 'variable', foreground: 'F2C38E' },
    ],
    colors: {
      'editor.background': '#111111', 'editor.foreground': '#FFFFFF', 'editor.lineHighlightBackground': '#1F1F1F',
      'editor.lineHighlightBorder': shared.lineHighlightBorder, 'editorLineNumber.foreground': '#8A8A8A',
      'editorLineNumber.activeForeground': '#FFFFFF', 'editorCursor.foreground': '#FFFFFF',
    },
  });
}

interface Props {
  language: string;
  code: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  onCursor?: (line: number, column: number) => void;
  readOnly?: boolean;
}

export default function Editor({ language, code, onChange, onRun, onCursor, readOnly }: Props) {
  const { theme } = useTheme();
  // Monaco keeps the first callback it is given, so route through a ref.
  const live = useRef({ onRun, onCursor });
  useEffect(() => { live.current = { onRun, onCursor }; });

  const onMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => live.current.onRun?.());
    editor.onDidChangeCursorPosition(e => live.current.onCursor?.(e.position.lineNumber, e.position.column));
  };

  return (
    <MonacoEditor
      height="100%"
      language={getLanguage(language).monaco}
      value={code}
      onChange={v => onChange(v ?? '')}
      theme={theme === 'dark' ? 'cf-dark' : 'cf-light'}
      beforeMount={setup}
      onMount={onMount}
      loading={<p className="p-5 text-sm text-mute">Loading the editor</p>}
      options={{
        readOnly,
        readOnlyMessage: { value: 'The host has turned off editing for guests.' },
        ariaLabel: 'Code editor',
        fontSize: 14,
        lineHeight: 23,
        fontFamily: "var(--font-mono), ui-monospace, monospace",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        tabSize: language === 'javascript' ? 2 : 4,
        automaticLayout: true,
        padding: { top: 14, bottom: 14 },
        wordWrap: 'on',
        overviewRulerLanes: 0,
        overviewRulerBorder: false,
        lineNumbersMinChars: 3,
        scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, alwaysConsumeMouseWheel: false },
        fixedOverflowWidgets: true,
      }}
    />
  );
}
