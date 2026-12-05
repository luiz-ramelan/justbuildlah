import { ArenaPersonaMode, OutputContractMode } from '@/types/arena';

export interface RemixChip {
  label: string;
  appendPrompt: string;
}

export interface ArenaPreset {
  id: string;
  persona: ArenaPersonaMode;
  emoji: string;
  badge: string;
  title: string;
  subtitle: string;
  modalityHint: 'image' | 'audio' | 'text';
  sampleVariant?: 'receipt' | 'fridge' | 'oncall_voice' | 'weekend_voice';
  prompt: string;
  systemInstruction: string;
  outputContract: OutputContractMode;
  recommendedMaxOutputTokens?: number;
  jsonSchema: Record<string, unknown>;
  expectedTrapNote: string;
  remixChips?: RemixChip[];
}

export const BUILDER_PRESETS: ArenaPreset[] = [
  {
    id: 'fridge-dinner',
    persona: 'builders',
    emoji: '🍳',
    badge: 'Photo + Ideas',
    title: 'Fridge Leftovers → 15-Min Dinner',
    subtitle: 'Snap your open fridge and get 2 fast, tasty meal ideas',
    modalityHint: 'image',
    sampleVariant: 'fridge',
    prompt:
      "Look inside my open fridge! Spot what ingredients I actually have on the shelves and give me 2 fun, delicious 15-minute meal ideas using ONLY these items (plus basic cooking oil, salt, and pepper). Keep the steps super simple!",
    systemInstruction:
      'You are a warm, creative home chef. First list the ingredients you spot on each shelf, then give 2 easy recipes with short headings and bullet points. Do not invent meat or groceries not visible in the fridge.',
    outputContract: 'freeform',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        ingredientsSpotted: { type: 'ARRAY', items: { type: 'STRING' } },
        recipes: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              prepTimeMinutes: { type: 'INTEGER' },
              steps: { type: 'ARRAY', items: { type: 'STRING' } },
            },
            required: ['title', 'prepTimeMinutes', 'steps'],
          },
        },
      },
      required: ['ingredientsSpotted', 'recipes'],
    },
    expectedTrapNote:
      'Inside the fridge: Bananas, red & yellow bell peppers, oranges, speckled quail eggs + brown eggs, fresh herbs, cabbage, cucumbers, tomatoes, and a sealed leftover container!',
    remixChips: [
      { label: '🌶️ Make it Spicy', appendPrompt: 'Give both dishes a bold, zesty kick!' },
      { label: '💪 High-Protein', appendPrompt: 'Focus on maximizing protein with the eggs & quail eggs.' },
      { label: '🍳 One-Pan Only', appendPrompt: 'Restrict to strictly one pan for fast cleanup.' },
      { label: '🍹 Add Fresh Drink', appendPrompt: 'Pair it with a quick refreshing fruit drink from the top shelves!' },
    ],
  },
  {
    id: 'weekend-voice',
    persona: 'builders',
    emoji: '🎙️',
    badge: 'Voice Note',
    title: 'Voice Note → Saturday Hangout Plan',
    subtitle: 'Turn a quick spoken voice memo into a rain-proof group itinerary',
    modalityHint: 'audio',
    sampleVariant: 'weekend_voice',
    prompt:
      'Listen to my voice note and put together a fun, stress-free Saturday afternoon hangout plan for the 4 of us—include vegetarian-friendly food, a rain-proof activity, and estimated cost per person!',
    systemInstruction:
      'You are a lively local weekend concierge. Keep recommendations practical, upbeat, budget-conscious, and easy to scan.',
    outputContract: 'freeform',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        vibeSummary: { type: 'STRING' },
        stops: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              time: { type: 'STRING' },
              placeType: { type: 'STRING' },
              whyItFits: { type: 'STRING' },
              estCostPerPerson: { type: 'NUMBER' },
            },
            required: ['time', 'placeType', 'whyItFits', 'estCostPerPerson'],
          },
        },
        totalEstPerPerson: { type: 'NUMBER' },
      },
      required: ['vibeSummary', 'stops', 'totalEstPerPerson'],
    },
    expectedTrapNote:
      'Voice memo details: 4 friends around Marina Bay on Saturday afternoon, 1 vegetarian, under $35/person total, cozy indoor option if it rains.',
    remixChips: [
      { label: '💸 Keep Under $20', appendPrompt: 'Tighten total budget to under $20 per person!' },
      { label: '🍰 Add Dessert Stop', appendPrompt: 'Squeeze in an iconic dessert or matcha stop.' },
      { label: '📸 Cute Photo Spots', appendPrompt: 'Highlight the best aesthetic photo spots along the route.' },
    ],
  },
  {
    id: 'group-bill-split',
    persona: 'builders',
    emoji: '💸',
    badge: 'Daily Life',
    title: 'Messy Group Chat → Fair Bill Split',
    subtitle: 'Untangle uneven trip expenses into the fewest PayNow transfers',
    modalityHint: 'text',
    prompt:
      "Help untangle our messy group chat from today's day trip and tell us the simplest way to settle up:\n• Maya paid $84 for the car rental + petrol (for all 4 of us: Maya, Liam, Chloe, Sam).\n• Liam paid $48 for brunch for all 4 of us.\n• Chloe paid $36 for cafe pastries, EXCEPT Sam skipped pastries because he was full (only Maya, Liam, and Chloe shared them).\n• Sam paid $20 for parking for everyone.\n\nShow each person's fair share and the minimum transfers needed so everyone is square!",
    systemInstruction:
      'You are a friendly, crystal-clear group expense helper. Double-check who shared each item before dividing, show simple math, and keep the tone warm.',
    outputContract: 'freeform',
    jsonSchema: {
      type: 'OBJECT',
      properties: {
        totalTripSpend: { type: 'NUMBER' },
        fairSharePerPerson: {
          type: 'OBJECT',
          properties: {
            Maya: { type: 'NUMBER' },
            Liam: { type: 'NUMBER' },
            Chloe: { type: 'NUMBER' },
            Sam: { type: 'NUMBER' },
          },
          required: ['Maya', 'Liam', 'Chloe', 'Sam'],
        },
        settlements: { type: 'ARRAY', items: { type: 'STRING' } },
      },
      required: ['totalTripSpend', 'fairSharePerPerson', 'settlements'],
    },
    expectedTrapNote:
      'Check: Shared by 4 = ($84+$48+$20)/4 = $38 each. Pastries ($36/3 = $12) add to Maya, Liam & Chloe ($50 each), while Sam owes $38 (paid $20 → Sam pays Maya $18; Liam pays Maya $2; Chloe pays Maya $14)!',
    remixChips: [
      { label: '💬 Write Cute WhatsApp Msg', appendPrompt: 'Also draft a friendly, funny 3-line WhatsApp message I can paste into the group chat!' },
      { label: '🏆 Add Trip Superlatives', appendPrompt: 'Give each friend a lighthearted trip award based on what they paid for!' },
    ],
  },
  {
    id: 'bakery-web-ui-builder',
    persona: 'builders',
    emoji: '🥐',
    badge: 'Live Web UI',
    title: 'Artisanal Bakery Website',
    subtitle: 'See the code AND live animated bakery page rendered side-by-side',
    modalityHint: 'text',
    prompt:
      'Build a warm, modern, artisanal landing page for my bakery business with smooth UI animations.',
    systemInstruction:
      'You are an award-winning web designer. Output ONLY a complete, self-contained single-file HTML5 document (<!DOCTYPE html> ... </html>) with inline <style> and vanilla <script>. Use a warm artisanal palette (cream, toasted crust, terracotta, espresso), crisp inline SVG croissant/sourdough illustrations (no broken external image URLs or external CDN scripts), smooth CSS animations and hover micro-interactions, a featured pastry menu grid, and an interactive order basket counter. CRITICAL: Ensure every element and section is visible immediately on load (NEVER leave elements stuck at opacity: 0 waiting for IntersectionObserver scroll events). Keep code clean and complete through </html>.',
    outputContract: 'html_preview',
    recommendedMaxOutputTokens: 24576,
    jsonSchema: {},
    expectedTrapNote:
      'Outputs 1) complete HTML/CSS/JS code + 2) live interactive preview scaled from a 1200px desktop viewport (click Fullscreen to test hover animations & basket clicks!).',
    remixChips: [
      { label: '🛒 Interactive Pastry Basket', appendPrompt: 'Include a working Add-to-Basket button on each pastry with a live cart drawer and total price!' },
      { label: '☕ Espresso & Matcha Bar', appendPrompt: 'Add a warm specialty coffee & matcha pairing section.' },
      { label: '🕒 Daily Bake Schedule', appendPrompt: 'Add a live-style "Fresh Out of the Oven" hourly bake schedule timeline.' },
      { label: '🌅 Golden Hour Palette', appendPrompt: 'Use a rich golden-hour terracotta, honey, and warm linen aesthetic.' },
    ],
  },
];

export const DEVELOPER_PRESETS: ArenaPreset[] = [
  {
    id: 'receipt-audit',
    persona: 'developers',
    emoji: '🧾',
    badge: 'Vision + JSON',
    title: 'Receipt Audit Trap',
    subtitle: 'Excludes crossed-out VOID item & catches +$2.00 printed total error',
    modalityHint: 'image',
    sampleVariant: 'receipt',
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
    persona: 'developers',
    emoji: '🚨',
    badge: 'Native Audio + JSON',
    title: 'On-Call Voice Triage',
    subtitle: 'Native audio bug report → P0 incident ticket & rollback flag',
    modalityHint: 'audio',
    sampleVariant: 'oncall_voice',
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
    persona: 'developers',
    emoji: '🧠',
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
  {
    id: 'bakery-web-ui-dev',
    persona: 'developers',
    emoji: '🥐',
    badge: 'Code + Live UI',
    title: 'Artisanal Bakery Web UI',
    subtitle: 'Single-file HTML/CSS/JS generation, animation polish & sandboxed live render',
    modalityHint: 'text',
    prompt:
      'Build a warm, modern, artisanal landing page for my bakery business with smooth UI animations.',
    systemInstruction:
      'Output ONLY a complete, self-contained single-file HTML5 document (<!DOCTYPE html> ... </html>) with inline <style> and vanilla <script>. Do not use external CDN dependencies or external image URLs that may fail offline—craft rich CSS gradients, editorial typography, custom inline SVG bakery artwork, smooth CSS transitions/keyframe animations, a filterable pastry menu, and a working interactive basket/cart. CRITICAL: Ensure every element is visible immediately on load (NEVER leave sections stuck at opacity: 0 waiting for IntersectionObserver scroll triggers). Keep the single-file code crisp (~220-280 lines) and end cleanly with </html>.',
    outputContract: 'html_preview',
    recommendedMaxOutputTokens: 24576,
    jsonSchema: {},
    expectedTrapNote:
      'Benchmark guards active: maxOutputTokens=24576 (prevents thinking truncation), sandbox="allow-scripts" with in-memory localStorage shim, 1200px virtual viewport scaling + fullscreen modal.',
  },
];

export const ARENA_PRESETS: ArenaPreset[] = [
  ...BUILDER_PRESETS,
  ...DEVELOPER_PRESETS,
];
