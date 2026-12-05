'use client';

import React, { useState } from 'react';
import {
  ArenaPersonaMode,
  JudgeLaneScore,
  LaneBadge,
  LaneRuntimeState,
  ModelLaneConfig,
  OutputContractMode,
} from '@/types/arena';
import { ElementMascot } from './ElementMascot';
import { formatDurationMs, formatUsd } from '@/lib/pricing';
import {
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ThumbsUp,
  XCircle,
  Zap,
} from 'lucide-react';

interface ModelLaneCardProps {
  config: ModelLaneConfig;
  state: LaneRuntimeState;
  personaMode: ArenaPersonaMode;
  outputContract: OutputContractMode;
  judgeScore?: JudgeLaneScore;
  onToggleUserPick: () => void;
}

const BADGE_META: Record<
  LaneBadge,
  { label: string; className: string }
> = {
  best_value: {
    label: '🏆 Best Value',
    className: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
  },
  highest_quality: {
    label: '👑 Top Quality',
    className: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
  },
  fastest: {
    label: '⚡ Fastest',
    className: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
  },
  cheapest: {
    label: '💰 Lowest Cost',
    className: 'bg-teal-500/20 text-teal-200 border-teal-400/50',
  },
  sla_breach: {
    label: '⚠️ SLA Breach',
    className: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
  },
  user_pick: {
    label: '★ Your Pick',
    className: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50',
  },
};

export function ModelLaneCard({
  config,
  state,
  personaMode,
  outputContract,
  judgeScore,
  onToggleUserPick,
}: ModelLaneCardProps) {
  const [showThoughts, setShowThoughts] = useState(false);
  const [copied, setCopied] = useState(false);

  const { status, metrics, tokens } = {
    status: state.status,
    metrics: state.metrics,
    tokens: state.metrics.tokens,
  };

  const slaBreached =
    personaMode === 'developers' &&
    (metrics.slaLatencyPassed === false || metrics.slaCostPassed === false);

  const isWinner = state.badges.includes('best_value');
  const isUserPick = state.badges.includes('user_pick');

  // Pretty-format JSON output when valid
  const formattedOutput = (() => {
    if (!state.outputText) return '';
    if (outputContract === 'json_schema') {
      try {
        const cleaned = state.outputText
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '');
        return JSON.stringify(JSON.parse(cleaned), null, 2);
      } catch {
        return state.outputText;
      }
    }
    return state.outputText;
  })();

  // Live status / thought cloud message
  const liveBubbleText = (() => {
    if (status === 'idle') return config.tagline;
    if (status === 'listening') return 'Listening to multimodal input...';
    if (status === 'thinking') {
      if (state.thoughtText.trim()) {
        const tail = state.thoughtText.trim().slice(-140);
        return `💭 ${tail}`;
      }
      return config.supportsThinking
        ? 'Reasoning through problem...'
        : 'Generating response...';
    }
    if (status === 'streaming') {
      return `Streaming answer tokens...`;
    }
    if (status === 'schema_fail') {
      return `Schema check failed: ${state.schemaCheck.errors[0] || 'Invalid JSON'}`;
    }
    if (status === 'error') {
      return state.errorMessage || 'Request failed';
    }
    return `Completed in ${formatDurationMs(metrics.totalMs)} (${
      metrics.tokensPerSec ? `${metrics.tokensPerSec} tok/s` : 'done'
    })`;
  })();

  const costPer100k = metrics.estimatedCostUsd * 100_000;

  // Think vs Stream percentage bar for Developers mode
  const thinkPct =
    metrics.totalMs && metrics.thinkDurationMs
      ? Math.min(95, Math.max(5, (metrics.thinkDurationMs / metrics.totalMs) * 100))
      : 0;

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-slate-900/85 backdrop-blur-md transition-all duration-300 overflow-hidden ${
        isWinner
          ? 'border-emerald-400/70 shadow-lg shadow-emerald-500/15'
          : status === 'schema_fail' || status === 'error'
          ? 'border-rose-500/60'
          : slaBreached
          ? 'border-amber-500/60'
          : 'border-slate-800/90 hover:border-slate-700'
      }`}
    >
      {/* Top Elemental Accent Bar */}
      <div
        className="h-1 w-full"
        style={{
          background: `linear-gradient(90deg, ${config.accentHex}, ${config.secondaryHex})`,
        }}
      />

      {/* Header + Periodic Element Tile */}
      <div className="p-3.5 pb-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 font-mono"
            style={{
              borderColor: `${config.accentHex}66`,
              backgroundColor: `${config.accentHex}18`,
              color: config.accentHex,
            }}
          >
            <span className="text-[9px] leading-none opacity-80">
              {config.atomicNumber}
            </span>
            <span className="text-sm font-extrabold leading-tight">
              {config.elementSymbol}
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-100 truncate">
              {config.elementName}{' '}
              <span className="text-slate-400 font-normal">
                · {config.mascotName}
              </span>
            </h2>
            <p className="text-[11px] font-mono text-slate-400 truncate">
              {state.resolvedModelId}
            </p>
          </div>
        </div>

        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700/80 shrink-0">
          {config.roleLabel}
        </span>
      </div>

      {/* Earned Badges Strip */}
      {state.badges.length > 0 && (
        <div className="px-3.5 pb-1 flex flex-wrap gap-1">
          {state.badges.map((b) => {
            if (b === 'sla_breach' && personaMode !== 'developers') return null;
            const meta = BADGE_META[b];
            return (
              <span
                key={b}
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.className}`}
              >
                {meta.label}
              </span>
            );
          })}
        </div>
      )}

      {/* Cartoon Mascot Stage + Live Thought/Status Bubble */}
      <div className="px-3.5 py-2 flex items-center gap-3">
        <ElementMascot
          laneKey={config.key}
          status={status}
          accentHex={config.accentHex}
          badges={state.badges}
          slaBreached={slaBreached}
        />

        <div
          className={`relative flex-1 min-w-0 rounded-xl border p-2.5 text-xs leading-snug ${
            status === 'thinking'
              ? 'border-indigo-400/40 bg-indigo-950/35 text-indigo-100'
              : status === 'schema_fail' || status === 'error'
              ? 'border-rose-500/40 bg-rose-950/35 text-rose-200'
              : 'border-slate-800 bg-slate-950/75 text-slate-300'
          }`}
        >
          <p className="line-clamp-3 break-words text-[11px]">{liveBubbleText}</p>
        </div>
      </div>

      {/* === BUILDERS MODE TELEMETRY (3 Crisp KPIs) === */}
      {personaMode === 'builders' ? (
        <div className="px-3.5 py-2 grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-slate-950/80 border border-slate-800/90 p-2">
            <div className="text-[10px] text-slate-400">Time</div>
            <div className="text-xs font-bold font-mono text-slate-100">
              {formatDurationMs(metrics.totalMs)}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              {tokens.total > 0 ? `${tokens.total.toLocaleString()} tok` : '—'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/80 border border-slate-800/90 p-2">
            <div className="text-[10px] text-slate-400">Est. Cost</div>
            <div className="text-xs font-bold font-mono text-emerald-300">
              {tokens.total > 0 ? formatUsd(metrics.estimatedCostUsd) : '—'}
            </div>
            <div className="text-[10px] font-mono text-slate-500 truncate">
              {tokens.total > 0 ? `${formatUsd(costPer100k)}/100K` : 'per run'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-950/80 border border-slate-800/90 p-2">
            <div className="text-[10px] text-slate-400">Quality</div>
            <div className="text-xs font-bold font-mono text-slate-100 flex items-center justify-center gap-1">
              {judgeScore ? (
                <span className="text-amber-300">{judgeScore.overall.toFixed(1)}/10</span>
              ) : status === 'schema_fail' ? (
                <span className="text-rose-400">Fail</span>
              ) : status === 'done' ? (
                <span className="text-emerald-400">Pass</span>
              ) : (
                '—'
              )}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {outputContract === 'json_schema' && state.schemaCheck.checked
                ? state.schemaCheck.valid
                  ? '✓ Valid JSON'
                  : '✗ Bad JSON'
                : 'Auto-Eval'}
            </div>
          </div>
        </div>
      ) : (
        /* === DEVELOPERS MODE DEEP TELEMETRY === */
        <div className="px-3.5 py-2 space-y-2 text-[11px]">
          {/* Timing Waterfall */}
          <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2 space-y-1.5">
            <div className="flex items-center justify-between font-mono">
              <span className="text-slate-400">
                Total:{' '}
                <strong
                  className={
                    metrics.slaLatencyPassed === false
                      ? 'text-amber-300'
                      : 'text-slate-100'
                  }
                >
                  {formatDurationMs(metrics.totalMs)}
                </strong>
              </span>
              <span className="text-slate-400">
                TTFT: <strong className="text-slate-200">{formatDurationMs(metrics.firstChunkMs)}</strong>
              </span>
              <span className="text-indigo-300">
                {metrics.tokensPerSec ? `${metrics.tokensPerSec} tok/s` : '—'}
              </span>
            </div>

            {metrics.totalMs !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                  {thinkPct > 0 && (
                    <div
                      className="h-full bg-indigo-400"
                      style={{ width: `${thinkPct}%` }}
                      title={`Thinking: ${formatDurationMs(metrics.thinkDurationMs)}`}
                    />
                  )}
                  <div
                    className="h-full"
                    style={{
                      width: `${100 - thinkPct}%`,
                      backgroundColor: config.accentHex,
                    }}
                    title={`Answer Stream: ${formatDurationMs(metrics.streamDurationMs)}`}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>Think: {formatDurationMs(metrics.thinkDurationMs)}</span>
                  <span>Stream: {formatDurationMs(metrics.streamDurationMs)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Ground-Truth Modality Token Pills */}
          <div className="flex flex-wrap gap-1 font-mono text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
              TXT:{tokens.textInput}
            </span>
            {tokens.imageInput > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-sky-950/60 border border-sky-800/60 text-sky-300">
                IMG:{tokens.imageInput}
              </span>
            )}
            {tokens.audioInput > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-purple-950/60 border border-purple-800/60 text-purple-300">
                AUD:{tokens.audioInput}
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-indigo-950/60 border border-indigo-800/60 text-indigo-300">
              THK:{tokens.thinking}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
              OUT:{tokens.output}
            </span>
            <span
              className={`ml-auto px-1.5 py-0.5 rounded border font-semibold ${
                metrics.slaCostPassed === false
                  ? 'bg-amber-950/60 border-amber-700 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-emerald-300'
              }`}
            >
              {tokens.total > 0 ? formatUsd(metrics.estimatedCostUsd) : '$0.00'}
            </span>
          </div>

          {/* Deterministic Schema + Judge Subscores */}
          {(state.schemaCheck.checked || judgeScore) && (
            <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-2 space-y-1">
              {outputContract === 'json_schema' && state.schemaCheck.checked && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Schema Contract:</span>
                  {state.schemaCheck.valid ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-mono font-semibold">
                      <CheckCircle2 className="w-3 h-3" /> PASS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-400 font-mono font-semibold">
                      <XCircle className="w-3 h-3" /> FAIL
                    </span>
                  )}
                </div>
              )}

              {judgeScore && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-300">
                    <span>Acc:{judgeScore.accuracy}/10</span>
                    <span>Comp:{judgeScore.completeness}/10</span>
                    <span>Fmt:{judgeScore.instructionFollowing}/10</span>
                    <strong className="text-amber-300">
                      Σ {judgeScore.overall.toFixed(1)}
                    </strong>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    {judgeScore.note}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Reasoning Trace (for Gemini 4 lanes with thoughts) */}
      {state.thoughtText && (
        <div className="px-3.5 pb-1.5">
          <button
            type="button"
            onClick={() => setShowThoughts((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-indigo-950/40 hover:bg-indigo-950/60 border border-indigo-500/25 text-[11px] text-indigo-200 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Brain className="w-3.5 h-3.5 text-indigo-400" />
              Reasoning Trace ({tokens.thinking > 0 ? `${tokens.thinking} tok` : 'live'})
            </span>
            {showThoughts ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {showThoughts && (
            <div className="mt-1.5 max-h-36 overflow-y-auto rounded-lg bg-slate-950 border border-indigo-900/50 p-2.5 text-[11px] font-mono text-indigo-100/85 whitespace-pre-wrap leading-relaxed">
              {state.thoughtText}
            </div>
          )}
        </div>
      )}

      {/* Streaming Output Body */}
      <div className="px-3.5 pb-3 pt-1 flex-1 flex flex-col min-h-[190px]">
        <div className="flex-1 rounded-xl bg-slate-950/95 border border-slate-800/90 p-3 overflow-y-auto max-h-[290px] text-xs font-mono text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
          {formattedOutput ? (
            formattedOutput
          ) : status === 'thinking' || status === 'streaming' ? (
            <span className="inline-flex items-center gap-1.5 text-slate-500 animate-pulse">
              <Zap className="w-3.5 h-3.5" />
              Awaiting output stream...
            </span>
          ) : status === 'error' ? (
            <span className="inline-flex items-center gap-1.5 text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {state.errorMessage}
            </span>
          ) : (
            <span className="text-slate-600">
              Ready — pick a benchmark preset above or enter your own prompt, image, or voice clip.
            </span>
          )}
        </div>

        {/* Card Footer Actions */}
        <div className="pt-2.5 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            disabled={!state.outputText}
            onClick={onToggleUserPick}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isUserPick
                ? 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ThumbsUp className="w-3 h-3" />
            {isUserPick ? 'Picked' : 'Vote Best'}
          </button>

          <button
            type="button"
            disabled={!state.outputText}
            onClick={async () => {
              await navigator.clipboard.writeText(formattedOutput);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
