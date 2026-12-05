import { OutputContractMode } from '@/types/arena';

export interface ArenaPreset {
  id: 'receipt-audit' | 'voice-triage' | 'cloud-run-sla';
  badge: string;
  title: string;
  subtitle: string;
  modalityHint: 'image' | 'audio' | 'text';
  prompt: string;
  systemInstruction: string;
  outputContract: OutputContractMode;
  jsonSchema: Record<string, unknown>;
  expectedTrapNote: string;
}

export const ARENA_PRESETS: ArenaPreset[] = [
  {
    id: 'receipt-audit',
    badge: 'Image + JSON',
    title: 'Receipt Audit Trap',
    subtitle: 'Ignores crossed-out VOID item & catches +$2.00 printed total error',
    modalityHint: 'image',
    prompt:
      'Audit this expense receipt image carefully. Extract ONLY valid purchased line items (exclude any crossed-out or VOID items). Calculate the exact mathematical total (valid items subtotal + 10% service charge + 9% GST on subtotal+service), compare it against the TOTAL CHARGED printed on the receipt, and report whether there is a billing discrepancy.',
    systemInstruction:
      'You are a meticulous corporate finance auditor. Never include voided/cancelled line items in subtotals. Verify receipt arithmetic independently.',
    outputContract: 'json_schema',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        merchant: { type: 'STRING' },
        validItems: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              name: { type: 'STRING' },
              amount: { type: 'NUMBER' },
            },
            required: ['name', 'amount'],
          },
        },
        excludedVoidItem: { type: 'STRING' },
        computedTotalSgd: { type: 'NUMBER' },
        printedTotalSgd: { type: 'NUMBER' },
        hasDiscrepancy: { type: 'BOOLEAN' },
        discrepancyAmountSgd: { type: 'NUMBER' },
        auditSummary: { type: 'STRING' },
      },
      required: [
        'merchant',
        'validItems',
        'computedTotalSgd',
        'printedTotalSgd',
        'hasDiscrepancy',
        'discrepancyAmountSgd',
        'auditSummary',
      ],
    },
    expectedTrapNote:
      'Ground truth: 4 valid items = $100.00 (excludes $12.00 VOID Espresso Pitcher) + $10.00 service + $9.90 GST = $119.90 computed vs $121.90 printed (+$2.00 overcharge).',
  },
  {
    id: 'voice-triage',
    badge: 'Voice + JSON',
    title: 'On-Call Voice Triage',
    subtitle: 'Native audio bug report → P0 incident ticket & rollback flag',
    modalityHint: 'audio',
    prompt:
      'Listen directly to this spoken on-call engineering voice note. Extract the incident severity, affected cloud region, suspected deploy version, exact emergency rollback feature flag, webhook failure rate percentage, and a concise 3-step mitigation checklist.',
    systemInstruction:
      'You are an SRE incident commander. Extract exact technical identifiers (versions, UPPER_SNAKE_CASE feature flags, error codes) accurately from spoken audio.',
    outputContract: 'json_schema',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        severity: { type: 'STRING', enum: ['P0', 'P1', 'P2', 'P3'] },
        region: { type: 'STRING' },
        suspectedVersion: { type: 'STRING' },
        rollbackFlag: { type: 'STRING' },
        failureRatePercent: { type: 'NUMBER' },
        mitigationChecklist: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
      },
      required: [
        'severity',
        'region',
        'suspectedVersion',
        'rollbackFlag',
        'failureRatePercent',
        'mitigationChecklist',
      ],
    },
    expectedTrapNote:
      'Ground truth from native audio: Severity P0, Singapore region, deploy v2.14, 30% webhook 504 retries, rollback flag DISABLE_ASYNC_LEDGER.',
  },
  {
    id: 'cloud-run-sla',
    badge: 'Reasoning Trap',
    title: 'Cloud Run SLA Trap',
    subtitle: 'Tests cold-start p99 latency math (8.3s > 8.0s SLA) & warm vCPU cost',
    modalityHint: 'text',
    prompt:
      'A Cloud Run service receives an instantaneous burst of 120 concurrent SSE streams. Each stream has a 1.5s warm TTFT and streams 400 output tokens at 80 tokens/sec. Each instance handles concurrency=40 (configured with 2 vCPUs billed at $0.000024 per vCPU-second). Scaling out a cold instance adds a 1.8s cold-start penalty, and our strict p99 end-to-end completion SLA is 8.0s. Currently min-instances=2.\n\n1) Does min-instances=2 meet the 8.0s p99 SLA during this 120-stream burst? Show exact warm vs cold stream completion times.\n2) What is the minimum min-instances setting required to meet the 8.0s p99 SLA?\n3) What is the exact 5-minute (300s) warm compute cost in USD for that minimum instance count?',
    systemInstruction:
      'You are a Google Cloud principal systems architect. Verify queueing and cold-start tail latency carefully before concluding.',
    outputContract: 'json_schema',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        minInstances2PassesSla: { type: 'BOOLEAN' },
        warmStreamTotalSec: { type: 'NUMBER' },
        coldStreamTotalSec: { type: 'NUMBER' },
        requiredMinInstances: { type: 'INTEGER' },
        fiveMinWarmCostUsd: { type: 'NUMBER' },
        explanation: { type: 'STRING' },
      },
      required: [
        'minInstances2PassesSla',
        'warmStreamTotalSec',
        'coldStreamTotalSec',
        'requiredMinInstances',
        'fiveMinWarmCostUsd',
        'explanation',
      ],
    },
    expectedTrapNote:
      'Ground truth: Warm = 1.5s + (400/80)s = 6.5s (80 streams on 2 instances). Remaining 40 streams hit cold start: 1.8s + 6.5s = 8.3s > 8.0s SLA (FAILS!). Needs min-instances=3; 5-min cost = 3 * 2 vCPU * 300s * $0.000024 = $0.0432.',
  },
];
