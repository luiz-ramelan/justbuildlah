'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
  ThemeMode,
} from '@/types/arena';
import {
  DEFAULT_DEVELOPER_PARAMS,
  DEFAULT_PRICING_MAP,
  LANE_ORDER,
  MODEL_LANES,
} from '@/config/models';
import { computeEstimatedCostUsd, validateJsonOutput } from '@/lib/pricing';
import {
  encodeMonoWavAttachment,
  generateSampleReceiptAttachment,
  loadSampleFridgeAttachment,
  loadSampleVoiceClipAttachment,
  resizeImageFileToAttachment,
} from '@/lib/media';
import {
  ARENA_PRESETS,
  ArenaPreset,
  BUILDER_PRESETS,
  DEVELOPER_PRESETS,
  RemixChip,
} from '@/lib/presets';
import { buildSafePreviewSrcDoc, extractHtmlDocument } from '@/lib/htmlPreview';
import { ModelLaneCard } from '@/components/ModelLaneCard';
import { DeveloperParamsDrawer } from '@/components/DeveloperParamsDrawer';
import { VerdictPanel } from '@/components/VerdictPanel';
import {
  AudioLines,
  BrainCircuit,
  Code2,
  Eye,
  FileJson,
  FileText,
  Flame,
  Globe,
  Home,
  ImagePlus,
  Info,
  Maximize2,
  Mic,
  Moon,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Users,
  Volume2,
  Wand2,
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
    flash: createInitialLaneState('flash'),
    hydrogen: createInitialLaneState('hydrogen'),
    neon: createInitialLaneState('neon'),
    carbon: createInitialLaneState('carbon'),
  };
}

export function ArenaStudio() {
  const searchParams = useSearchParams();
  const [personaMode, setPersonaMode] = useState<ArenaPersonaMode>('builders');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  const [activePreset, setActivePreset] = useState<ArenaPreset | null>(
    BUILDER_PRESETS[0]
  );
  const [basePrompt, setBasePrompt] = useState<string>(BUILDER_PRESETS[0].prompt);
  const [activeRemixes, setActiveRemixes] = useState<string[]>([]);
  const [prompt, setPrompt] = useState<string>(BUILDER_PRESETS[0].prompt);
  const [userEditedPrompt, setUserEditedPrompt] = useState(false);

  const [params, setParams] = useState<DeveloperParams>({
    ...DEFAULT_DEVELOPER_PARAMS,
    systemInstruction: BUILDER_PRESETS[0].systemInstruction,
    outputContract: BUILDER_PRESETS[0].outputContract,
    jsonSchemaText: JSON.stringify(BUILDER_PRESETS[0].jsonSchema, null, 2),
  });

  const [pricingMap, setPricingMap] = useState<Record<LaneKey, PricingRates>>({
    flash: { ...DEFAULT_PRICING_MAP.flash },
    hydrogen: { ...DEFAULT_PRICING_MAP.hydrogen },
    neon: { ...DEFAULT_PRICING_MAP.neon },
    carbon: { ...DEFAULT_PRICING_MAP.carbon },
  });
  const [byokKey, setByokKey] = useState('');

  const [image, setImage] = useState<AttachedImage | null>(null);
  const [showImageLightbox, setShowImageLightbox] = useState(false);
  const [audio, setAudio] = useState<AttachedAudio | null>(null);

  // Fullscreen Rendered HTML Preview Modal state
  const [fullscreenHtmlLane, setFullscreenHtmlLane] = useState<LaneKey | null>(null);
  const [fullscreenShowCode, setFullscreenShowCode] = useState(false);
  const [fullscreenReplayKey, setFullscreenReplayKey] = useState(0);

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

  const applyPreset = useCallback(async (preset: ArenaPreset) => {
    setActivePreset(preset);
    setBasePrompt(preset.prompt);
    setPrompt(preset.prompt);
    setActiveRemixes([]);
    setUserEditedPrompt(false);
    setParams((prev) => ({
      ...prev,
      systemInstruction: preset.systemInstruction,
      outputContract: preset.outputContract,
      maxOutputTokens:
        preset.recommendedMaxOutputTokens ||
        (preset.outputContract === 'html_preview' ? 24576 : 4096),
      jsonSchemaText: JSON.stringify(preset.jsonSchema || {}, null, 2),
    }));
    setVerdict(null);
    setLanes(createInitialLanesMap());

    if (preset.modalityHint === 'image') {
      setAudio(null);
      if (preset.sampleVariant === 'fridge') {
        try {
          const fridgeAtt = await loadSampleFridgeAttachment();
          setImage(fridgeAtt);
        } catch {
          setImage(null);
        }
      } else {
        setImage(generateSampleReceiptAttachment());
      }
    } else if (preset.modalityHint === 'audio') {
      setImage(null);
      try {
        const sampleVoice = await loadSampleVoiceClipAttachment(
          preset.sampleVariant === 'weekend_voice' ? 'weekend_voice' : 'oncall_voice'
        );
        setAudio(sampleVoice);
      } catch {
        // user can record live voice
      }
    } else {
      setImage(null);
      setAudio(null);
    }
  }, []);

  // Hydrate saved theme + URL query params (?mode=...&preset=...) on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('gemini-arena-theme') as ThemeMode | null;
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setThemeMode(savedTheme);
      }
    } catch {
      // ignore storage errors
    }

    const qMode = searchParams.get('mode');
    const qPreset = searchParams.get('preset');

    const initialMode: ArenaPersonaMode =
      qMode === 'developers' ? 'developers' : 'builders';
    setPersonaMode(initialMode);

    const matchedPreset =
      (qPreset && ARENA_PRESETS.find((p) => p.id === qPreset)) ||
      (initialMode === 'developers' ? DEVELOPER_PRESETS[0] : BUILDER_PRESETS[0]);

    if (matchedPreset.persona !== initialMode) {
      setPersonaMode(matchedPreset.persona);
    }
    applyPreset(matchedPreset);
  }, [applyPreset, searchParams]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      localStorage.setItem('gemini-arena-theme', themeMode);
    } catch {
      // ignore
    }
  }, [themeMode]);

  // Close fullscreen modal on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenHtmlLane(null);
        setShowImageLightbox(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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

  const handleSwitchPersona = (nextMode: ArenaPersonaMode) => {
    if (nextMode === personaMode) return;
    setPersonaMode(nextMode);
    if (!isRunning && !userEditedPrompt) {
      const defaultPreset =
        nextMode === 'builders' ? BUILDER_PRESETS[0] : DEVELOPER_PRESETS[0];
      applyPreset(defaultPreset);
    }
  };

  const toggleRemixChip = (chip: RemixChip) => {
    const exists = activeRemixes.includes(chip.label);
    const nextLabels = exists
      ? activeRemixes.filter((l) => l !== chip.label)
      : [...activeRemixes, chip.label];
    setActiveRemixes(nextLabels);

    const chipsPool = activePreset?.remixChips || [];
    const activeTexts = chipsPool
      .filter((c) => nextLabels.includes(c.label))
      .map((c) => c.appendPrompt);

    if (userEditedPrompt) {
      if (!exists) {
        setPrompt(`${prompt.trim()} ${chip.appendPrompt}`);
      }
    } else {
      setPrompt(
        activeTexts.length > 0
          ? `${basePrompt}\n\n✨ Remix twists: ${activeTexts.join(' ')}`
          : basePrompt
      );
    }
  };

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
      alert(
        'Microphone permission was denied or unavailable. Click "Sample Voice" to test with our bundled voice recording!'
      );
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
        'live-voice-note.wav'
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

    const completedSnapshots: Record<LaneKey, LaneRuntimeState> = {
      flash: { ...freshLanes.flash },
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
                setLanes((prev) => ({
                  ...prev,
                  [laneKey]: { ...prev[laneKey], resolvedModelId: evt.resolvedModelId },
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
                    : params.outputContract === 'html_preview'
                    ? (() => {
                        const info = extractHtmlDocument(accText);
                        return {
                          checked: true,
                          valid: info.hasHtmlStructure && info.isComplete,
                          errors: info.isComplete
                            ? []
                            : ['HTML document truncated before </html>'],
                        };
                      })()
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
        // Non-fatal
      } finally {
        setJudging(false);
      }
    }
  };

  const visiblePresets =
    personaMode === 'builders' ? BUILDER_PRESETS : DEVELOPER_PRESETS;

  const activeFullscreenOutput = fullscreenHtmlLane
    ? lanes[fullscreenHtmlLane].outputText
    : '';
  const activeFullscreenSrcDoc = fullscreenHtmlLane
    ? buildSafePreviewSrcDoc(activeFullscreenOutput)
    : '';

  return (
    <div
      data-persona={personaMode}
      data-theme={themeMode}
      className="arena-shell min-h-screen"
    >
      {/* === STICKY TOP HEADER === */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--border)] backdrop-blur-xl"
        style={{ backgroundColor: 'var(--bg-nav)' }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-10 h-10 arena-btn-radius flex items-center justify-center shadow-sm hover:opacity-90 transition"
              style={{
                background:
                  'linear-gradient(135deg, #4285F4 0%, #34A853 35%, #FBBC04 70%, #EA4335 100%)',
              }}
              title="Back to Gemini Arena Home"
            >
              <Flame className="w-5 h-5 text-white" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--fg)] hover:opacity-85"
                >
                  Gemini Arena
                </Link>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 arena-btn-radius bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--border)]">
                  {personaMode === 'builders'
                    ? 'Everyday Play Studio'
                    : 'Telemetry & Eval HUD'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--fg-muted)] hidden sm:block">
                {personaMode === 'builders'
                  ? 'Try daily tasks with photos, voice & live websites—watch Flash, Hydrogen, Neon & Carbon race!'
                  : 'Benchmark TTFT, modality tokens, live HTML rendering, schema adherence & SLA cost'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 arena-well hover:bg-[var(--surface-3)] text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg)] transition min-h-[38px]"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Overview</span>
            </Link>

            {/* Builders vs Developers Toggle */}
            <div className="flex items-center gap-1 p-1 arena-well">
              <button
                type="button"
                onClick={() => handleSwitchPersona('builders')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 arena-btn-radius text-xs font-bold transition cursor-pointer min-h-[34px] ${
                  personaMode === 'builders'
                    ? 'bg-[var(--brand)] text-[var(--brand-fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Builders
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPersona('developers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 arena-btn-radius text-xs font-bold transition cursor-pointer min-h-[34px] ${
                  personaMode === 'developers'
                    ? 'bg-[var(--brand)] text-[var(--brand-fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Developers
              </button>
            </div>

            {/* Light / Dark UI Toggle */}
            <button
              type="button"
              onClick={() =>
                setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              aria-label={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} theme`}
              className="inline-flex items-center gap-1.5 px-3 py-2 arena-well hover:bg-[var(--surface-3)] text-xs font-semibold text-[var(--fg)] transition cursor-pointer min-h-[38px]"
              title="Toggle Light / Dark UI"
            >
              {themeMode === 'light' ? (
                <>
                  <Moon className="w-4 h-4 text-indigo-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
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
          className="arena-card p-4 sm:p-5 space-y-3.5"
        >
          {/* Persona-Tailored 4-Card Preset Shelf */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              {personaMode === 'builders'
                ? '✨ Pick an Everyday Challenge (1-Click):'
                : '⚡ Engineering Benchmark Suites (1-Click):'}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {visiblePresets.map((preset) => {
                const isSelected = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`text-left p-3 arena-well transition cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? '!border-[var(--brand)] ring-2 ring-[var(--brand-soft)] bg-[var(--surface)]'
                        : 'hover:bg-[var(--surface-3)]'
                    }`}
                  >
                    <span className="text-xl leading-none mt-0.5 select-none">
                      {preset.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-[var(--fg)] truncate">
                          {preset.title}
                        </span>
                      </div>
                      <span className="inline-block mt-0.5 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--brand-soft)] text-[var(--brand)]">
                        {preset.badge}
                      </span>
                      <p className="text-[11px] text-[var(--fg-muted)] line-clamp-1 mt-0.5">
                        {preset.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activePreset && (
            <div className="flex items-start gap-2 arena-well px-3.5 py-2 text-xs">
              <Info className="w-4 h-4 text-[var(--brand)] shrink-0 mt-0.5" />
              <div className="text-[var(--fg-secondary)]">
                <strong className="text-[var(--fg)]">
                  {personaMode === 'builders' ? 'What to look for: ' : 'Benchmark Spec: '}
                </strong>
                {activePreset.expectedTrapNote}
              </div>
            </div>
          )}

          {/* Prompt Textarea */}
          <textarea
            rows={personaMode === 'builders' ? 3 : 4}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              setUserEditedPrompt(true);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isRunning) {
                e.preventDefault();
                runBenchmarkRace();
              }
            }}
            placeholder={
              personaMode === 'builders'
                ? 'Ask anything about your day, snap a photo, record a voice note, or build a live website...'
                : 'Enter benchmark prompt, drop/paste image, or attach 16kHz WAV audio...'
            }
            className={`w-full arena-well p-3.5 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] leading-relaxed resize-y ${
              personaMode === 'developers' ? 'font-mono text-xs' : ''
            }`}
          />

          {/* Interactive Lively Remix Chips (Builders Mode) */}
          {personaMode === 'builders' &&
            activePreset?.remixChips &&
            activePreset.remixChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-chip)]">
                  <Wand2 className="w-3.5 h-3.5" />
                  Remix &amp; Spice It Up:
                </span>
                {activePreset.remixChips.map((chip) => {
                  const active = activeRemixes.includes(chip.label);
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => toggleRemixChip(chip)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-chip)] text-white border-transparent shadow-sm scale-[1.02]'
                          : 'bg-[var(--accent-chip-soft)] text-[var(--accent-chip)] border-transparent hover:opacity-85'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            )}

          {/* Attached Image / Voice Preview Chips */}
          {(image || audio || recording) && (
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {image && (
                <div className="flex items-center gap-2.5 arena-well p-2 pr-3 !border-sky-500/40">
                  <button
                    type="button"
                    onClick={() => setShowImageLightbox(true)}
                    className="relative group w-12 h-12 rounded-lg overflow-hidden border border-[var(--border)] shrink-0 cursor-pointer"
                    title="Click to zoom image"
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
                    <div className="font-bold text-[var(--fg)] truncate max-w-[190px]">
                      {image.label}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowImageLightbox(true)}
                      className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Tap to inspect photo
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-3)] text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                    title="Remove image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {recording && (
                <div className="flex items-center gap-3 arena-well !border-rose-500/60 bg-rose-500/10 px-3.5 py-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span className="text-xs font-bold text-rose-600 dark:text-rose-300 font-mono">
                    REC {recordSeconds}s / 15s
                  </span>
                  <div className="flex items-end gap-0.5 h-5">
                    {waveBars.map((h, idx) => (
                      <span
                        key={idx}
                        className="w-1 bg-rose-500 rounded-full transition-all duration-75"
                        style={{ height: `${Math.min(20, Math.max(4, h / 4))}px` }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={stopMicRecording}
                    className="px-3 py-1 arena-btn-radius bg-rose-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}

              {audio && !recording && (
                <div className="flex flex-wrap items-center gap-2.5 arena-well !border-purple-500/40 px-3 py-2">
                  <Volume2 className="w-4 h-4 text-purple-600 dark:text-purple-300 shrink-0" />
                  <div className="text-xs mr-1">
                    <div className="font-bold text-[var(--fg)]">{audio.label}</div>
                    <div className="text-[10px] font-mono text-[var(--fg-muted)]">
                      {audio.durationSec}s Native Voice Clip
                    </div>
                  </div>
                  <audio controls src={audio.audioUrl} className="h-8 w-48 max-w-full" />
                  <button
                    type="button"
                    onClick={() => setAudio(null)}
                    className="p-1.5 rounded-lg hover:bg-[var(--surface-3)] text-[var(--fg-muted)] hover:text-rose-500 cursor-pointer"
                    title="Remove voice clip"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Bottom Dock Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 arena-well hover:bg-[var(--surface-3)] text-xs font-semibold text-[var(--fg)] transition cursor-pointer min-h-[38px]"
              >
                <ImagePlus className="w-4 h-4 text-[#4285F4]" />
                {personaMode === 'builders' ? 'Add Photo' : 'Image Input'}
              </button>

              <button
                type="button"
                onClick={recording ? stopMicRecording : startMicRecording}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 arena-well text-xs font-semibold transition cursor-pointer min-h-[38px] ${
                  recording
                    ? '!border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : 'hover:bg-[var(--surface-3)] text-[var(--fg)]'
                }`}
              >
                <Mic
                  className={`w-4 h-4 ${
                    recording ? 'text-rose-500 animate-pulse' : 'text-[#EA4335]'
                  }`}
                />
                {recording
                  ? 'Stop Mic'
                  : personaMode === 'builders'
                  ? 'Speak Voice Note'
                  : 'Voice Input'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  const sample = await loadSampleVoiceClipAttachment(
                    personaMode === 'builders' ? 'weekend_voice' : 'oncall_voice'
                  );
                  setAudio(sample);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 arena-well hover:bg-[var(--surface-3)] text-xs font-medium text-[var(--fg-secondary)] transition cursor-pointer min-h-[38px]"
              >
                <AudioLines className="w-3.5 h-3.5 text-[#34A853]" />
                Sample Voice
              </button>

              {/* Output Mode Selector (Freeform / Strict JSON / Live Web UI) */}
              {personaMode === 'developers' && (
                <div className="flex items-center p-0.5 arena-well text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setParams((p) => ({ ...p, outputContract: 'freeform' }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded transition cursor-pointer ${
                      params.outputContract === 'freeform'
                        ? 'bg-[var(--brand)] text-[var(--brand-fg)] font-semibold'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Text
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setParams((p) => ({ ...p, outputContract: 'json_schema' }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded transition cursor-pointer ${
                      params.outputContract === 'json_schema'
                        ? 'bg-[var(--brand)] text-[var(--brand-fg)] font-semibold'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setParams((p) => ({
                        ...p,
                        outputContract: 'html_preview',
                        maxOutputTokens: Math.max(p.maxOutputTokens, 24576),
                      }))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded transition cursor-pointer ${
                      params.outputContract === 'html_preview'
                        ? 'bg-[var(--brand)] text-[var(--brand-fg)] font-semibold'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Web UI
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              {personaMode === 'developers' && (
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-[var(--brand)] bg-[var(--brand-soft)] px-2.5 py-1.5 rounded border border-[var(--border)]">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  thinking={params.thinkingLevel} · maxTok={params.maxOutputTokens}
                </span>
              )}

              {isRunning ? (
                <button
                  type="button"
                  onClick={stopRace}
                  className="inline-flex items-center gap-2 px-5 py-2.5 arena-btn-radius bg-rose-500 hover:bg-rose-600 text-white font-extrabold text-sm transition shadow-md cursor-pointer min-h-[42px]"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={runBenchmarkRace}
                  className="inline-flex items-center gap-2 px-6 py-2.5 arena-btn-radius bg-[var(--brand)] hover:opacity-95 text-[var(--brand-fg)] font-extrabold text-sm transition shadow-md cursor-pointer min-h-[42px]"
                >
                  {personaMode === 'builders' ? (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Race All 4 Models!
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Run 4-Model Benchmark
                    </>
                  )}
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

        {/* === 4 GEMINI MODEL LANES === */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {LANE_ORDER.map((key) => (
            <ModelLaneCard
              key={key}
              config={MODEL_LANES[key]}
              state={lanes[key]}
              personaMode={personaMode}
              outputContract={params.outputContract}
              judgeScore={verdict?.scores?.[key]}
              onOpenHtmlFullscreen={() => {
                setFullscreenHtmlLane(key);
                setFullscreenShowCode(false);
              }}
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

        {/* === ACTIONABLE VERDICT & SCALE CALCULATOR === */}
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

      {/* === FULLSCREEN IMAGE LIGHTBOX MODAL === */}
      {showImageLightbox && image && (
        <div
          onClick={() => setShowImageLightbox(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="arena-card relative max-w-xl w-full p-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border)] text-xs text-[var(--fg)]">
              <span className="font-mono font-semibold">{image.label}</span>
              <button
                type="button"
                onClick={() => setShowImageLightbox(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] cursor-pointer"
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

      {/* === FULLSCREEN INTERACTIVE WEB UI PREVIEW MODAL (100% NATIVE VIEWPORT) === */}
      {fullscreenHtmlLane && (
        <div
          onClick={() => setFullscreenHtmlLane(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-2xl"
          >
            {/* Modal Top Bar with Quick 4-Model Switcher */}
            <div className="px-4 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[var(--fg-muted)] mr-1">
                  Compare Live UI:
                </span>
                {LANE_ORDER.map((k) => {
                  const cfg = MODEL_LANES[k];
                  const hasHtml = Boolean(lanes[k].outputText);
                  const active = fullscreenHtmlLane === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={!hasHtml}
                      onClick={() => setFullscreenHtmlLane(k)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer disabled:opacity-35 ${
                        active
                          ? 'text-white border-transparent shadow-sm'
                          : 'bg-[var(--surface-2)] text-[var(--fg)] border-[var(--border)] hover:bg-[var(--surface-3)]'
                      }`}
                      style={
                        active
                          ? { backgroundColor: cfg.accentHex, color: k === 'neon' ? '#1c1917' : '#ffffff' }
                          : undefined
                      }
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: active
                            ? k === 'neon'
                              ? '#1c1917'
                              : '#ffffff'
                            : cfg.accentHex,
                        }}
                      />
                      {cfg.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFullscreenShowCode((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--fg)] cursor-pointer"
                >
                  {fullscreenShowCode ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-emerald-500" />
                      Show Rendered UI
                    </>
                  ) : (
                    <>
                      <Code2 className="w-3.5 h-3.5 text-[var(--brand)]" />
                      Inspect Source Code
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenReplayKey((k) => k + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--fg)] cursor-pointer"
                  title="Reload iframe to replay entrance animations"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenHtmlLane(null)}
                  className="p-1.5 rounded-lg bg-[var(--surface-2)] hover:bg-rose-500/20 text-[var(--fg)] hover:text-rose-500 cursor-pointer"
                  aria-label="Close fullscreen preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Full Native Viewport Body */}
            <div className="flex-1 bg-white overflow-hidden">
              {fullscreenShowCode ? (
                <pre className="w-full h-full overflow-auto p-5 text-xs font-mono bg-[#0b1020] text-emerald-100 leading-relaxed whitespace-pre-wrap">
                  {extractHtmlDocument(activeFullscreenOutput).html ||
                    activeFullscreenOutput}
                </pre>
              ) : (
                <iframe
                  key={`${fullscreenHtmlLane}-${fullscreenReplayKey}`}
                  title={`Fullscreen Preview — ${MODEL_LANES[fullscreenHtmlLane].name}`}
                  srcDoc={activeFullscreenSrcDoc}
                  sandbox="allow-scripts"
                  className="w-full h-full border-0 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
