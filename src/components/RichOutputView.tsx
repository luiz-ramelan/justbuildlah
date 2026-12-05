'use client';

import React from 'react';
import { ArenaPersonaMode, OutputContractMode } from '@/types/arena';

interface RichOutputViewProps {
  text: string;
  personaMode: ArenaPersonaMode;
  outputContract: OutputContractMode;
}

/**
 * Renders friendly formatted headings, bullets, and bold highlights in Builders Freeform mode,
 * and crisp tabular monospace JSON/code in Developers or Strict JSON mode.
 */
export function RichOutputView({
  text,
  personaMode,
  outputContract,
}: RichOutputViewProps) {
  if (outputContract === 'json_schema' || personaMode === 'developers') {
    let formatted = text;
    if (outputContract === 'json_schema') {
      try {
        const cleaned = text
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        formatted = JSON.stringify(JSON.parse(cleaned), null, 2);
      } catch {
        formatted = text;
      }
    }
    return (
      <pre className="font-mono text-xs whitespace-pre-wrap break-words leading-relaxed text-[var(--fg)]">
        {formatted}
      </pre>
    );
  }

  // Builders friendly rich-text formatter
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-[var(--fg)]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1.5" />;

        if (line.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="font-bold text-sm pt-1.5 text-[var(--fg)]"
            >
              {renderInlineBold(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ') || line.startsWith('# ')) {
          return (
            <h3
              key={idx}
              className="font-extrabold text-[15px] pt-2 text-[var(--fg)]"
            >
              {renderInlineBold(line.replace(/^#+\s*/, ''))}
            </h3>
          );
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[var(--brand)] font-bold mt-0.5">•</span>
              <span className="flex-1 text-[var(--fg-secondary)]">
                {renderInlineBold(line.replace(/^[-*•]\s+/, ''))}
              </span>
            </div>
          );
        }
        if (/^\d+[.)]\s+/.test(line)) {
          const match = line.match(/^(\d+[.)])\s+(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-bold text-xs px-1.5 py-0.5 rounded-md bg-[var(--brand-soft)] text-[var(--brand)] shrink-0">
                {match?.[1]}
              </span>
              <span className="flex-1 text-[var(--fg-secondary)]">
                {renderInlineBold(match?.[2] || line)}
              </span>
            </div>
          );
        }

        return (
          <p key={idx} className="text-[var(--fg-secondary)]">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

function renderInlineBold(str: string): React.ReactNode {
  const parts = str.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[var(--fg)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}
