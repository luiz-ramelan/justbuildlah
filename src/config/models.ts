import { LaneKey, ModelLaneConfig, DeveloperParams, PricingRates } from '@/types/arena';

export const LANE_ORDER: LaneKey[] = ['helium', 'hydrogen', 'neon', 'carbon'];

export const MODEL_LANES: Record<LaneKey, ModelLaneConfig> = {
  helium: {
    key: 'helium',
    defaultModelId: 'gemini-3.5-flash-lite',
    elementName: 'Helium',
    elementSymbol: 'He',
    atomicNumber: 2,
    mascotName: 'Zip',
    displayName: 'Gemini 3.5 Flash-Lite',
    roleLabel: 'Zero-Thinking Baseline',
    tagline: 'Instant non-thinking courier — ultra-low latency & cost floor',
    supportsThinking: false,
    accentHex: '#38bdf8',
    secondaryHex: '#0284c7',
    defaultPricing: {
      inputTextPer1M: 0.10,
      inputMediaPer1M: 0.10,
      outputPer1M: 0.40,
    },
  },
  hydrogen: {
    key: 'hydrogen',
    defaultModelId: 'gemini-4-hydrogen',
    elementName: 'Hydrogen',
    elementSymbol: 'H',
    atomicNumber: 1,
    mascotName: 'Hydro',
    displayName: 'Gemini 4 Hydrogen',
    roleLabel: 'Fast Thinking Lightweight',
    tagline: 'Ultralight Gemini 4 reasoning atom — fast thought-to-answer speed',
    supportsThinking: true,
    accentHex: '#34d399',
    secondaryHex: '#059669',
    defaultPricing: {
      inputTextPer1M: 0.25,
      inputMediaPer1M: 0.30,
      outputPer1M: 1.20,
    },
  },
  neon: {
    key: 'neon',
    defaultModelId: 'gemini-4-neon',
    elementName: 'Neon',
    elementSymbol: 'Ne',
    atomicNumber: 10,
    mascotName: 'Pulse',
    displayName: 'Gemini 4 Neon',
    roleLabel: 'Balanced Multimodal Workhorse',
    tagline: 'Electric plasma synth-bot — sweet spot for multimodal & JSON rigor',
    supportsThinking: true,
    accentHex: '#c084fc',
    secondaryHex: '#9333ea',
    defaultPricing: {
      inputTextPer1M: 0.80,
      inputMediaPer1M: 1.00,
      outputPer1M: 3.50,
    },
  },
  carbon: {
    key: 'carbon',
    defaultModelId: 'gemini-4-carbon',
    elementName: 'Carbon',
    elementSymbol: 'C',
    atomicNumber: 6,
    mascotName: 'Titan',
    displayName: 'Gemini 4 Carbon',
    roleLabel: 'Flagship Deep Reasoning',
    tagline: 'Diamond-core golem — catches subtle visual, math & SLA edge cases',
    supportsThinking: true,
    accentHex: '#fbbf24',
    secondaryHex: '#d97706',
    defaultPricing: {
      inputTextPer1M: 2.50,
      inputMediaPer1M: 3.00,
      outputPer1M: 10.00,
    },
  },
};

export const DEFAULT_PRICING_MAP: Record<LaneKey, PricingRates> = {
  helium: { ...MODEL_LANES.helium.defaultPricing },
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
    'You are an accurate, concise engineering assistant. Follow output formatting instructions strictly.',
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
