'use client';

import React, { useState } from 'react';
import {
  DeveloperParams,
  LaneKey,
  PricingRates,
  ThinkingLevel,
} from '@/types/arena';
import {
  DEFAULT_DEVELOPER_PARAMS,
  DEFAULT_PRICING_MAP,
  LANE_ORDER,
  MODEL_LANES,
} from '@/config/models';
import { RotateCcw, Sliders, DollarSign, ShieldAlert, KeyRound } from 'lucide-react';

interface DeveloperParamsDrawerProps {
  params: DeveloperParams;
  onChangeParams: (next: DeveloperParams) => void;
  pricingMap: Record<LaneKey, PricingRates>;
  onChangePricing: (next: Record<LaneKey, PricingRates>) => void;
  byokKey: string;
  onChangeByokKey: (key: string) => void;
}

const THINKING_LEVELS: ThinkingLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

export function DeveloperParamsDrawer({
  params,
  onChangeParams,
  pricingMap,
  onChangePricing,
  byokKey,
  onChangeByokKey,
}: DeveloperParamsDrawerProps) {
  const [activeTab, setActiveTab] = useState<'sampling' | 'contract' | 'pricing'>(
    'sampling'
  );

  const schemaIsValidJson = (() => {
    try {
      JSON.parse(params.jsonSchemaText);
      return true;
    } catch {
      return false;
    }
  })();

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-slate-900/80 backdrop-blur-md p-4 space-y-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
            Developers Benchmark Controls
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Live API parameters applied across lanes
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('sampling')}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              activeTab === 'sampling'
                ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Reasoning &amp; SLA
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contract')}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              activeTab === 'contract'
                ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            System &amp; JSON Schema
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              activeTab === 'pricing'
                ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Pricing &amp; Key
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeParams({ ...DEFAULT_DEVELOPER_PARAMS });
              onChangePricing({
                helium: { ...DEFAULT_PRICING_MAP.helium },
                hydrogen: { ...DEFAULT_PRICING_MAP.hydrogen },
                neon: { ...DEFAULT_PRICING_MAP.neon },
                carbon: { ...DEFAULT_PRICING_MAP.carbon },
              });
            }}
            className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
            title="Reset benchmark parameters to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {activeTab === 'sampling' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {/* Thinking Level */}
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-medium">
              Gemini 4 <code className="text-indigo-300">thinkingLevel</code>
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              {THINKING_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeParams({ ...params, thinkingLevel: lvl })}
                  className={`py-1.5 rounded-md font-mono text-[11px] font-semibold transition cursor-pointer ${
                    params.thinkingLevel === lvl
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 pt-0.5 cursor-pointer">
              <input
                type="checkbox"
                checked={params.includeThoughts}
                onChange={(e) =>
                  onChangeParams({ ...params, includeThoughts: e.target.checked })
                }
                className="accent-indigo-500"
              />
              Stream thought summaries
            </label>
          </div>

          {/* Temperature */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span className="font-medium">Temperature</span>
              <span className="font-mono text-indigo-300">
                {params.temperature.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={params.temperature}
              onChange={(e) =>
                onChangeParams({ ...params, temperature: Number(e.target.value) })
              }
              className="w-full accent-indigo-500"
            />
            <p className="text-[11px] text-slate-500">0.0 deterministic → 2.0 creative</p>
          </div>

          {/* Top-P */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-slate-300">
              <span className="font-medium">Top-P</span>
              <span className="font-mono text-indigo-300">{params.topP.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={params.topP}
              onChange={(e) =>
                onChangeParams({ ...params, topP: Number(e.target.value) })
              }
              className="w-full accent-indigo-500"
            />
            <p className="text-[11px] text-slate-500">Nucleus sampling cutoff</p>
          </div>

          {/* Max Output Tokens */}
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-medium">Max Output Tokens</label>
            <select
              value={params.maxOutputTokens}
              onChange={(e) =>
                onChangeParams({
                  ...params,
                  maxOutputTokens: Number(e.target.value),
                })
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-slate-200 font-mono"
            >
              <option value={512}>512</option>
              <option value={1024}>1,024</option>
              <option value={2048}>2,048</option>
              <option value={4096}>4,096</option>
              <option value={8192}>8,192</option>
              <option value={16384}>16,384</option>
            </select>
            <p className="text-[11px] text-slate-500">Includes thinking budget</p>
          </div>

          {/* SLA Thresholds */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-amber-300 font-medium">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SLA Guardrails</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <span className="block text-[10px] text-slate-400">Max Latency (ms)</span>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={params.slaMaxLatencyMs}
                  onChange={(e) =>
                    onChangeParams({
                      ...params,
                      slaMaxLatencyMs: Math.max(200, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-md bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-slate-200"
                />
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">Max $/Run</span>
                <input
                  type="number"
                  min={0.0001}
                  step={0.0005}
                  value={params.slaMaxCostUsd}
                  onChange={(e) =>
                    onChangeParams({
                      ...params,
                      slaMaxCostUsd: Math.max(0.00001, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-md bg-slate-950 border border-slate-800 px-2 py-1 font-mono text-slate-200"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'contract' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-medium">
              System Instruction (<code className="text-indigo-300">systemInstruction</code>)
            </label>
            <textarea
              rows={5}
              value={params.systemInstruction}
              onChange={(e) =>
                onChangeParams({ ...params, systemInstruction: e.target.value })
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
              placeholder="Optional system instruction..."
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-slate-300 font-medium">
                Target JSON Schema (<code className="text-indigo-300">responseSchema</code>)
              </label>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  params.outputContract !== 'json_schema'
                    ? 'bg-slate-800 text-slate-400'
                    : schemaIsValidJson
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {params.outputContract !== 'json_schema'
                  ? 'Inactive (Freeform mode)'
                  : schemaIsValidJson
                  ? '✓ Valid Schema JSON'
                  : '✗ Invalid JSON'}
              </span>
            </div>
            <textarea
              rows={5}
              value={params.jsonSchemaText}
              onChange={(e) =>
                onChangeParams({
                  ...params,
                  outputContract: 'json_schema',
                  jsonSchemaText: e.target.value,
                })
              }
              className="w-full rounded-lg bg-slate-950 border border-slate-800 p-2.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              Configurable Reference Tier Rates (USD per 1M tokens — edit to match your enterprise contract):
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {LANE_ORDER.map((k) => {
              const cfg = MODEL_LANES[k];
              const rates = pricingMap[k];
              return (
                <div
                  key={k}
                  className="rounded-xl border border-slate-800 bg-slate-950/90 p-2.5 space-y-2"
                >
                  <div className="font-semibold text-slate-200 flex items-center justify-between">
                    <span>{cfg.displayName}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-mono"
                      style={{ backgroundColor: `${cfg.accentHex}22`, color: cfg.accentHex }}
                    >
                      {cfg.elementSymbol}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="block">
                      <span className="text-[10px] text-slate-400 block">Text/1M</span>
                      <input
                        type="number"
                        step={0.05}
                        min={0}
                        value={rates.inputTextPer1M}
                        onChange={(e) =>
                          onChangePricing({
                            ...pricingMap,
                            [k]: { ...rates, inputTextPer1M: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded bg-slate-900 border border-slate-800 px-1.5 py-1 font-mono text-slate-200"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-slate-400 block">Media/1M</span>
                      <input
                        type="number"
                        step={0.05}
                        min={0}
                        value={rates.inputMediaPer1M}
                        onChange={(e) =>
                          onChangePricing({
                            ...pricingMap,
                            [k]: { ...rates, inputMediaPer1M: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded bg-slate-900 border border-slate-800 px-1.5 py-1 font-mono text-slate-200"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-slate-400 block">Out+Thk/1M</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0}
                        value={rates.outputPer1M}
                        onChange={(e) =>
                          onChangePricing({
                            ...pricingMap,
                            [k]: { ...rates, outputPer1M: Number(e.target.value) },
                          })
                        }
                        className="w-full rounded bg-slate-900 border border-slate-800 px-1.5 py-1 font-mono text-slate-200"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional BYOK override */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80">
            <KeyRound className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">
              Optional Session API Key Override (uses server <code className="text-slate-300">GEMINI_API_KEY</code> when blank):
            </span>
            <input
              type="password"
              value={byokKey}
              onChange={(e) => onChangeByokKey(e.target.value)}
              placeholder="Leave blank to use Cloud Run / .env.local key"
              className="flex-1 min-w-[220px] rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 font-mono text-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
}
