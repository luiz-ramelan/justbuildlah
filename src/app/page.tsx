'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LANE_ORDER, MODEL_LANES } from '@/config/models';
import { ThemeMode } from '@/types/arena';
import { ElementMascot } from '@/components/ElementMascot';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Flame,
  Gauge,
  Globe,
  HelpCircle,
  Layers,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';

const QUICK_LAUNCH_DEMOS = [
  {
    emoji: '🥐',
    title: 'Artisanal Bakery Website',
    track: 'Builders',
    badge: 'Code + Live UI',
    desc: 'Watch all 4 models write full HTML/CSS/JS AND render live animated bakery pages side-by-side.',
    href: '/arena?mode=builders&preset=bakery-web-ui-builder',
    color: '#FBBC04',
  },
  {
    emoji: '🍳',
    title: 'Fridge Leftovers → Dinner',
    track: 'Builders',
    badge: 'Real Photo',
    desc: 'Drop a real open-fridge photo and remix 15-minute recipe ideas with 1-click vibe pills.',
    href: '/arena?mode=builders&preset=fridge-dinner',
    color: '#34A853',
  },
  {
    emoji: '🎙️',
    title: 'Voice Memo → Hangout Plan',
    track: 'Builders',
    badge: 'Native Audio',
    desc: 'Speak into your mic or load a voice note—Gemini listens natively without a separate STT layer.',
    href: '/arena?mode=builders&preset=weekend-voice',
    color: '#4285F4',
  },
  {
    emoji: '🧠',
    title: 'Cloud Run SLA Trap',
    track: 'Developers',
    badge: 'Deep Reasoning',
    desc: 'Tests cold-start p99 latency math (8.3s > 8.0s SLA) with thinkingLevel, JSON schema & SLA guardrails.',
    href: '/arena?mode=developers&preset=cloud-run-sla',
    color: '#EA4335',
  },
];

export default function HomePage() {
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [pokeMap, setPokeMap] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('gemini-arena-theme') as ThemeMode | null;
      if (saved === 'dark' || saved === 'light') {
        setThemeMode(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      localStorage.setItem('gemini-arena-theme', themeMode);
    } catch {
      // ignore
    }
  }, [themeMode]);

  return (
    <div
      data-persona="builders"
      data-theme={themeMode}
      className="arena-shell min-h-screen"
    >
      {/* === TOP NAVIGATION === */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--border)] backdrop-blur-xl"
        style={{ backgroundColor: 'var(--bg-nav)' }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 arena-btn-radius flex items-center justify-center shadow-sm"
              style={{
                background:
                  'linear-gradient(135deg, #4285F4 0%, #34A853 35%, #FBBC04 70%, #EA4335 100%)',
              }}
            >
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--fg)]">
                  Gemini Arena
                </span>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] border border-[var(--border)]">
                  Buildathon Submission
                </span>
              </div>
              <p className="text-[11px] text-[var(--fg-muted)] hidden sm:block">
                Built with Gemini 4 &amp; Google Cloud Run
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'))
              }
              aria-label="Toggle Light or Dark theme"
              className="inline-flex items-center gap-1.5 px-3 py-2 arena-well hover:bg-[var(--surface-3)] text-xs font-semibold text-[var(--fg)] transition cursor-pointer min-h-[38px]"
            >
              {themeMode === 'light' ? (
                <>
                  <Moon className="w-4 h-4 text-[#4285F4]" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-[#FBBC04]" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <Link
              href="/arena"
              className="inline-flex items-center gap-1.5 px-4 py-2 arena-btn-radius bg-[var(--brand)] text-[var(--brand-fg)] font-extrabold text-xs sm:text-sm hover:opacity-95 transition shadow-sm min-h-[38px]"
            >
              Launch Live Arena
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
        {/* === HERO SECTION: PROBLEM STATEMENT & SOLUTION === */}
        <section className="text-center space-y-6 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--fg-secondary)] shadow-sm">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#4285F4]" />
              <span className="w-2 h-2 rounded-full bg-[#34A853]" />
              <span className="w-2 h-2 rounded-full bg-[#FBBC04]" />
              <span className="w-2 h-2 rounded-full bg-[#EA4335]" />
            </span>
            <span>Stop Guessing Which Gemini Model to Use</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--fg)] leading-[1.12]">
            Benchmark Tables Are Confusing.
            <br />
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #4285F4, #34A853, #F29900, #EA4335)',
              }}
            >
              Race All 4 Models on Your Real Task.
            </span>
          </h1>

          <p className="text-sm sm:text-lg text-[var(--fg-secondary)] leading-relaxed max-w-3xl mx-auto">
            Most everyday users and builders don&apos;t understand abstract LLM benchmark
            charts—scores like MMLU or GPQA don&apos;t tell you whether{' '}
            <strong className="text-[var(--fg)]">Flash, Hydrogen, Neon, or Carbon</strong>{' '}
            is right for <em>your</em> photo, voice note, or website idea.{' '}
            <strong className="text-[var(--fg)]">Gemini Arena</strong> turns model selection
            into a live, interactive race showing real outputs, live rendered UIs, speed,
            token usage, and cost side-by-side—so anyone can pick the right model with confidence.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/arena?mode=builders"
              className="inline-flex items-center gap-2 px-6 py-3.5 arena-btn-radius bg-[#34A853] hover:opacity-95 text-white font-extrabold text-sm shadow-lg transition"
            >
              <Users className="w-4 h-4" />
              Try Builders Mode (Everyday Tasks)
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/arena?mode=developers"
              className="inline-flex items-center gap-2 px-6 py-3.5 arena-btn-radius bg-[#4285F4] hover:opacity-95 text-white font-extrabold text-sm shadow-lg transition"
            >
              <Code2 className="w-4 h-4" />
              Try Developers Mode (Deep Evals)
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* === PROBLEM VS SOLUTION EXPLAINER CARDS === */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="arena-card p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#EA4335]">
              <HelpCircle className="w-4 h-4" />
              The Real-World Problem
            </div>
            <h2 className="text-xl font-extrabold text-[var(--fg)]">
              Why general users struggle to pick the right AI model
            </h2>
            <ul className="space-y-2.5 text-sm text-[var(--fg-secondary)]">
              <li className="flex items-start gap-2">
                <span className="text-[#EA4335] font-bold">•</span>
                <span>
                  <strong className="text-[var(--fg)]">Opaque leaderboards:</strong> Academic
                  percentages don&apos;t show how models behave on real fridge photos, spoken
                  voice notes, or landing pages.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#EA4335] font-bold">•</span>
                <span>
                  <strong className="text-[var(--fg)]">Hidden speed &amp; cost tradeoffs:</strong>{' '}
                  People either default to the slowest, priciest flagship model or pick a tiny
                  model that silently misses key details.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#EA4335] font-bold">•</span>
                <span>
                  <strong className="text-[var(--fg)]">Two different audiences:</strong>{' '}
                  Non-technical builders want intuitive answers; developers need exact tokens,
                  thinking levels, JSON validation, and SDK code.
                </span>
              </li>
            </ul>
          </div>

          <div className="arena-card p-6 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#34A853]">
              <CheckCircle2 className="w-4 h-4" />
              How Gemini Arena Solves It
            </div>
            <h2 className="text-xl font-extrabold text-[var(--fg)]">
              Visual, multimodal, side-by-side model right-sizing
            </h2>
            <ul className="space-y-2.5 text-sm text-[var(--fg-secondary)]">
              <li className="flex items-start gap-2">
                <span className="text-[#34A853] font-bold">✓</span>
                <span>
                  <strong className="text-[var(--fg)]">Test YOUR exact input:</strong> Combine
                  text, images, and native 16kHz microphone audio—all 4 models stream live in
                  parallel.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#34A853] font-bold">✓</span>
                <span>
                  <strong className="text-[var(--fg)]">See Code + Rendered UI live:</strong>{' '}
                  For web UI prompts, inspect the generated HTML AND interact with the live
                  rendered page inside every card or fullscreen.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#34A853] font-bold">✓</span>
                <span>
                  <strong className="text-[var(--fg)]">Instant Best-Value Verdict:</strong>{' '}
                  A structured Gemini Judge scores quality against speed &amp; monthly cost
                  and exports ready-to-ship <code className="text-[var(--fg)]">@google/genai</code> code.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* === MEET THE 4 MODELS (INTERACTIVE MASCOT SHOWCASE) === */}
        <section className="space-y-4">
          <div className="text-center space-y-1">
            <h2 className="text-2xl font-extrabold text-[var(--fg)]">
              Meet the 4 Contenders in Google Gemini Colors
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
              Tap any character to say hi—each mascot reflects its real-time thinking, streaming, and pass/fail state in the Arena.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LANE_ORDER.map((k) => {
              const cfg = MODEL_LANES[k];
              return (
                <div
                  key={k}
                  className="arena-card arena-card-hover overflow-hidden flex flex-col items-center text-center p-5 pt-0 space-y-2.5"
                >
                  <div
                    className="h-2 w-[calc(100%+2.5rem)] -mx-5 mb-2"
                    style={{
                      background: `linear-gradient(90deg, ${cfg.accentHex}, ${cfg.secondaryHex})`,
                    }}
                  />
                  <ElementMascot
                    laneKey={k}
                    status="idle"
                    accentHex={cfg.accentHex}
                    badges={[]}
                    pokeCount={pokeMap[k] || 0}
                    onPoke={() =>
                      setPokeMap((prev) => ({ ...prev, [k]: (prev[k] || 0) + 1 }))
                    }
                  />
                  <div>
                    <h3 className="text-base font-extrabold text-[var(--fg)]">
                      {cfg.name}
                    </h3>
                    <p
                      className="text-[11px] font-mono font-bold"
                      style={{ color: cfg.secondaryHex }}
                    >
                      {cfg.defaultModelId} · Gemini {cfg.colorName}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg-secondary)]">
                    {cfg.roleLabel}
                  </span>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {cfg.tagline}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* === ONE-CLICK LIVE DEMO LAUNCHPAD === */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-extrabold text-[var(--fg)]">
                Jump Straight Into a Live Benchmark
              </h2>
              <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
                Each demo pre-loads its prompt, sample photo/audio, and output renderer on the live Cloud Run backend.
              </p>
            </div>
            <Link
              href="/arena"
              className="text-xs font-bold text-[var(--brand)] hover:underline inline-flex items-center gap-1"
            >
              Open blank Arena <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_LAUNCH_DEMOS.map((demo) => (
              <Link
                key={demo.title}
                href={demo.href}
                className="arena-card arena-card-hover p-4 flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-2xl">{demo.emoji}</span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                      style={{
                        borderColor: `${demo.color}66`,
                        backgroundColor: `${demo.color}1a`,
                        color: demo.color === '#FBBC04' ? '#B06000' : demo.color,
                      }}
                    >
                      {demo.track} · {demo.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)] group-hover:text-[var(--brand)] transition">
                    {demo.title}
                  </h3>
                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                    {demo.desc}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] pt-1">
                  Run this preset
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* === TECHNICAL MERIT & GOOGLE SERVICES ARCHITECTURE === */}
        <section className="arena-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--fg)]">
                Under the Hood — Built for Gemini 4 &amp; Google Cloud Run
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Designed from scratch for the buildathon: zero key leaks, verified streaming telemetry, and safe live UI sandboxing.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg-secondary)]">
              <Cloud className="w-3.5 h-3.5 text-[#4285F4]" />
              Next.js Standalone · Cloud Run
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="arena-well p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <Gauge className="w-4 h-4 text-[#4285F4]" />
                Unbuffered Parallel SSE
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                4 concurrent <code className="text-[var(--fg)]">@google/genai</code> streams with{' '}
                <code className="text-[var(--fg)]">X-Accel-Buffering: no</code>, isolating true Think Time vs. Answer Stream Time.
              </p>
            </div>

            <div className="arena-well p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <Mic className="w-4 h-4 text-[#34A853]" />
                True Native Multimodal
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                Client-side 16kHz mono PCM WAV encoding + image resizing sent via{' '}
                <code className="text-[var(--fg)]">inlineData</code>, surfacing real{' '}
                <code className="text-[var(--fg)]">promptTokensDetails</code> (TXT/IMG/AUD/THK/OUT).
              </p>
            </div>

            <div className="arena-well p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <Globe className="w-4 h-4 text-[#F29900]" />
                Safe Live Web UI Sandbox
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                Auto-enforces ≥24K output tokens, scales a 1200px virtual desktop viewport inside{' '}
                <code className="text-[var(--fg)]">sandbox=&quot;allow-scripts&quot;</code> with an in-memory{' '}
                <code className="text-[var(--fg)]">localStorage</code> shim + fullscreen modal.
              </p>
            </div>

            <div className="arena-well p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 font-bold text-[var(--fg)]">
                <Cpu className="w-4 h-4 text-[#EA4335]" />
                Dual Eval + SDK Export
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                Deterministic JSON Schema / HTML completeness validation paired with a structured{' '}
                <code className="text-[var(--fg)]">gemini-4-hydrogen</code> Judge and 1-click production code export.
              </p>
            </div>
          </div>
        </section>

        {/* === FOOTER CTA === */}
        <footer className="text-center pb-6 pt-2 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs text-[var(--fg-muted)]">
            <Layers className="w-3.5 h-3.5" />
            <span>Open-Source MIT · Dual Builders &amp; Developers Modes · Light &amp; Dark UI</span>
          </div>
          <div>
            <Link
              href="/arena"
              className="inline-flex items-center gap-2 px-7 py-3 arena-btn-radius bg-[var(--brand)] text-[var(--brand-fg)] font-extrabold text-sm shadow-md hover:opacity-95 transition"
            >
              <Sparkles className="w-4 h-4" />
              Enter Gemini Arena Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
