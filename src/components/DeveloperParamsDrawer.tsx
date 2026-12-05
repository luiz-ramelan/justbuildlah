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
    <div className="arena-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--brand)]" />
          <span className="text-xs font-bold uppercase tracking-wider font-mono text-[var(--fg)]">
            Developers Benchmark Controls
          </span>
          <span className="text-[11px] text-[var(--fg-muted)] hidden sm:inline">
            Live API config applied across all 4 streams
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['sampling', 'contract', 'pricing'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1.5 arena-btn-radius font-medium transition cursor-pointer ${
                activeTab === tab
                  ? 'bg-[var(--brand)] text-[var(--brand-fg)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]'
              }`}
            >
              {tab === 'sampling'
                ? 'Reasoning & SLA'
                : tab === 'contract'
                ? 'System & JSON Schema'
                : 'Pricing & API Key'}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              onChangeParams({ ...DEFAULT_DEVELOPER_PARAMS });
              onChangePricing({
                flash: { ...DEFAULT_PRICING_MAP.flash },
                hydrogen: { ...DEFAULT_PRICING_MAP.hydrogen },
                neon: { ...DEFAULT_PRICING_MAP.neon },
                carbon: { ...DEFAULT_PRICING_MAP.carbon },
              });
            }}
            className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 arena-btn-radius border border-[var(--border)] text-[var(--fg-secondary)] hover:bg-[var(--surface-2)] cursor-pointer"
            title="Reset benchmark parameters to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {activeTab === 'sampling' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-[var(--fg-secondary)] font-semibold">
              Gemini 4 <code className="text-[var(--brand)]">thinkingLevel</code>
            </label>
            <div className="grid grid-cols-3 gap-1 arena-well p-1">
              {THINKING_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeParams({ ...params, thinkingLevel: lvl })}
                  className={`py-1.5 rounded font-mono text-[11px] font-bold transition cursor-pointer ${
                    params.thinkingLevel === lvl
                      ? 'bg-[var(--brand)] text-[var(--brand-fg)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)] pt-0.5 cursor-pointer">
              <input
                type="checkbox"
                checked={params.includeThoughts}
                onChange={(e) =>
                  onChangeParams({ ...params, includeThoughts: e.target.checked })
                }
                className="accent-indigo-600"
              />
              Stream thought summaries
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[var(--fg-secondary)]">
              <span className="font-semibold">Temperature</span>
              <span className="font-mono font-bold text-[var(--brand)]">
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
              className="w-full accent-indigo-600"
            />
            <p className="text-[11px] text-[var(--fg-muted)]">
              0.0 deterministic → 2.0 creative
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[var(--fg-secondary)]">
              <span className="font-semibold">Top-P</span>
              <span className="font-mono font-bold text-[var(--brand)]">
                {params.topP.toFixed(2)}
              </span>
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
              className="w-full accent-indigo-600"
            />
            <p className="text-[11px] text-[var(--fg-muted)]">Nucleus sampling cutoff</p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[var(--fg-secondary)] font-semibold">
              Max Output Tokens
            </label>
            <select
              value={params.maxOutputTokens}
              onChange={(e) =>
                onChangeParams({
                  ...params,
                  maxOutputTokens: Number(e.target.value),
                })
              }
              className="w-full arena-well px-2.5 py-2 text-[var(--fg)] font-mono"
            >
              <option value={512}>512</option>
              <option value={1024}>1,024</option>
              <option value={2048}>2,048</option>
              <option value={4096}>4,096</option>
              <option value={8192}>8,192</option>
              <option value={16384}>16,384</option>
              <option value={24576}>24,576 (Web UI)</option>
              <option value={32768}>32,768 (Max)</option>
            </select>
            <p className="text-[11px] text-[var(--fg-muted)]">Includes thinking budget</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SLA Guardrails</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <span className="block text-[10px] text-[var(--fg-muted)]">
                  Max Latency (ms)
                </span>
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
                  className="w-full arena-well px-2 py-1 font-mono text-[var(--fg)]"
                />
              </div>
              <div>
                <span className="block text-[10px] text-[var(--fg-muted)]">Max $/Run</span>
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
                  className="w-full arena-well px-2 py-1 font-mono text-[var(--fg)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'contract' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="block text-[var(--fg-secondary)] font-semibold">
              System Instruction (<code className="text-[var(--brand)]">systemInstruction</code>)
            </label>
            <textarea
              rows={5}
              value={params.systemInstruction}
              onChange={(e) =>
                onChangeParams({ ...params, systemInstruction: e.target.value })
              }
              className="w-full arena-well p-2.5 text-[var(--fg)] font-mono text-xs"
              placeholder="Optional system instruction..."
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[var(--fg-secondary)] font-semibold">
                Target JSON Schema (<code className="text-[var(--brand)]">responseSchema</code>)
              </label>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  params.outputContract !== 'json_schema'
                    ? 'bg-[var(--surface-3)] text-[var(--fg-muted)]'
                    : schemaIsValidJson
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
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
              className="w-full arena-well p-2.5 text-[var(--fg)] font-mono text-xs"
            />
          </div>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
              Configurable Reference Tier Rates (USD per 1M tokens — edit to match your API contract):
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {LANE_ORDER.map((k) => {
              const cfg = MODEL_LANES[k];
              const rates = pricingMap[k];
              return (
                <div key={k} className="arena-well p-2.5 space-y-2">
                  <div className="font-semibold text-[var(--fg)] flex items-center justify-between">
                    <span>{cfg.name}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold"
                      style={{
                        backgroundColor: `${cfg.accentHex}22`,
                        color: cfg.secondaryHex,
                      }}
                    >
                      {cfg.symbol}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="block">
                      <span className="text-[10px] text-[var(--fg-muted)] block">
                        Text/1M
                      </span>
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
                        className="w-full rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-1 font-mono text-[var(--fg)]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[var(--fg-muted)] block">
                        Media/1M
                      </span>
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
                        className="w-full rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-1 font-mono text-[var(--fg)]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-[var(--fg-muted)] block">
                        Out+Thk/1M
                      </span>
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
                        className="w-full rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-1 font-mono text-[var(--fg)]"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
            <KeyRound className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
            <span className="text-[var(--fg-muted)]">
              Optional Session API Key Override (uses server{' '}
              <code className="text-[var(--fg)]">GEMINI_API_KEY</code> when blank):
            </span>
            <input
              type="password"
              value={byokKey}
              onChange={(e) => onChangeByokKey(e.target.value)}
              placeholder="Leave blank to use Cloud Run / .env.local key"
              className="flex-1 min-w-[220px] arena-well px-2.5 py-1 font-mono text-[var(--fg)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
