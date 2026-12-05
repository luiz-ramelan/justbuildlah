export type ArenaPersonaMode = 'builders' | 'developers';

export type ThemeMode = 'dark' | 'light';

export type ThinkingLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type OutputContractMode = 'freeform' | 'json_schema' | 'html_preview';

export type LaneKey = 'flash' | 'hydrogen' | 'neon' | 'carbon';

export type LaneStatus =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'streaming'
  | 'done'
  | 'schema_fail'
  | 'error';

export type LaneBadge =
  | 'fastest'
  | 'cheapest'
  | 'highest_quality'
  | 'best_value'
  | 'sla_breach'
  | 'user_pick';

export interface PricingRates {
  inputTextPer1M: number;
  inputMediaPer1M: number;
  outputPer1M: number;
}

export interface ModelLaneConfig {
  key: LaneKey;
  defaultModelId: string;
  name: string;
  symbol: string;
  atomicNumber?: number;
  colorName: 'Blue' | 'Green' | 'Yellow' | 'Red';
  displayName: string;
  roleLabel: string;
  tagline: string;
  supportsThinking: boolean;
  accentHex: string;
  secondaryHex: string;
  defaultPricing: PricingRates;
}

export interface DeveloperParams {
  thinkingLevel: ThinkingLevel;
  includeThoughts: boolean;
  temperature: number;
  topP: number;
  maxOutputTokens: number;
  systemInstruction: string;
  outputContract: OutputContractMode;
  jsonSchemaText: string;
  slaMaxLatencyMs: number;
  slaMaxCostUsd: number;
}

export interface AttachedImage {
  mimeType: string;
  base64: string;
  previewUrl: string;
  label: string;
  width?: number;
  height?: number;
}

export interface AttachedAudio {
  mimeType: string;
  base64: string;
  audioUrl: string;
  durationSec: number;
  label: string;
}

export interface ModalityTokens {
  textInput: number;
  imageInput: number;
  audioInput: number;
  thinking: number;
  output: number;
  total: number;
}

export interface LaneMetrics {
  firstChunkMs: number | null;
  firstAnswerMs: number | null;
  thinkDurationMs: number | null;
  streamDurationMs: number | null;
  totalMs: number | null;
  tokensPerSec: number | null;
  tokens: ModalityTokens;
  estimatedCostUsd: number;
  slaLatencyPassed: boolean | null;
  slaCostPassed: boolean | null;
}

export interface SchemaCheckResult {
  checked: boolean;
  valid: boolean;
  errors: string[];
}

export interface JudgeLaneScore {
  laneKey: LaneKey;
  accuracy: number;
  completeness: number;
  instructionFollowing: number;
  overall: number;
  note: string;
}

export interface JudgeVerdict {
  judgeModelId: string;
  judgeDurationMs: number;
  bestValueLane: LaneKey;
  highestQualityLane: LaneKey;
  recommendationHeadline: string;
  recommendationDetail: string;
  scores: Record<LaneKey, JudgeLaneScore>;
}

export interface LaneRuntimeState {
  laneKey: LaneKey;
  resolvedModelId: string;
  status: LaneStatus;
  thoughtText: string;
  outputText: string;
  metrics: LaneMetrics;
  schemaCheck: SchemaCheckResult;
  badges: LaneBadge[];
  errorMessage?: string;
}

export interface BenchmarkStreamRequest {
  laneKey: LaneKey;
  prompt: string;
  image?: { mimeType: string; base64: string };
  audio?: { mimeType: string; base64: string };
  params: DeveloperParams;
}

export type BenchmarkSSEEvent =
  | { type: 'meta'; resolvedModelId: string }
  | { type: 'thought'; delta: string; elapsedMs: number }
  | { type: 'text'; delta: string; elapsedMs: number }
  | {
      type: 'done';
      resolvedModelId: string;
      firstChunkMs: number | null;
      firstAnswerMs: number | null;
      totalMs: number;
      tokens: ModalityTokens;
    }
  | { type: 'error'; message: string };
