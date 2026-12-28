import { Fragment } from 'react';

const KEYWORDS: Record<string, string> = {
  python: 'for in range def return if else import from print while',
  javascript: 'const let for of return if else function new require',
  cpp: 'int const for return include std void auto',
  c: 'int for return include void char if while',
  java: 'public static void class int for return new String',
  php: 'for echo if else return function',
  assembly: 'section global mov lea add sub inc cmp jle xor syscall rel db equ',
};

/** Small one-pass highlighter for the landing page, so it needs no editor download. */
export function highlight(code: string, lang: string) {
  const comment = lang === 'python' ? '#[^\\n]*' : lang === 'assembly' ? ';[^\\n]*' : '\\/\\/[^\\n]*';
  const re = new RegExp(`("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|<iostream>|<string>|<stdio\\.h>)|(${comment})|\\b(\\d+)\\b|\\b(${KEYWORDS[lang].split(' ').join('|')})\\b`, 'g');
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of Array.from(code.matchAll(re))) {
    const at = m.index ?? 0;
    out.push(<Fragment key={`t${at}`}>{code.slice(last, at)}</Fragment>);
    out.push(<span key={at} className={m[1] ? 'tk-s' : m[2] ? 'tk-c' : m[3] ? 'tk-n' : 'tk-k'}>{m[0]}</span>);
    last = at + m[0].length;
  }
  out.push(<Fragment key="end">{code.slice(last)}</Fragment>);
  return out;
}
