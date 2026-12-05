'use client';

import React, { useState } from 'react';
import {
  ArenaPersonaMode,
  JudgeLaneScore,
  LaneBadge,
  LaneKey,
  LaneRuntimeState,
  ModelLaneConfig,
  OutputContractMode,
} from '@/types/arena';
import { ElementMascot } from './ElementMascot';
import { RichOutputView } from './RichOutputView';
import { HtmlLivePreview } from './HtmlLivePreview';
import { formatDurationMs, formatUsd } from '@/lib/pricing';
import {
  AlertTriangle,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Sparkles,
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
  onOpenHtmlFullscreen?: () => void;
}

const MASCOT_QUIPS: Record<LaneKey, string[]> = {
  flash: [
    ' Blink and you missed me! Zero thinking delay!',
    ' Need a quick draft? I cost pennies per thousand runs!',
    ' Gemini Blue speedster—instant answers on tap!',
  ],
  hydrogen: [
    ' One proton, maximum hustle—fast Gemini 4 reasoning!',
    ' Gemini Green boosters primed—great balance of speed and smarts!',
    ' Lightweight Gemini 4 atom, heavyweight everyday helper!',
  ],
  neon: [
    ' Gemini Yellow glow—ready for tricky photos & plans!',
    ' Sweet-spot creative power with adjustable thinking!',
    ' Multimodal tasks and creative remixes are my jam!',
  ],
  carbon: [
    ' Gemini Red diamond focus. No detail escapes my facets.',
    ' Give me your hardest riddles, math traps, and audits.',
    ' Measure twice, reason deeply, answer once.',
  ],
};

const BADGE_META: Record<LaneBadge, { label: string; tone: string }> = {
  best_value: {
    label: '🏆 Best Value',
    tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40',
  },
  highest_quality: {
    label: '👑 Top Quality',
    tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
  },
  fastest: {
    label: '⚡ Fastest',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40',
  },
  cheapest: {
    label: '💰 Lowest Cost',
    tone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40',
  },
  sla_breach: {
    label: '⚠️ SLA Breach',
    tone: 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/50',
  },
  user_pick: {
    label: '★ Favorite',
    tone: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/40',
  },
};

export function ModelLaneCard({
  config,
  state,
  personaMode,
  outputContract,
  judgeScore,
  onToggleUserPick,
  onOpenHtmlFullscreen,
}: ModelLaneCardProps) {
  const [showThoughts, setShowThoughts] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pokeCount, setPokeCount] = useState(0);

  const { status, metrics } = state;
  const tokens = metrics.tokens;

  const slaBreached =
    personaMode === 'developers' &&
    (metrics.slaLatencyPassed === false || metrics.slaCostPassed === false);

  const isWinner = state.badges.includes('best_value');
  const isUserPick = state.badges.includes('user_pick');

  const copyPayload = (() => {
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

  const liveBubbleText = (() => {
    if (pokeCount > 0 && status === 'idle') {
      const quips = MASCOT_QUIPS[config.key];
      return `✨${quips[(pokeCount - 1) % quips.length]}`;
    }
    if (status === 'idle') return config.tagline;
    if (status === 'listening') return '🎙️ Ears perked—listening to your voice note...';
    if (status === 'thinking') {
      if (state.thoughtText.trim()) {
        const tail = state.thoughtText.trim().slice(-140);
        return `💭 ${tail}`;
      }
      return config.supportsThinking
        ? 'Thinking carefully step-by-step...'
        : 'Drafting answer right away...';
    }
    if (status === 'streaming') {
      return personaMode === 'builders'
        ? '✍️ Writing out your answer live!'
        : 'Streaming candidate tokens...';
    }
    if (status === 'schema_fail') {
      return `Schema check failed: ${state.schemaCheck.errors[0] || 'Invalid JSON'}`;
    }
    if (status === 'error') {
      return state.errorMessage || 'Request failed';
    }
    if (personaMode === 'builders' && pokeCount > 0) {
      const quips = MASCOT_QUIPS[config.key];
      return `✨${quips[(pokeCount - 1) % quips.length]}`;
    }
    return personaMode === 'builders'
      ? `Done in ${formatDurationMs(metrics.totalMs)}! Tap ${config.name} to say hi.`
      : `Completed in ${formatDurationMs(metrics.totalMs)} (${
          metrics.tokensPerSec ? `${metrics.tokensPerSec} tok/s` : 'done'
        })`;
  })();

  // Everyday Builders cost framing: how many runs you get per $1
  const runsPerDollar =
    metrics.estimatedCostUsd > 0
      ? Math.max(1, Math.round(1 / metrics.estimatedCostUsd))
      : null;

  const thinkPct =
    metrics.totalMs && metrics.thinkDurationMs
      ? Math.min(95, Math.max(5, (metrics.thinkDurationMs / metrics.totalMs) * 100))
      : 0;

  return (
    <article
      className={`arena-card arena-card-hover flex flex-col overflow-hidden ${
        isWinner
          ? '!border-emerald-500 ring-2 ring-emerald-500/20'
          : status === 'schema_fail' || status === 'error'
          ? '!border-rose-500/70'
          : slaBreached
          ? '!border-amber-500/70'
          : ''
      }`}
    >
      {/* Top Elemental Accent Strip */}
      <div
        className={personaMode === 'builders' ? 'h-2 w-full' : 'h-1 w-full'}
        style={{
          background: `linear-gradient(90deg, ${config.accentHex}, ${config.secondaryHex})`,
        }}
      />

      {/* Header */}
      <div className="p-3.5 pb-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 arena-btn-radius border flex flex-col items-center justify-center shrink-0 font-mono"
            style={{
              borderColor: `${config.accentHex}80`,
              backgroundColor: `${config.accentHex}1c`,
              color: config.secondaryHex,
            }}
          >
            {config.atomicNumber !== undefined && (
              <span className="text-[9px] leading-none font-bold opacity-80">
                {config.atomicNumber}
              </span>
            )}
            <span className="text-sm font-extrabold leading-tight">
              {config.symbol}
            </span>
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[var(--fg)] truncate">
              {config.name}
            </h2>
            <p className="text-[11px] font-mono text-[var(--fg-muted)] truncate">
              {personaMode === 'builders' ? config.roleLabel : state.resolvedModelId}
            </p>
          </div>
        </div>

        {personaMode === 'developers' && (
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--fg-secondary)] border border-[var(--border)] shrink-0">
            {config.supportsThinking ? 'THINKING' : 'BASELINE'}
          </span>
        )}
      </div>

      {/* Earned Award Badges */}
      {state.badges.length > 0 && (
        <div className="px-3.5 pb-1 flex flex-wrap gap-1">
          {state.badges.map((b) => {
            if (b === 'sla_breach' && personaMode !== 'developers') return null;
            const meta = BADGE_META[b];
            return (
              <span
                key={b}
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${meta.tone}`}
              >
                {meta.label}
              </span>
            );
          })}
        </div>
      )}

      {/* Mascot Stage + Speech/Thought Bubble */}
      <div className="px-3.5 py-2 flex items-center gap-3">
        <ElementMascot
          laneKey={config.key}
          status={status}
          accentHex={config.accentHex}
          badges={state.badges}
          slaBreached={slaBreached}
          pokeCount={pokeCount}
          onPoke={() => setPokeCount((c) => c + 1)}
        />

        <div
          className={`arena-well relative flex-1 min-w-0 p-2.5 text-xs leading-snug ${
            status === 'thinking'
              ? '!border-indigo-400/50 bg-indigo-500/10'
              : status === 'schema_fail' || status === 'error'
              ? '!border-rose-500/50 bg-rose-500/10'
              : ''
          }`}
        >
          <p className="line-clamp-3 break-words text-[11px] text-[var(--fg-secondary)]">
            {liveBubbleText}
          </p>
        </div>
      </div>

      {/* === BUILDERS MODE FRIENDLY METRICS === */}
      {personaMode === 'builders' ? (
        <div className="px-3.5 py-2 grid grid-cols-3 gap-2 text-center">
          <div className="arena-well p-2">
            <div className="text-[10px] font-semibold text-[var(--fg-muted)]">
              Speed
            </div>
            <div className="text-xs font-extrabold text-[var(--fg)]">
              {formatDurationMs(metrics.totalMs)}
            </div>
            <div className="text-[10px] text-[var(--fg-muted)]">
              {tokens.total > 0 ? `${tokens.total.toLocaleString()} tok` : 'ready'}
            </div>
          </div>

          <div className="arena-well p-2">
            <div className="text-[10px] font-semibold text-[var(--fg-muted)]">
              Pocket Cost
            </div>
            <div className="text-xs font-extrabold text-[var(--brand)]">
              {tokens.total > 0 ? formatUsd(metrics.estimatedCostUsd) : '—'}
            </div>
            <div className="text-[10px] text-[var(--fg-muted)] truncate">
              {runsPerDollar
                ? `~${runsPerDollar >= 1000 ? `${Math.round(runsPerDollar / 1000)}K` : runsPerDollar} runs/$1`
                : 'per run'}
            </div>
          </div>

          <div className="arena-well p-2">
            <div className="text-[10px] font-semibold text-[var(--fg-muted)]">
              Vibe Score
            </div>
            <div className="text-xs font-extrabold text-[var(--fg)]">
              {judgeScore ? (
                <span className="text-amber-500">★ {judgeScore.overall.toFixed(1)}</span>
              ) : status === 'done' ? (
                <span className="text-emerald-500">✓ Ready</span>
              ) : status === 'schema_fail' ? (
                <span className="text-rose-500">✗ Retry</span>
              ) : (
                '—'
              )}
            </div>
            <div className="text-[10px] text-[var(--fg-muted)] truncate">
              {judgeScore ? 'out of 10' : 'AI Judge'}
            </div>
          </div>
        </div>
      ) : (
        /* === DEVELOPERS MODE PRECISION TELEMETRY === */
        <div className="px-3.5 py-2 space-y-2 text-[11px]">
          <div className="arena-well p-2 space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[var(--fg-secondary)]">
              <span>
                Total:{' '}
                <strong
                  className={
                    metrics.slaLatencyPassed === false
                      ? 'text-amber-500'
                      : 'text-[var(--fg)]'
                  }
                >
                  {formatDurationMs(metrics.totalMs)}
                </strong>
              </span>
              <span>
                TTFT:{' '}
                <strong className="text-[var(--fg)]">
                  {formatDurationMs(metrics.firstChunkMs)}
                </strong>
              </span>
              <span className="text-[var(--brand)] font-semibold">
                {metrics.tokensPerSec ? `${metrics.tokensPerSec} tok/s` : '—'}
              </span>
            </div>

            {metrics.totalMs !== null && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden flex">
                  {thinkPct > 0 && (
                    <div
                      className="h-full bg-indigo-500"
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
                    title={`Stream: ${formatDurationMs(metrics.streamDurationMs)}`}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-[var(--fg-muted)]">
                  <span>Think: {formatDurationMs(metrics.thinkDurationMs)}</span>
                  <span>Stream: {formatDurationMs(metrics.streamDurationMs)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1 font-mono text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg-secondary)]">
              TXT:{tokens.textInput}
            </span>
            {tokens.imageInput > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/30 text-sky-600 dark:text-sky-300">
                IMG:{tokens.imageInput}
              </span>
            )}
            {tokens.audioInput > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300">
                AUD:{tokens.audioInput}
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300">
              THK:{tokens.thinking}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300">
              OUT:{tokens.output}
            </span>
            <span
              className={`ml-auto px-1.5 py-0.5 rounded border font-semibold ${
                metrics.slaCostPassed === false
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--brand)]'
              }`}
            >
              {tokens.total > 0 ? formatUsd(metrics.estimatedCostUsd) : '$0.00'}
            </span>
          </div>

          {(state.schemaCheck.checked || judgeScore) && (
            <div className="arena-well p-2 space-y-1">
              {outputContract === 'json_schema' && state.schemaCheck.checked && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-muted)]">Schema Contract:</span>
                  {state.schemaCheck.valid ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">
                      <CheckCircle2 className="w-3 h-3" /> PASS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-mono font-semibold">
                      <XCircle className="w-3 h-3" /> FAIL
                    </span>
                  )}
                </div>
              )}

              {judgeScore && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[var(--fg-secondary)]">
                    <span>Acc:{judgeScore.accuracy}/10</span>
                    <span>Comp:{judgeScore.completeness}/10</span>
                    <span>Fmt:{judgeScore.instructionFollowing}/10</span>
                    <strong className="text-amber-600 dark:text-amber-300">
                      Σ {judgeScore.overall.toFixed(1)}
                    </strong>
                  </div>
                  <p className="text-[10px] text-[var(--fg-muted)] leading-snug">
                    {judgeScore.note}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Thought Process */}
      {state.thoughtText && (
        <div className="px-3.5 pb-1.5">
          <button
            type="button"
            onClick={() => setShowThoughts((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 arena-btn-radius bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/25 text-[11px] text-indigo-700 dark:text-indigo-200 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Brain className="w-3.5 h-3.5 text-indigo-500" />
              {personaMode === 'builders'
                ? `Peek Inside ${config.name}'s Thinking`
                : `Reasoning Trace (${tokens.thinking > 0 ? `${tokens.thinking} tok` : 'live'})`}
            </span>
            {showThoughts ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {showThoughts && (
            <div className="mt-1.5 max-h-36 overflow-y-auto arena-well p-2.5 text-[11px] font-mono text-[var(--fg-secondary)] whitespace-pre-wrap leading-relaxed">
              {state.thoughtText}
            </div>
          )}
        </div>
      )}

      {/* Streaming Answer Box (or Dual Code + Live Rendered UI for Web UI mode) */}
      <div className="px-3.5 pb-3.5 pt-1 flex-1 flex flex-col min-h-[205px]">
        {outputContract === 'html_preview' && state.outputText ? (
          <div className="flex-1">
            <HtmlLivePreview
              rawOutput={state.outputText}
              modelName={config.name}
              isStreaming={status === 'thinking' || status === 'streaming'}
              onOpenFullscreen={() => onOpenHtmlFullscreen?.()}
            />
          </div>
        ) : (
          <div className="arena-well flex-1 p-3 overflow-y-auto max-h-[300px]">
            {state.outputText ? (
              <RichOutputView
                text={state.outputText}
                personaMode={personaMode}
                outputContract={outputContract}
              />
            ) : status === 'thinking' || status === 'streaming' ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] animate-pulse">
                {personaMode === 'builders' ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[var(--brand)]" />
                    {config.name} is cooking up your answer...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    Awaiting output stream...
                  </>
                )}
              </span>
            ) : status === 'error' ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-rose-500">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {state.errorMessage}
              </span>
            ) : (
              <span className="text-xs text-[var(--fg-muted)]">
                {personaMode === 'builders'
                  ? `Tap an everyday task above (or snap a photo / speak a voice note) and watch ${config.name} go!`
                  : 'Ready — select a benchmark preset or enter custom multimodal payload.'}
              </span>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2.5 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            disabled={!state.outputText}
            onClick={onToggleUserPick}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 arena-btn-radius border font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isUserPick
                ? 'bg-fuchsia-500/15 border-fuchsia-500/50 text-fuchsia-700 dark:text-fuchsia-200'
                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-3)]'
            }`}
          >
            <ThumbsUp className="w-3 h-3" />
            {isUserPick
              ? '★ My Favorite'
              : personaMode === 'builders'
              ? 'Love This One'
              : 'Vote Best'}
          </button>

          <button
            type="button"
            disabled={!state.outputText}
            onClick={async () => {
              await navigator.clipboard.writeText(copyPayload);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 arena-btn-radius bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-3)] font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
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
