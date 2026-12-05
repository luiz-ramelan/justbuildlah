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
  const [monthlyRunsIdx, setMonthlyRunsIdx] = useState(2); // Default 100,000 runs/mo
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [selectedCodeLane, setSelectedCodeLane] = useState<LaneKey | null>(null);
  const [copied, setCopied] = useState(false);

  const completedLanes = LANE_ORDER.filter(
    (k) => lanes[k].status === 'done' || lanes[k].status === 'schema_fail'
  );
  if (completedLanes.length === 0 && !judging) return null;

  const monthlyRuns = VOLUME_STEPS[monthlyRunsIdx];

  // Fallback winner while structured judge finishes (~2-3s)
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
    <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/30 p-5 space-y-5 shadow-xl">
      {/* Top Recommendation Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Award className="w-3.5 h-3.5" />
              Pareto Right-Sizing Verdict
            </span>
            {judging && (
              <span className="inline-flex items-center gap-1.5 text-xs text-indigo-300 animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                Running Structured Gemini Judge rubric...
              </span>
            )}
            {verdict && (
              <span className="text-[11px] font-mono text-slate-400">
                Evaluated by {verdict.judgeModelId} in {formatDurationMs(verdict.judgeDurationMs)}
              </span>
            )}
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-white">
            {verdict?.recommendationHeadline ||
              `Ship ${recConfig.displayName} (${recConfig.mascotName}) for optimal speed-to-cost balance`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
            {verdict?.recommendationDetail ||
              `${recConfig.displayName} finished in ${formatDurationMs(
                recState.metrics.totalMs
              )} at ${formatUsd(recState.metrics.estimatedCostUsd)}/run.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {monthlySavings > 0.01 && recommendedLane !== 'carbon' && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-right">
              <div className="text-[11px] text-emerald-300 flex items-center justify-end gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                Savings vs Carbon @ {(monthlyRuns / 1000).toLocaleString()}K/mo
              </div>
              <div className="text-base font-bold font-mono text-emerald-200">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm transition shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <Code2 className="w-4 h-4" />
            {showCodeModal ? 'Hide Production SDK Code' : 'Export @google/genai Code'}
          </button>
        </div>
      </div>

      {/* Monthly Scale Cost Simulator */}
      <div className="pt-3 border-t border-slate-800/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-slate-200">
            Production Scale Cost Projection:{' '}
            <span className="text-emerald-300 font-mono">
              {monthlyRuns.toLocaleString()} requests / month
            </span>
          </span>
          <div className="flex items-center gap-2 w-full sm:w-64">
            <span className="text-[11px] text-slate-400 font-mono">1K</span>
            <input
              type="range"
              min={0}
              max={VOLUME_STEPS.length - 1}
              step={1}
              value={monthlyRunsIdx}
              onChange={(e) => setMonthlyRunsIdx(Number(e.target.value))}
              className="flex-1 accent-emerald-400"
            />
            <span className="text-[11px] text-slate-400 font-mono">1M</span>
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
                className={`rounded-xl p-3 border transition ${
                  isBest
                    ? 'border-emerald-400/60 bg-emerald-950/30'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-200 truncate">
                    {cfg.elementName}
                  </span>
                  <span className="font-mono font-bold text-slate-100">
                    {formatUsd(monthly)}/mo
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${barPct}%`, backgroundColor: cfg.accentHex }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>{formatDurationMs(st.metrics.totalMs)}</span>
                  {judgeScore !== undefined && (
                    <span className="text-slate-300">Judge: {judgeScore.toFixed(1)}/10</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Export SDK Snippet Drawer */}
      {showCodeModal && (
        <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-400 mr-1">Target Model:</span>
              {LANE_ORDER.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedCodeLane(k)}
                  className={`px-2.5 py-1 rounded-md font-mono transition cursor-pointer ${
                    activeExportLane === k
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200'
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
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

          {personaMode === 'builders' && (
            <p className="text-xs text-slate-400">
              Hand this ready-to-run <code className="text-slate-200">@google/genai</code> snippet directly to your engineering team or drop it into your Cloud Run backend.
            </p>
          )}

          <pre className="overflow-x-auto text-xs font-mono text-emerald-100/95 bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 leading-relaxed">
            <code>{sdkCode}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
