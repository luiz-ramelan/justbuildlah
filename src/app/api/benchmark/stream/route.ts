import { NextRequest } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { MODEL_LANES } from '@/config/models';
import {
  BenchmarkSSEEvent,
  BenchmarkStreamRequest,
  LaneKey,
  ModalityTokens,
} from '@/types/arena';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function resolveModelId(laneKey: LaneKey): string {
  const envMap: Record<LaneKey, string | undefined> = {
    flash: process.env.GEMINI_MODEL_FLASH || process.env.GEMINI_MODEL_HELIUM,
    hydrogen: process.env.GEMINI_MODEL_HYDROGEN,
    neon: process.env.GEMINI_MODEL_NEON,
    carbon: process.env.GEMINI_MODEL_CARBON,
  };
  return (envMap[laneKey] || MODEL_LANES[laneKey].defaultModelId).trim();
}

export async function POST(req: NextRequest): Promise<Response> {
  const apiKey = (
    req.headers.get('x-gemini-api-key') ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return Response.json(
      { error: 'Missing GEMINI_API_KEY on server (or BYOK header).' },
      { status: 401 }
    );
  }

  let body: BenchmarkStreamRequest;
  try {
    body = (await req.json()) as BenchmarkStreamRequest;
  } catch {
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const { laneKey, prompt, image, audio, params } = body;
  if (!laneKey || !(laneKey in MODEL_LANES)) {
    return Response.json({ error: 'Unknown laneKey' }, { status: 400 });
  }
  if (!prompt?.trim() && !image && !audio) {
    return Response.json(
      { error: 'Provide at least text, image, or voice input.' },
      { status: 400 }
    );
  }

  const laneCfg = MODEL_LANES[laneKey];
  const resolvedModelId = resolveModelId(laneKey);
  const ai = new GoogleGenAI({ apiKey });

  const parts: Array<Record<string, unknown>> = [];
  if (prompt?.trim()) {
    parts.push({ text: prompt.trim() });
  }
  if (image?.base64 && image?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.base64,
      },
    });
  }
  if (audio?.base64 && audio?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: audio.mimeType,
        data: audio.base64,
      },
    });
  }

  // Enforce >= 16384 output tokens for full-page HTML Web UI generation
  // so thinking models never truncate mid-<style> or mid-</html>.
  const effectiveMaxOutputTokens =
    params.outputContract === 'html_preview'
      ? Math.max(params.maxOutputTokens || 0, 24576)
      : params.maxOutputTokens;

  const config: Record<string, unknown> = {
    temperature: params.temperature,
    topP: params.topP,
    maxOutputTokens: effectiveMaxOutputTokens,
  };

  if (params.systemInstruction?.trim()) {
    config.systemInstruction = params.systemInstruction.trim();
  }

  if (laneCfg.supportsThinking) {
    config.thinkingConfig = {
      thinkingLevel: params.thinkingLevel,
      includeThoughts: params.includeThoughts,
    };
  }

  if (params.outputContract === 'json_schema' && params.jsonSchemaText?.trim()) {
    config.responseMimeType = 'application/json';
    try {
      config.responseSchema = JSON.parse(params.jsonSchemaText);
    } catch {
      // If user typed invalid JSON schema in dev drawer, still enforce JSON mimeType
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (evt: BenchmarkSSEEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`));
        } catch {
          // Stream closed by client
        }
      };

      send({ type: 'meta', resolvedModelId });
      const t0 = performance.now();
      let firstChunkMs: number | null = null;
      let firstAnswerMs: number | null = null;

      let latestUsage: Record<string, unknown> | null = null;

      try {
        const responseStream = await ai.models.generateContentStream({
          model: resolvedModelId,
          contents: [{ role: 'user', parts }],
          config: config as never,
        });

        for await (const chunk of responseStream) {
          if (req.signal.aborted) break;
          const nowElapsed = Math.round(performance.now() - t0);
          if (firstChunkMs === null) {
            firstChunkMs = nowElapsed;
          }

          if (chunk.usageMetadata) {
            latestUsage = chunk.usageMetadata as unknown as Record<string, unknown>;
          }

          const candidateParts = chunk.candidates?.[0]?.content?.parts || [];
          for (const part of candidateParts) {
            const p = part as unknown as { thought?: boolean; text?: string };
            if (!p.text) continue;
            if (p.thought) {
              send({ type: 'thought', delta: p.text, elapsedMs: nowElapsed });
            } else {
              if (firstAnswerMs === null) {
                firstAnswerMs = nowElapsed;
              }
              send({ type: 'text', delta: p.text, elapsedMs: nowElapsed });
            }
          }
        }

        const totalMs = Math.round(performance.now() - t0);
        const tokens = extractModalityTokens(latestUsage);

        send({
          type: 'done',
          resolvedModelId,
          firstChunkMs,
          firstAnswerMs: firstAnswerMs ?? totalMs,
          totalMs,
          tokens,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message.slice(0, 300) : 'Model request failed';
        send({ type: 'error', message });
      } finally {
        try {
          controller.close();
        } catch {
          // ignore already-closed controller
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

function extractModalityTokens(usage: Record<string, unknown> | null): ModalityTokens {
  if (!usage) {
    return {
      textInput: 0,
      imageInput: 0,
      audioInput: 0,
      thinking: 0,
      output: 0,
      total: 0,
    };
  }

  let textInput = 0;
  let imageInput = 0;
  let audioInput = 0;

  const details = Array.isArray(usage.promptTokensDetails)
    ? (usage.promptTokensDetails as Array<{ modality?: string; tokenCount?: number }>)
    : [];

  for (const d of details) {
    const mod = (d.modality || '').toUpperCase();
    const count = Number(d.tokenCount || 0);
    if (mod === 'IMAGE' || mod === 'VIDEO') imageInput += count;
    else if (mod === 'AUDIO') audioInput += count;
    else textInput += count;
  }

  const promptTotal = Number(usage.promptTokenCount || 0);
  if (details.length === 0 && promptTotal > 0) {
    textInput = promptTotal;
  }

  const output = Number(usage.candidatesTokenCount || 0);
  const thinking = Number(usage.thoughtsTokenCount || 0);
  const total =
    Number(usage.totalTokenCount || 0) ||
    textInput + imageInput + audioInput + output + thinking;

  return {
    textInput,
    imageInput,
    audioInput,
    thinking,
    output,
    total,
  };
}
