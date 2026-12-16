import React, { useState } from 'react';

// CodeBlock with copy functionality
const CodeBlock: React.FC<{ code: string; language?: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="my-2 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900 text-slate-100 shadow-xs font-mono text-[11px]"
      dir="ltr"
    >
      <div className="flex items-center justify-between px-3 py-1 bg-slate-800/90 border-b border-slate-700/80 text-[10px] text-slate-300">
        <span className="font-semibold uppercase tracking-wider">{language || 'code'}</span>
        <button
          onClick={handleCopy}
          type="button"
          className="flex items-center gap-1 hover:text-white transition cursor-pointer text-[10px] px-2 py-0.5 rounded bg-slate-700/70 hover:bg-slate-700 border border-slate-600/70"
        >
          <span className="material-symbols-outlined text-[12px]">
            {copied ? 'check' : 'content_copy'}
          </span>
          <span>{copied ? 'کپی شد' : 'کپی'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto leading-relaxed text-emerald-300 font-mono text-[11px]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

// Inline Markdown Parser for bold, italic, inline code, links, strikethrough
export function renderInlineMarkdown(text: string): React.ReactNode {
  if (!text) return null;

  const parts: React.ReactNode[] = [];
  const remaining = text;
  let keyIndex = 0;

  const inlineRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlineRegex.exec(remaining)) !== null) {
    if (match.index > lastIndex) {
      parts.push(remaining.substring(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inline_${keyIndex++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      const code = token.slice(1, -1);
      parts.push(
        <code
          key={key}
          className="bg-[var(--surface-subtle)] text-pink-600 dark:text-pink-400 font-mono text-[11px] px-1.5 py-0.5 rounded-md border border-[var(--border-inner)] font-semibold"
          dir="ltr"
        >
          {code}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      const boldText = token.slice(2, -2);
      parts.push(
        <strong key={key} className="font-extrabold text-[var(--text-primary)]">
          {renderInlineMarkdown(boldText)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const italicText = token.slice(1, -1);
      parts.push(
        <em key={key} className="italic text-[var(--text-secondary)]">
          {renderInlineMarkdown(italicText)}
        </em>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      const strikeText = token.slice(2, -2);
      parts.push(
        <del key={key} className="line-through text-[var(--text-muted)]">
          {renderInlineMarkdown(strikeText)}
        </del>
      );
    } else if (token.startsWith('[') && token.includes('](')) {
      const closeBracket = token.indexOf('](');
      const title = token.slice(1, closeBracket);
      const url = token.slice(closeBracket + 2, -1);
      parts.push(
        <a
          key={key}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 underline font-semibold transition inline-flex items-center gap-0.5"
        >
          <span>{title}</span>
          <span className="material-symbols-outlined text-[10px]">open_in_new</span>
        </a>
      );
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < remaining.length) {
    parts.push(remaining.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

export interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content) return null;

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockLanguage = '';
  let codeBlockLines: string[] = [];

  let listType: 'ul' | 'ol' | 'check' | null = null;
  let listItems: React.ReactNode[] = [];

  const flushList = () => {
    if (!listType || listItems.length === 0) return;
    const key = `list_${elements.length}`;
    if (listType === 'check') {
      elements.push(
        <ul key={key} className="my-1.5 space-y-1 list-none pr-0">
          {listItems}
        </ul>
      );
    } else if (listType === 'ol') {
      elements.push(
        <ol
          key={key}
          className="my-1.5 space-y-1 list-decimal list-inside pr-1 text-[var(--text-primary)] text-xs sm:text-[13px]"
        >
          {listItems}
        </ol>
      );
    } else {
      elements.push(
        <ul
          key={key}
          className="my-1.5 space-y-1 list-disc list-inside pr-1 text-[var(--text-primary)] text-xs sm:text-[13px]"
        >
          {listItems}
        </ul>
      );
    }
    listType = null;
    listItems = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <CodeBlock
            key={`code_${elements.length}`}
            code={codeBlockLines.join('\n')}
            language={codeBlockLanguage}
          />
        );
        inCodeBlock = false;
        codeBlockLines = [];
        codeBlockLanguage = '';
      } else {
        flushList();
        inCodeBlock = true;
        codeBlockLanguage = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      elements.push(<div key={`spacer_${i}`} className="h-1.5" />);
      continue;
    }

    if (/^(\*\*\*|---|___)$/.test(trimmed)) {
      flushList();
      elements.push(<hr key={`hr_${i}`} className="my-2.5 border-t border-[var(--border-inner)]" />);
      continue;
    }

    if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(
        <h1
          key={`h1_${i}`}
          className="text-sm sm:text-base font-black text-[var(--text-primary)] mt-1.5 mb-1 border-b pb-1 border-[var(--border-inner)]"
        >
          {renderInlineMarkdown(trimmed.slice(2))}
        </h1>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={`h2_${i}`} className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1.5 mb-0.5">
          {renderInlineMarkdown(trimmed.slice(3))}
        </h2>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={`h3_${i}`} className="text-xs font-bold text-indigo-700 dark:text-indigo-300 mt-1 mb-0.5">
          {renderInlineMarkdown(trimmed.slice(4))}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('> ')) {
      flushList();
      elements.push(
        <blockquote
          key={`quote_${i}`}
          className="my-1.5 border border-[var(--border-inner)] border-r-4 border-r-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 py-1.5 px-3 rounded-xl text-xs text-[var(--text-secondary)] italic"
        >
          {renderInlineMarkdown(trimmed.slice(2))}
        </blockquote>
      );
      continue;
    }

    const checkMatch = trimmed.match(/^-\s*\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      if (listType !== 'check') {
        flushList();
        listType = 'check';
      }
      const isChecked = checkMatch[1].toLowerCase() === 'x';
      const itemText = checkMatch[2];
      listItems.push(
        <li key={`check_${i}`} className="flex items-start gap-2 text-xs sm:text-[13px]">
          <span
            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
              isChecked
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-[var(--border-inner)] bg-[var(--surface-card)] text-transparent'
            }`}
          >
            <span className="material-symbols-outlined text-[12px]">check</span>
          </span>
          <span className={isChecked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
            {renderInlineMarkdown(itemText)}
          </span>
        </li>
      );
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (listType !== 'ul') {
        flushList();
        listType = 'ul';
      }
      listItems.push(
        <li key={`ul_${i}`} className="leading-relaxed">
          {renderInlineMarkdown(ulMatch[1])}
        </li>
      );
      continue;
    }

    const olMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        flushList();
        listType = 'ol';
      }
      listItems.push(
        <li key={`ol_${i}`} className="leading-relaxed">
          {renderInlineMarkdown(olMatch[2])}
        </li>
      );
      continue;
    }

    flushList();
    elements.push(
      <p key={`p_${i}`} className="leading-relaxed text-xs sm:text-[13px] text-[var(--text-primary)] my-0.5">
        {renderInlineMarkdown(line)}
      </p>
    );
  }

  flushList();

  if (inCodeBlock && codeBlockLines.length > 0) {
    elements.push(
      <CodeBlock
        key="code_end"
        code={codeBlockLines.join('\n')}
        language={codeBlockLanguage}
      />
    );
  }

  return <div className={`markdown-content ${className}`}>{elements}</div>;
};
