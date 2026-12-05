import { NextRequest } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { LANE_ORDER, MODEL_LANES } from '@/config/models';
import { JudgeLaneScore, JudgeVerdict, LaneKey, OutputContractMode } from '@/types/arena';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface JudgeCandidateInput {
  laneKey: LaneKey;
  outputText: string;
  totalMs: number | null;
  estimatedCostUsd: number;
  schemaValid: boolean;
}

interface JudgeRequestPayload {
  prompt: string;
  outputContract: OutputContractMode;
  expectedSchemaText?: string;
  candidates: JudgeCandidateInput[];
}

export async function POST(req: NextRequest): Promise<Response> {
  const apiKey = (
    req.headers.get('x-gemini-api-key') ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return Response.json({ error: 'Missing GEMINI_API_KEY' }, { status: 401 });
  }

  let payload: JudgeRequestPayload;
  try {
    payload = (await req.json()) as JudgeRequestPayload;
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const judgeModelId = (process.env.GEMINI_JUDGE_MODEL || 'gemini-4-hydrogen').trim();
  const ai = new GoogleGenAI({ apiKey });
  const t0 = performance.now();

  const candidateSummary = payload.candidates
    .map((c) => {
      const cfg = MODEL_LANES[c.laneKey];
      return [
        `=== LANE: ${c.laneKey} (${cfg.displayName}) ===`,
        `Latency: ${c.totalMs ?? 'N/A'} ms | Cost: $${c.estimatedCostUsd.toFixed(6)} | Deterministic Schema Valid: ${c.schemaValid}`,
        `Output:`,
        c.outputText.slice(0, 3500) || '(empty)',
      ].join('\n');
    })
    .join('\n\n');

  const judgePrompt = [
    `You are an impartial principal AI evaluation judge scoring 4 Gemini model lanes on a practical engineering benchmark.`,
    `User Prompt:\n${payload.prompt}`,
    payload.outputContract === 'json_schema' && payload.expectedSchemaText
      ? `Target JSON Schema:\n${payload.expectedSchemaText}`
      : payload.outputContract === 'html_preview'
      ? `Output Mode: Complete Single-File Interactive HTML/CSS/JS Web UI (penalize truncated HTML missing </html>, broken external dependencies, or opacity:0 scroll-reveal traps; reward rich warm artisanal craft, inline SVG/layout polish, and interactive JS controls).`
      : `Output Mode: Freeform`,
    `\nModel Submissions & Telemetry:\n${candidateSummary}`,
    `\nScore every lane from 1 to 10 on accuracy, completeness, instructionFollowing, and overall.`,
    `If a lane failed deterministic schema validation or produced empty output, penalize instructionFollowing and overall heavily.`,
    `Choose highestQualityLane (best overall accuracy/completeness) and bestValueLane (Pareto optimal balance of high accuracy, low latency, and low cost—preferring a fast/cheaper model when its quality matches or nearly matches Carbon).`,
  ].join('\n');

  try {
    const res = await ai.models.generateContent({
      model: judgeModelId,
      contents: [{ role: 'user', parts: [{ text: judgePrompt }] }],
      config: {
        temperature: 0.1,
        thinkingConfig: { thinkingLevel: 'LOW' },
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            bestValueLane: { type: 'STRING', enum: LANE_ORDER },
            highestQualityLane: { type: 'STRING', enum: LANE_ORDER },
            recommendationHeadline: { type: 'STRING' },
            recommendationDetail: { type: 'STRING' },
            laneScores: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  laneKey: { type: 'STRING', enum: LANE_ORDER },
                  accuracy: { type: 'NUMBER' },
                  completeness: { type: 'NUMBER' },
                  instructionFollowing: { type: 'NUMBER' },
                  overall: { type: 'NUMBER' },
                  note: { type: 'STRING' },
                },
                required: [
                  'laneKey',
                  'accuracy',
                  'completeness',
                  'instructionFollowing',
                  'overall',
                  'note',
                ],
              },
            },
          },
          required: [
            'bestValueLane',
            'highestQualityLane',
            'recommendationHeadline',
            'recommendationDetail',
            'laneScores',
          ],
        } as never,
      } as never,
    });

    const raw = (res.text || '{}').trim();
    const parsed = JSON.parse(raw) as {
      bestValueLane: LaneKey;
      highestQualityLane: LaneKey;
      recommendationHeadline: string;
      recommendationDetail: string;
      laneScores: JudgeLaneScore[];
    };

    const scoresMap = {} as Record<LaneKey, JudgeLaneScore>;
    for (const k of LANE_ORDER) {
      const found = parsed.laneScores?.find((s) => s.laneKey === k);
      scoresMap[k] = found || {
        laneKey: k,
        accuracy: 5,
        completeness: 5,
        instructionFollowing: 5,
        overall: 5,
        note: 'No score returned',
      };
    }

    const verdict: JudgeVerdict = {
      judgeModelId,
      judgeDurationMs: Math.round(performance.now() - t0),
      bestValueLane: parsed.bestValueLane,
      highestQualityLane: parsed.highestQualityLane,
      recommendationHeadline: parsed.recommendationHeadline,
      recommendationDetail: parsed.recommendationDetail,
      scores: scoresMap,
    };

    return Response.json(verdict);
  } catch (err) {
    return Response.json(
      {
        error:
          err instanceof Error ? err.message.slice(0, 250) : 'Judge evaluation failed',
      },
      { status: 500 }
    );
  }
}
