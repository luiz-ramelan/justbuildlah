'use client';

import React, { useState } from 'react';
import {
  ArenaPersonaMode,
  DeveloperParams,
  JudgeVerdict,
  LaneKey,
  LaneRuntimeState,
} from '@/types/arena';
import { LANE_ORDER, MODEL_LANES } from '@/config/models';
import { formatDurationMs, formatUsd } from '@/lib/pricing';
import { generateProductionSdkSnippet } from '@/lib/codegen';
import { Award, Check, Code2, Copy, Sparkles, TrendingDown } from 'lucide-react';

interface VerdictPanelProps {
  personaMode: ArenaPersonaMode;
  lanes: Record<LaneKey, LaneRuntimeState>;
  verdict: JudgeVerdict | null;
  judging: boolean;
  prompt: string;
  params: DeveloperParams;
  hasImage: boolean;
  hasAudio: boolean;
}

const VOLUME_STEPS = [1_000, 10_000, 100_000, 500_000, 1_000_000];

export function VerdictPanel({
  personaMode,
  lanes,
  verdict,
  judging,
  prompt,
  params,
  hasImage,
  hasAudio,
}: VerdictPanelProps) {
  const [monthlyRunsIdx, setMonthlyRunsIdx] = useState(2);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedCodeLane, setSelectedCodeLane] = useState<LaneKey | null>(null);
  const [copied, setCopied] = useState(false);

  const completedLanes = LANE_ORDER.filter(
    (k) => lanes[k].status === 'done' || lanes[k].status === 'schema_fail'
  );
  if (completedLanes.length === 0 && !judging) return null;

  const monthlyRuns = VOLUME_STEPS[monthlyRunsIdx];

  const fallbackBestLane: LaneKey = (() => {
    const validLanes = completedLanes.filter(
      (k) => lanes[k].status === 'done' && lanes[k].schemaCheck.valid
    );
    if (validLanes.includes('hydrogen')) return 'hydrogen';
    if (validLanes.includes('neon')) return 'neon';
    return validLanes[0] || completedLanes[0] || 'hydrogen';
  })();

  const recommendedLane = verdict?.bestValueLane || fallbackBestLane;
  const recConfig = MODEL_LANES[recommendedLane];
  const recState = lanes[recommendedLane];

  const carbonCostMonthly = lanes.carbon.metrics.estimatedCostUsd * monthlyRuns;
  const recCostMonthly = recState.metrics.estimatedCostUsd * monthlyRuns;
  const monthlySavings = Math.max(0, carbonCostMonthly - recCostMonthly);

  const activeExportLane = selectedCodeLane || recommendedLane;
  const sdkCode = generateProductionSdkSnippet({
    laneKey: activeExportLane,
    resolvedModelId: lanes[activeExportLane].resolvedModelId,
    prompt,
    params,
    hasImage,
    hasAudio,
  });

  const maxCost = Math.max(
    ...LANE_ORDER.map((k) => lanes[k].metrics.estimatedCostUsd),
    0.000001
  );

  return (
    <section className="arena-card p-5 space-y-5 !border-emerald-500/40">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <Award className="w-3.5 h-3.5" />
              {personaMode === 'builders'
                ? 'Winner Recommendation'
                : 'Pareto Right-Sizing Verdict'}
            </span>
            {judging && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--brand)] font-medium animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                {personaMode === 'builders'
                  ? 'AI Judge is comparing all 4 answers...'
                  : 'Running Structured Gemini Judge rubric...'}
              </span>
            )}
            {verdict && personaMode === 'developers' && (
              <span className="text-[11px] font-mono text-[var(--fg-muted)]">
                Judged by {verdict.judgeModelId} in {formatDurationMs(verdict.judgeDurationMs)}
              </span>
            )}
          </div>

          <h3 className="text-lg sm:text-xl font-extrabold text-[var(--fg)]">
            {verdict?.recommendationHeadline ||
              `Go with ${recConfig.name} (${recConfig.displayName}) for the best speed & cost sweet spot`}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--fg-secondary)] max-w-3xl leading-relaxed">
            {verdict?.recommendationDetail ||
              `${recConfig.displayName} finished in ${formatDurationMs(
                recState.metrics.totalMs
              )} at ${formatUsd(recState.metrics.estimatedCostUsd)} per run.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {monthlySavings > 0.01 && recommendedLane !== 'carbon' && (
            <div className="arena-well px-3.5 py-2 text-right !border-emerald-500/35">
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-end gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                Saved vs Carbon @ {(monthlyRuns / 1000).toLocaleString()}K/mo
              </div>
              <div className="text-base font-extrabold font-mono text-emerald-600 dark:text-emerald-300">
                {formatUsd(monthlySavings)}/mo
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setSelectedCodeLane(recommendedLane);
              setShowCodeModal((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 arena-btn-radius bg-[var(--brand)] text-[var(--brand-fg)] font-bold text-xs sm:text-sm hover:opacity-95 transition shadow cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            {showCodeModal
              ? 'Hide App Code'
              : personaMode === 'builders'
              ? 'Grab Starter Code'
              : 'Export @google/genai Code'}
          </button>
        </div>
      </div>

      {/* Scale Cost Simulator */}
      <div className="pt-3 border-t border-[var(--border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-[var(--fg)]">
            {personaMode === 'builders'
              ? 'If your app grows to: '
              : 'Production Scale Cost Projection: '}
            <span className="text-[var(--brand)] font-mono">
              {monthlyRuns.toLocaleString()} runs / month
            </span>
          </span>
          <div className="flex items-center gap-2 w-full sm:w-64">
            <span className="text-[11px] text-[var(--fg-muted)] font-mono">1K</span>
            <input
              type="range"
              min={0}
              max={VOLUME_STEPS.length - 1}
              step={1}
              value={monthlyRunsIdx}
              onChange={(e) => setMonthlyRunsIdx(Number(e.target.value))}
              className="flex-1 accent-emerald-500"
            />
            <span className="text-[11px] text-[var(--fg-muted)] font-mono">1M</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {LANE_ORDER.map((k) => {
            const cfg = MODEL_LANES[k];
            const st = lanes[k];
            const monthly = st.metrics.estimatedCostUsd * monthlyRuns;
            const barPct = Math.max(
              4,
              Math.min(100, (st.metrics.estimatedCostUsd / maxCost) * 100)
            );
            const isBest = k === recommendedLane;
            const judgeScore = verdict?.scores?.[k]?.overall;

            return (
              <div
                key={k}
                className={`arena-well p-3 transition ${
                  isBest ? '!border-emerald-500 ring-1 ring-emerald-500/30' : ''
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[var(--fg)] truncate">
                    {cfg.name}
                  </span>
                  <span className="font-mono font-extrabold text-[var(--fg)]">
                    {formatUsd(monthly)}/mo
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--surface-3)] overflow-hidden mb-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${barPct}%`, backgroundColor: cfg.accentHex }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)] font-mono">
                  <span>{formatDurationMs(st.metrics.totalMs)}</span>
                  {judgeScore !== undefined && (
                    <span className="text-[var(--fg-secondary)] font-semibold">
                      ★ {judgeScore.toFixed(1)}/10
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Export SDK Snippet */}
      {showCodeModal && (
        <div className="arena-well p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--fg-muted)] mr-1">Model:</span>
              {LANE_ORDER.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedCodeLane(k)}
                  className={`px-2.5 py-1 rounded font-mono transition cursor-pointer ${
                    activeExportLane === k
                      ? 'bg-[var(--brand)] text-[var(--brand-fg)] font-semibold'
                      : 'bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)] hover:text-[var(--fg)]'
                  }`}
                >
                  {MODEL_LANES[k].defaultModelId}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(sdkCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 arena-btn-radius bg-[var(--surface)] border border-[var(--border)] text-[var(--fg)] text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy TypeScript Snippet
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto text-xs font-mono bg-[#0b1020] text-emerald-100 p-3.5 rounded-lg border border-slate-800 leading-relaxed">
            <code>{sdkCode}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
