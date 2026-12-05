'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildSafePreviewSrcDoc, extractHtmlDocument } from '@/lib/htmlPreview';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  Loader2,
  Maximize2,
  RefreshCw,
} from 'lucide-react';

interface HtmlLivePreviewProps {
  rawOutput: string;
  modelName: string;
  isStreaming: boolean;
  onOpenFullscreen: () => void;
}

const VIRTUAL_WIDTH = 1200;
const VIRTUAL_HEIGHT = 820;

export function HtmlLivePreview({
  rawOutput,
  modelName,
  isStreaming,
  onOpenFullscreen,
}: HtmlLivePreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(320);
  const [codeExpanded, setCodeExpanded] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const extracted = useMemo(() => extractHtmlDocument(rawOutput), [rawOutput]);
  const srcDoc = useMemo(() => {
    // Only build/refresh iframe when complete or when substantial body HTML is present
    if (!extracted.hasHtmlStructure) return '';
    if (isStreaming && !extracted.isComplete) return '';
    return buildSafePreviewSrcDoc(rawOutput);
  }, [extracted.hasHtmlStructure, extracted.isComplete, isStreaming, rawOutput]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 40) setContainerWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.max(0.15, Math.min(1, containerWidth / VIRTUAL_WIDTH));
  const scaledHeight = Math.max(170, Math.round(VIRTUAL_HEIGHT * scale));

  return (
    <div className="space-y-2.5">
      {/* === 1ST OUTPUT: GENERATED HTML/CSS/JS CODE === */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-[var(--border)] bg-[var(--surface)] text-[11px]">
          <button
            type="button"
            onClick={() => setCodeExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)] cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-[var(--brand)]" />
            <span>1. Code</span>
            <span className="font-mono text-[10px] font-normal text-[var(--fg-muted)]">
              ({extracted.lineCount} lines)
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            {extracted.isComplete ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3 h-3" /> Complete
              </span>
            ) : isStreaming ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-indigo-500">
                <Loader2 className="w-3 h-3 animate-spin" /> Writing...
              </span>
            ) : null}

            <button
              type="button"
              disabled={!extracted.html}
              onClick={async () => {
                await navigator.clipboard.writeText(extracted.html || rawOutput);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1600);
              }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[10px] text-[var(--fg-secondary)] hover:text-[var(--fg)] cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-2.5 h-2.5 text-emerald-500" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-2.5 h-2.5" /> Copy
                </>
              )}
            </button>
          </div>
        </div>

        {codeExpanded && (
          <pre className="max-h-36 overflow-y-auto p-2.5 text-[10.5px] font-mono leading-relaxed text-[var(--fg-secondary)] whitespace-pre-wrap break-all">
            {extracted.html || rawOutput}
          </pre>
        )}
      </div>

      {/* === 2ND OUTPUT: SCALED 1200px VIRTUAL-VIEWPORT LIVE RENDERED UI === */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-[var(--border)] bg-[var(--surface)] text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
            <Eye className="w-3.5 h-3.5 text-emerald-500" />
            <span>2. Rendered UI</span>
            <span className="font-mono text-[10px] font-normal text-[var(--fg-muted)]">
              (1200px fit)
            </span>
          </span>

          <div className="flex items-center gap-1">
            {srcDoc && (
              <>
                <button
                  type="button"
                  onClick={() => setIframeKey((k) => k + 1)}
                  className="p-1 rounded hover:bg-[var(--surface-2)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  title="Replay UI animations"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={onOpenFullscreen}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--brand)] text-[var(--brand-fg)] text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  title="Test animations & interactions fullscreen"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                  Fullscreen
                </button>
              </>
            )}
          </div>
        </div>

        <div
          ref={containerRef}
          className="relative w-full overflow-hidden bg-white"
          style={{ height: `${scaledHeight}px` }}
        >
          {srcDoc ? (
            <iframe
              key={iframeKey}
              title={`${modelName} Live Rendered UI`}
              srcDoc={srcDoc}
              sandbox="allow-scripts"
              loading="lazy"
              className="border-0 bg-white block"
              style={{
                width: `${VIRTUAL_WIDTH}px`,
                height: `${VIRTUAL_HEIGHT}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-4 text-center bg-[var(--surface-2)] text-[var(--fg-muted)]">
              {isStreaming ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[var(--brand)]" />
                  <span className="text-xs font-medium">
                    Generating complete HTML before rendering live UI...
                  </span>
                </>
              ) : (
                <span className="text-xs">
                  Preview appears automatically once valid HTML finishes streaming.
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
