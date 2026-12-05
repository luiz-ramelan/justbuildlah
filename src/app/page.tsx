'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArenaPersonaMode,
  AttachedAudio,
  AttachedImage,
  BenchmarkSSEEvent,
  DeveloperParams,
  JudgeVerdict,
  LaneBadge,
  LaneKey,
  LaneRuntimeState,
  PricingRates,
} from '@/types/arena';
import {
  DEFAULT_DEVELOPER_PARAMS,
  DEFAULT_PRICING_MAP,
  LANE_ORDER,
  MODEL_LANES,
} from '@/config/models';
import {
  computeEstimatedCostUsd,
  validateJsonOutput,
} from '@/lib/pricing';
import {
  encodeMonoWavAttachment,
  generateSampleReceiptAttachment,
  loadSampleVoiceClipAttachment,
  resizeImageFileToAttachment,
} from '@/lib/media';
import { ARENA_PRESETS, ArenaPreset } from '@/lib/presets';
import { ModelLaneCard } from '@/components/ModelLaneCard';
import { DeveloperParamsDrawer } from '@/components/DeveloperParamsDrawer';
import { VerdictPanel } from '@/components/VerdictPanel';
import {
  AudioLines,
  BrainCircuit,
  Code2,
  FileJson,
  FileText,
  Flame,
  ImagePlus,
  Info,
  Maximize2,
  Mic,
  Play,
  Square,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';

function createInitialLaneState(key: LaneKey): LaneRuntimeState {
  return {
    laneKey: key,
    resolvedModelId: MODEL_LANES[key].defaultModelId,
    status: 'idle',
    thoughtText: '',
    outputText: '',
    metrics: {
      firstChunkMs: null,
      firstAnswerMs: null,
      thinkDurationMs: null,
      streamDurationMs: null,
      totalMs: null,
      tokensPerSec: null,
      tokens: {
        textInput: 0,
        imageInput: 0,
        audioInput: 0,
        thinking: 0,
        output: 0,
        total: 0,
      },
      estimatedCostUsd: 0,
      slaLatencyPassed: null,
      slaCostPassed: null,
    },
    schemaCheck: { checked: false, valid: true, errors: [] },
    badges: [],
  };
}

function createInitialLanesMap(): Record<LaneKey, LaneRuntimeState> {
  return {
    helium: createInitialLaneState('helium'),
    hydrogen: createInitialLaneState('hydrogen'),
    neon: createInitialLaneState('neon'),
    carbon: createInitialLaneState('carbon'),
  };
}

export default function GeminiArenaPage() {
  const [personaMode, setPersonaMode] = useState<ArenaPersonaMode>('builders');
  const [prompt, setPrompt] = useState<string>(ARENA_PRESETS[0].prompt);
  const [activePreset, setActivePreset] = useState<ArenaPreset | null>(
    ARENA_PRESETS[0]
  );
  const [params, setParams] = useState<DeveloperParams>({
    ...DEFAULT_DEVELOPER_PARAMS,
    systemInstruction: ARENA_PRESETS[0].systemInstruction,
    outputContract: ARENA_PRESETS[0].outputContract,
    jsonSchemaText: JSON.stringify(ARENA_PRESETS[0].jsonSchema, null, 2),
  });
  const [pricingMap, setPricingMap] = useState<Record<LaneKey, PricingRates>>({
    helium: { ...DEFAULT_PRICING_MAP.helium },
    hydrogen: { ...DEFAULT_PRICING_MAP.hydrogen },
    neon: { ...DEFAULT_PRICING_MAP.neon },
    carbon: { ...DEFAULT_PRICING_MAP.carbon },
  });
  const [byokKey, setByokKey] = useState('');

  const [image, setImage] = useState<AttachedImage | null>(null);
  const [showImageLightbox, setShowImageLightbox] = useState(false);
  const [audio, setAudio] = useState<AttachedAudio | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [waveBars, setWaveBars] = useState<number[]>([18, 28, 42, 24, 34, 20]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Benchmark execution state
  const [lanes, setLanes] = useState<Record<LaneKey, LaneRuntimeState>>(
    createInitialLanesMap
  );
  const [isRunning, setIsRunning] = useState(false);
  const [judging, setJudging] = useState(false);
  const [verdict, setVerdict] = useState<JudgeVerdict | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load initial receipt image for Preset 1 on mount
  useEffect(() => {
    try {
      setImage(generateSampleReceiptAttachment());
    } catch {
      // SSR / non-canvas guard
    }
  }, []);

  // Recompute costs & SLA badges dynamically whenever pricingMap or SLA params change
  useEffect(() => {
    setLanes((prev) => {
      const next = { ...prev };
      for (const k of LANE_ORDER) {
        const st = prev[k];
        if (st.metrics.tokens.total > 0 || st.metrics.totalMs !== null) {
          const newCost = computeEstimatedCostUsd(st.metrics.tokens, pricingMap[k]);
          const slaLat =
            st.metrics.totalMs !== null
              ? st.metrics.totalMs <= params.slaMaxLatencyMs
              : null;
          const slaCost = newCost <= params.slaMaxCostUsd;
          const baseBadges: LaneBadge[] = st.badges.filter(
            (b) => b !== 'sla_breach'
          );
          if (slaLat === false || !slaCost) baseBadges.push('sla_breach');
          next[k] = {
            ...st,
            badges: baseBadges,
            metrics: {
              ...st.metrics,
              estimatedCostUsd: newCost,
              slaLatencyPassed: slaLat,
              slaCostPassed: slaCost,
            },
          };
        }
      }
      return next;
    });
  }, [pricingMap, params.slaMaxLatencyMs, params.slaMaxCostUsd]);

  // Clipboard image paste support
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const att = await resizeImageFileToAttachment(file);
            setImage(att);
            setActivePreset(null);
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const applyPreset = async (preset: ArenaPreset) => {
    setActivePreset(preset);
    setPrompt(preset.prompt);
    setParams((prev) => ({
      ...prev,
      systemInstruction: preset.systemInstruction,
      outputContract: preset.outputContract,
      jsonSchemaText: JSON.stringify(preset.jsonSchema, null, 2),
    }));
    setVerdict(null);
    setLanes(createInitialLanesMap());

    if (preset.modalityHint === 'image') {
      setAudio(null);
      setImage(generateSampleReceiptAttachment());
    } else if (preset.modalityHint === 'audio') {
      setImage(null);
      try {
        const sampleVoice = await loadSampleVoiceClipAttachment();
        setAudio(sampleVoice);
      } catch {
        // user can still record live voice
      }
    } else {
      setImage(null);
      setAudio(null);
    }
  };

  // Start live browser 16kHz mono WAV recording
  const startMicRecording = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = mediaStream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(mediaStream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      pcmChunksRef.current = [];

      processor.onaudioprocess = (ev) => {
        const channel = ev.inputBuffer.getChannelData(0);
        pcmChunksRef.current.push(new Float32Array(channel));
        // Compute RMS for live waveform bars
        let sum = 0;
        for (let i = 0; i < channel.length; i += 16) {
          sum += channel[i] * channel[i];
        }
        const rms = Math.min(1, Math.sqrt(sum / (channel.length / 16)) * 6);
        setWaveBars(
          Array.from({ length: 6 }, (_, idx) =>
            Math.round(14 + rms * 68 * (0.6 + ((idx * 37) % 5) * 0.1))
          )
        );
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      setRecording(true);
      setRecordSeconds(0);
      setLanes((prev) => {
        const next = { ...prev };
        for (const k of LANE_ORDER) {
          if (next[k].status === 'idle') {
            next[k] = { ...next[k], status: 'listening' };
          }
        }
        return next;
      });

      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s + 1 >= 15) {
            stopMicRecording();
            return 15;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      alert('Microphone permission was denied or no microphone was found. You can also click the On-Call Voice Triage preset to test with a bundled WAV clip!');
    }
  };

  const stopMicRecording = useCallback(() => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    const sampleRate = audioCtxRef.current?.sampleRate || 44100;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setRecording(false);

    if (pcmChunksRef.current.length > 0) {
      const wavAtt = encodeMonoWavAttachment(
        pcmChunksRef.current,
        sampleRate,
        'live-voice-prompt.wav'
      );
      setAudio(wavAtt);
      pcmChunksRef.current = [];
    }

    setLanes((prev) => {
      const next = { ...prev };
      for (const k of LANE_ORDER) {
        if (next[k].status === 'listening') {
          next[k] = { ...next[k], status: 'idle' };
        }
      }
      return next;
    });
  }, []);

  const stopRace = () => {
    abortRef.current?.abort();
    setIsRunning(false);
    setJudging(false);
  };

  const runBenchmarkRace = async () => {
    if (!prompt.trim() && !image && !audio) return;
    if (recording) stopMicRecording();

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setJudging(false);
    setVerdict(null);

    const freshLanes = createInitialLanesMap();
    for (const k of LANE_ORDER) {
      freshLanes[k].status = 'thinking';
    }
    setLanes(freshLanes);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (byokKey.trim()) {
      headers['x-gemini-api-key'] = byokKey.trim();
    }

    // Track final lane snapshots locally for immediate deterministic + Judge evaluation
    const completedSnapshots: Record<LaneKey, LaneRuntimeState> = {
      helium: { ...freshLanes.helium },
      hydrogen: { ...freshLanes.hydrogen },
      neon: { ...freshLanes.neon },
      carbon: { ...freshLanes.carbon },
    };

    await Promise.all(
      LANE_ORDER.map(async (laneKey) => {
        try {
          const res = await fetch('/api/benchmark/stream', {
            method: 'POST',
            headers,
            signal: controller.signal,
            body: JSON.stringify({
              laneKey,
              prompt,
              image: image
                ? { mimeType: image.mimeType, base64: image.base64 }
                : undefined,
              audio: audio
                ? { mimeType: audio.mimeType, base64: audio.base64 }
                : undefined,
              params,
            }),
          });

          if (!res.ok || !res.body) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `HTTP ${res.status}`);
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let accThought = '';
          let accText = '';
          let resolvedModelId = MODEL_LANES[laneKey].defaultModelId;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const evt = JSON.parse(line.slice(6)) as BenchmarkSSEEvent;

              if (evt.type === 'meta') {
                resolvedModelId = evt.resolvedModelId;
                setLanes((prev) => ({
                  ...prev,
                  [laneKey]: { ...prev[laneKey], resolvedModelId },
                }));
              } else if (evt.type === 'thought') {
                accThought += evt.delta;
                setLanes((prev) => ({
                  ...prev,
                  [laneKey]: {
                    ...prev[laneKey],
                    status: 'thinking',
                    thoughtText: accThought,
                  },
                }));
              } else if (evt.type === 'text') {
                accText += evt.delta;
                setLanes((prev) => ({
                  ...prev,
                  [laneKey]: {
                    ...prev[laneKey],
                    status: 'streaming',
                    outputText: accText,
                  },
                }));
              } else if (evt.type === 'error') {
                throw new Error(evt.message);
              } else if (evt.type === 'done') {
                const cost = computeEstimatedCostUsd(
                  evt.tokens,
                  pricingMap[laneKey]
                );
                const thinkDurationMs =
                  MODEL_LANES[laneKey].supportsThinking && evt.firstAnswerMs !== null
                    ? evt.firstAnswerMs
                    : 0;
                const streamDurationMs = Math.max(
                  0,
                  evt.totalMs - thinkDurationMs
                );
                const genTokens = evt.tokens.output + evt.tokens.thinking;
                const tokensPerSec =
                  evt.totalMs > 0 && genTokens > 0
                    ? Number(((genTokens / evt.totalMs) * 1000).toFixed(1))
                    : null;

                const schemaCheck =
                  params.outputContract === 'json_schema'
                    ? validateJsonOutput(accText, params.jsonSchemaText)
                    : { checked: false, valid: true, errors: [] };

                const slaLatPassed = evt.totalMs <= params.slaMaxLatencyMs;
                const slaCostPassed = cost <= params.slaMaxCostUsd;
                const finalStatus =
                  schemaCheck.checked && !schemaCheck.valid
                    ? 'schema_fail'
                    : 'done';

                const badges: LaneBadge[] = [];
                if (!slaLatPassed || !slaCostPassed) {
                  badges.push('sla_breach');
                }

                const finishedLane: LaneRuntimeState = {
                  laneKey,
                  resolvedModelId: evt.resolvedModelId,
                  status: finalStatus,
                  thoughtText: accThought,
                  outputText: accText,
                  schemaCheck,
                  badges,
                  metrics: {
                    firstChunkMs: evt.firstChunkMs,
                    firstAnswerMs: evt.firstAnswerMs,
                    thinkDurationMs,
                    streamDurationMs,
                    totalMs: evt.totalMs,
                    tokensPerSec,
                    tokens: evt.tokens,
                    estimatedCostUsd: cost,
                    slaLatencyPassed: slaLatPassed,
                    slaCostPassed: slaCostPassed,
                  },
                };

                completedSnapshots[laneKey] = finishedLane;
                setLanes((prev) => ({ ...prev, [laneKey]: finishedLane }));
              }
            }
          }
        } catch (err) {
          if (controller.signal.aborted) return;
          const msg = err instanceof Error ? err.message : 'Stream failed';
          const errState: LaneRuntimeState = {
            ...createInitialLaneState(laneKey),
            status: 'error',
            errorMessage: msg,
          };
          completedSnapshots[laneKey] = errState;
          setLanes((prev) => ({ ...prev, [laneKey]: errState }));
        }
      })
    );

    if (controller.signal.aborted) return;
    setIsRunning(false);

    // Award deterministic Fastest & Lowest Cost badges across valid lanes
    const validCompleted = LANE_ORDER.filter(
      (k) =>
        completedSnapshots[k].status === 'done' &&
        completedSnapshots[k].outputText.trim().length > 0
    );

    if (validCompleted.length > 0) {
      const fastestKey = validCompleted.reduce((a, b) =>
        (completedSnapshots[a].metrics.totalMs ?? Infinity) <=
        (completedSnapshots[b].metrics.totalMs ?? Infinity)
          ? a
          : b
      );
      const cheapestKey = validCompleted.reduce((a, b) =>
        completedSnapshots[a].metrics.estimatedCostUsd <=
        completedSnapshots[b].metrics.estimatedCostUsd
          ? a
          : b
      );

      setLanes((prev) => {
        const next = { ...prev };
        next[fastestKey] = {
          ...next[fastestKey],
          badges: Array.from(new Set([...next[fastestKey].badges, 'fastest'])),
        };
        next[cheapestKey] = {
          ...next[cheapestKey],
          badges: Array.from(new Set([...next[cheapestKey].badges, 'cheapest'])),
        };
        return next;
      });

      // Trigger structured Gemini-as-a-Judge rubric in background
      setJudging(true);
      try {
        const judgeRes = await fetch('/api/benchmark/judge', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            prompt,
            outputContract: params.outputContract,
            expectedSchemaText:
              params.outputContract === 'json_schema'
                ? params.jsonSchemaText
                : undefined,
            candidates: LANE_ORDER.map((k) => ({
              laneKey: k,
              outputText: completedSnapshots[k].outputText,
              totalMs: completedSnapshots[k].metrics.totalMs,
              estimatedCostUsd: completedSnapshots[k].metrics.estimatedCostUsd,
              schemaValid: completedSnapshots[k].schemaCheck.valid,
            })),
          }),
        });

        if (judgeRes.ok) {
          const judgeData = (await judgeRes.json()) as JudgeVerdict;
          setVerdict(judgeData);
          setLanes((prev) => {
            const next = { ...prev };
            const bv = judgeData.bestValueLane;
            const hq = judgeData.highestQualityLane;
            if (next[bv]) {
              next[bv] = {
                ...next[bv],
                badges: Array.from(new Set(['best_value', ...next[bv].badges])),
              };
            }
            if (next[hq]) {
              next[hq] = {
                ...next[hq],
                badges: Array.from(
                  new Set([...next[hq].badges, 'highest_quality'])
                ),
              };
            }
            return next;
          });
        }
      } catch {
        // Non-fatal if judge times out or aborts
      } finally {
        setJudging(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/35 via-[#050811] to-[#050811] text-slate-100">
      {/* Top Navbar with Persona Toggle */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#050811]/85 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-emerald-400 p-[1.5px]">
              <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center">
                <Flame className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  Gemini Arena
                </h1>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  Gemini 4 Multimodal Studio
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Right-size speed, token cost &amp; quality across Text, Image &amp; Native Voice
              </p>
            </div>
          </div>

          {/* Builders vs Developers Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => setPersonaMode('builders')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                personaMode === 'builders'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Builders
            </button>
            <button
              type="button"
              onClick={() => setPersonaMode('developers')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                personaMode === 'developers'
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Developers
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* === TOP MULTIMODAL COMMAND DOCK === */}
        <section
          onDragOver={(e) => e.preventDefault()}
          onDrop={async (e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              const att = await resizeImageFileToAttachment(file);
              setImage(att);
              setActivePreset(null);
            }
          }}
          className="rounded-2xl border border-slate-800 bg-slate-900/75 backdrop-blur-md p-4 sm:p-5 space-y-3.5 shadow-xl"
        >
          {/* 3 Built-In Example Benchmark Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
              Example Benchmarks:
            </span>
            {ARENA_PRESETS.map((preset) => {
              const isSelected = activePreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`group inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer ${
                    isSelected
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
                      : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    {preset.badge}
                  </span>
                  <span className="font-semibold">{preset.title}</span>
                </button>
              );
            })}
          </div>

          {/* Ground-Truth Benchmark Trap Banner */}
          {activePreset && (
            <div className="flex items-start gap-2 rounded-xl bg-indigo-950/35 border border-indigo-500/25 px-3 py-2 text-xs text-indigo-200">
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">{activePreset.subtitle} — </span>
                <span className="text-indigo-200/85">
                  {activePreset.expectedTrapNote}
                </span>
              </div>
            </div>
          )}

          {/* Prompt Textarea */}
          <div className="relative">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isRunning) {
                  e.preventDefault();
                  runBenchmarkRace();
                }
              }}
              placeholder="Enter a prompt, drop/paste an image, or record a voice instruction..."
              className="w-full rounded-xl bg-slate-950/95 border border-slate-800 focus:border-indigo-500 focus:outline-none p-3.5 text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed resize-y"
            />
          </div>

          {/* Attached Image / Voice Preview Chips */}
          {(image || audio || recording) && (
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {image && (
                <div className="flex items-center gap-2.5 rounded-xl border border-sky-500/35 bg-sky-950/25 p-2 pr-3">
                  <button
                    type="button"
                    onClick={() => setShowImageLightbox(true)}
                    className="relative group w-12 h-12 rounded-lg overflow-hidden border border-slate-700 shrink-0 cursor-pointer"
                    title="Click to inspect full image"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.previewUrl}
                      alt={image.label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                      <Maximize2 className="w-3.5 h-3.5 text-white" />
                    </span>
                  </button>
                  <div className="text-xs">
                    <div className="font-semibold text-sky-200 truncate max-w-[180px]">
                      {image.label}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowImageLightbox(true)}
                      className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                    >
                      Click to zoom image
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Remove image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {recording && (
                <div className="flex items-center gap-3 rounded-xl border border-rose-500/50 bg-rose-950/30 px-3.5 py-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span className="text-xs font-semibold text-rose-200 font-mono">
                    REC {recordSeconds}s / 15s
                  </span>
                  <div className="flex items-end gap-0.5 h-5">
                    {waveBars.map((h, idx) => (
                      <span
                        key={idx}
                        className="w-1 bg-rose-400 rounded-full transition-all duration-75"
                        style={{ height: `${Math.min(20, Math.max(4, h / 4))}px` }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={stopMicRecording}
                    className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {audio && !recording && (
                <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-purple-500/35 bg-purple-950/25 px-3 py-2">
                  <Volume2 className="w-4 h-4 text-purple-300 shrink-0" />
                  <div className="text-xs mr-1">
                    <div className="font-semibold text-purple-200">
                      {audio.label}
                    </div>
                    <div className="text-[10px] font-mono text-purple-300/80">
                      16kHz Mono PCM WAV · {audio.durationSec}s (Native Gemini Audio)
                    </div>
                  </div>
                  <audio
                    controls
                    src={audio.audioUrl}
                    className="h-8 w-48 max-w-full"
                  />
                  <button
                    type="button"
                    onClick={() => setAudio(null)}
                    className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Remove voice clip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Multimodal Input Controls + Run Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center gap-2">
              {/* Image Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const att = await resizeImageFileToAttachment(file);
                    setImage(att);
                    setActivePreset(null);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-200 transition cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-sky-400" />
                Image Input
              </button>

              {/* Voice Input */}
              <button
                type="button"
                onClick={recording ? stopMicRecording : startMicRecording}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                  recording
                    ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                    : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-200'
                }`}
              >
                <Mic
                  className={`w-4 h-4 ${
                    recording ? 'text-rose-400 animate-pulse' : 'text-purple-400'
                  }`}
                />
                {recording ? 'Stop Mic' : 'Voice Input'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  const sample = await loadSampleVoiceClipAttachment();
                  setAudio(sample);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-400 hover:text-purple-200 transition cursor-pointer"
                title="Attach bundled spoken bug report WAV sample"
              >
                <AudioLines className="w-3.5 h-3.5 text-purple-400" />
                Sample WAV
              </button>

              {/* Output Contract Mode Toggle */}
              <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setParams((p) => ({ ...p, outputContract: 'freeform' }))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    params.outputContract === 'freeform'
                      ? 'bg-slate-800 text-white font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Freeform
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams((p) => ({ ...p, outputContract: 'json_schema' }))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    params.outputContract === 'json_schema'
                      ? 'bg-indigo-500/25 text-indigo-200 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileJson className="w-3.5 h-3.5 text-indigo-400" />
                  Strict JSON
                </button>
              </div>
            </div>

            {/* Primary Run / Stop Action */}
            <div className="flex items-center gap-2.5">
              {personaMode === 'developers' && (
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-indigo-300 bg-indigo-950/40 border border-indigo-500/25 px-2.5 py-1 rounded-lg">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  thinkingLevel={params.thinkingLevel}
                </span>
              )}

              {isRunning ? (
                <button
                  type="button"
                  onClick={stopRace}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm transition shadow-lg shadow-rose-500/25 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop Race
                </button>
              ) : (
                <button
                  type="button"
                  onClick={runBenchmarkRace}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 text-slate-950 font-extrabold text-sm transition shadow-lg shadow-emerald-500/20 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Run 4-Model Arena
                </button>
              )}
            </div>
          </div>
        </section>

        {/* === DEVELOPERS BENCHMARK PARAMETERS DRAWER === */}
        {personaMode === 'developers' && (
          <DeveloperParamsDrawer
            params={params}
            onChangeParams={setParams}
            pricingMap={pricingMap}
            onChangePricing={setPricingMap}
            byokKey={byokKey}
            onChangeByokKey={setByokKey}
          />
        )}

        {/* === 4 ELEMENTAL CARTOON CHARACTER LANES === */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {LANE_ORDER.map((key) => (
            <ModelLaneCard
              key={key}
              config={MODEL_LANES[key]}
              state={lanes[key]}
              personaMode={personaMode}
              outputContract={params.outputContract}
              judgeScore={verdict?.scores?.[key]}
              onToggleUserPick={() =>
                setLanes((prev) => {
                  const cur = prev[key];
                  const has = cur.badges.includes('user_pick');
                  return {
                    ...prev,
                    [key]: {
                      ...cur,
                      badges: has
                        ? cur.badges.filter((b) => b !== 'user_pick')
                        : [...cur.badges, 'user_pick'],
                    },
                  };
                })
              }
            />
          ))}
        </section>

        {/* === ACTIONABLE PARETO VERDICT & MONTHLY COST SIMULATOR === */}
        <VerdictPanel
          personaMode={personaMode}
          lanes={lanes}
          verdict={verdict}
          judging={judging}
          prompt={prompt}
          params={params}
          hasImage={Boolean(image)}
          hasAudio={Boolean(audio)}
        />
      </main>

      {/* Fullscreen Image Lightbox Modal (great for inspecting the receipt in live demos!) */}
      {showImageLightbox && image && (
        <div
          onClick={() => setShowImageLightbox(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full rounded-2xl border border-slate-700 bg-slate-900 p-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-xs text-slate-300">
              <span className="font-mono">{image.label}</span>
              <button
                type="button"
                onClick={() => setShowImageLightbox(false)}
                className="p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.previewUrl}
              alt={image.label}
              className="w-full h-auto max-h-[78vh] object-contain rounded-lg mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
