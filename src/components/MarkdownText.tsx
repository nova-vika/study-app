import React from 'react';

interface MarkdownTextProps {
  content: string;
  className?: string;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded px-1.5 py-0.5 text-[0.85em] font-mono-num bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic opacity-90">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export const MarkdownText: React.FC<MarkdownTextProps> = ({ content, className = '' }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    if (rawLine.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <pre
            key={`cb-${i}`}
            className="my-2.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 text-xs font-mono-num leading-relaxed text-[var(--text-primary)]"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }

    const line = rawLine.trim();
    if (!line) {
      elements.push(<div key={`sp-${i}`} className="h-2" />);
    } else if (line === '---') {
      elements.push(<hr key={`hr-${i}`} className="my-3 border-[var(--border-subtle)]" />);
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="mt-2 mb-1.5 font-display text-base font-bold text-[var(--text-primary)]">
          {renderInline(line.slice(3), `h2-${i}`)}
        </h2>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="mt-2.5 mb-1 text-sm font-semibold text-[var(--accent-cyan)]">
          {renderInline(line.slice(4), `h3-${i}`)}
        </h3>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="my-1.5 rounded-r-lg border-l-2 border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] px-3 py-1.5 text-sm text-[var(--text-secondary)]"
        >
          {renderInline(line.slice(2), `bq-${i}`)}
        </blockquote>
      );
    } else if (/^[-•*]\s+/.test(line)) {
      elements.push(
        <div key={`ul-${i}`} className="flex gap-2 pl-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
          <div>{renderInline(line.replace(/^[-•*]\s+/, ''), `ul-${i}`)}</div>
        </div>
      );
    } else if (/^\d+\.\s+/.test(line)) {
      const m = line.match(/^(\d+\.)\s+(.*)$/);
      elements.push(
        <div key={`ol-${i}`} className="flex gap-2 pl-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          <span className="shrink-0 font-mono-num text-xs font-semibold text-[var(--accent-primary)] mt-0.5">
            {m?.[1]}
          </span>
          <div>{renderInline(m?.[2] || '', `ol-${i}`)}</div>
        </div>
      );
    } else {
      elements.push(
        <p key={`p-${i}`} className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {renderInline(line, `p-${i}`)}
        </p>
      );
    }
  }

  return <div className={`space-y-0.5 ${className}`}>{elements}</div>;
};
