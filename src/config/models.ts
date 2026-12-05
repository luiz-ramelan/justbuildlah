import { LaneKey, ModelLaneConfig, DeveloperParams, PricingRates } from '@/types/arena';

export const LANE_ORDER: LaneKey[] = ['flash', 'hydrogen', 'neon', 'carbon'];

/**
 * Official Google Gemini 4-Color Brand Palette:
 * - Blue   (#4285F4) → Flash
 * - Green  (#34A853) → Hydrogen
 * - Yellow (#FBBC04) → Neon
 * - Red    (#EA4335) → Carbon
 */
export const MODEL_LANES: Record<LaneKey, ModelLaneConfig> = {
  flash: {
    key: 'flash',
    defaultModelId: 'gemini-3.5-flash-lite',
    name: 'Flash',
    symbol: '⚡',
    colorName: 'Blue',
    displayName: 'Gemini 3.5 Flash-Lite',
    roleLabel: 'Zero-Thinking Baseline',
    tagline: 'Instant non-thinking baseline — ultra-low latency & cost floor',
    supportsThinking: false,
    accentHex: '#4285F4',
    secondaryHex: '#1967D2',
    defaultPricing: {
      inputTextPer1M: 0.10,
      inputMediaPer1M: 0.10,
      outputPer1M: 0.40,
    },
  },
  hydrogen: {
    key: 'hydrogen',
    defaultModelId: 'gemini-4-hydrogen',
    name: 'Hydrogen',
    symbol: 'H',
    atomicNumber: 1,
    colorName: 'Green',
    displayName: 'Gemini 4 Hydrogen',
    roleLabel: 'Fast Thinking Lightweight',
    tagline: 'Rapid Gemini 4 execution — lightweight reasoning with swift turnaround',
    supportsThinking: true,
    accentHex: '#34A853',
    secondaryHex: '#188038',
    defaultPricing: {
      inputTextPer1M: 0.25,
      inputMediaPer1M: 0.30,
      outputPer1M: 1.20,
    },
  },
  neon: {
    key: 'neon',
    defaultModelId: 'gemini-4-neon',
    name: 'Neon',
    symbol: 'Ne',
    atomicNumber: 10,
    colorName: 'Yellow',
    displayName: 'Gemini 4 Neon',
    roleLabel: 'Balanced Multimodal Workhorse',
    tagline: 'Frontier multimodal balance — adjustable thinking for creative & structured tasks',
    supportsThinking: true,
    accentHex: '#FBBC04',
    secondaryHex: '#E37400',
    defaultPricing: {
      inputTextPer1M: 0.80,
      inputMediaPer1M: 1.00,
      outputPer1M: 3.50,
    },
  },
  carbon: {
    key: 'carbon',
    defaultModelId: 'gemini-4-carbon',
    name: 'Carbon',
    symbol: 'C',
    atomicNumber: 6,
    colorName: 'Red',
    displayName: 'Gemini 4 Carbon',
    roleLabel: 'Flagship Deep Reasoning',
    tagline: 'Strongest Gemini 4 reasoning — catches subtle visual, math & SLA edge cases',
    supportsThinking: true,
    accentHex: '#EA4335',
    secondaryHex: '#C5221F',
    defaultPricing: {
      inputTextPer1M: 2.50,
      inputMediaPer1M: 3.00,
      outputPer1M: 10.00,
    },
  },
};

export const DEFAULT_PRICING_MAP: Record<LaneKey, PricingRates> = {
  flash: { ...MODEL_LANES.flash.defaultPricing },
  hydrogen: { ...MODEL_LANES.hydrogen.defaultPricing },
  neon: { ...MODEL_LANES.neon.defaultPricing },
  carbon: { ...MODEL_LANES.carbon.defaultPricing },
};

export const DEFAULT_DEVELOPER_PARAMS: DeveloperParams = {
  thinkingLevel: 'MEDIUM',
  includeThoughts: true,
  temperature: 0.2,
  topP: 0.95,
  maxOutputTokens: 4096,
  systemInstruction:
    'You are an accurate, concise assistant. Follow formatting instructions strictly.',
  outputContract: 'freeform',
  jsonSchemaText: JSON.stringify(
    {
      type: 'OBJECT',
      properties: {
        summary: { type: 'STRING' },
        confidence: { type: 'NUMBER' },
      },
      required: ['summary', 'confidence'],
    },
    null,
    2
  ),
  slaMaxLatencyMs: 10000,
  slaMaxCostUsd: 0.01,
};
