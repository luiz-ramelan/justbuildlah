'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { LaneBadge, LaneKey, LaneStatus } from '@/types/arena';

interface ElementMascotProps {
  laneKey: LaneKey;
  status: LaneStatus;
  accentHex: string;
  badges: LaneBadge[];
  slaBreached?: boolean;
  onPoke?: () => void;
  pokeCount?: number;
}

/**
 * 4 Cartoon Mascots in Official Google Gemini Brand Colors:
 * - Flash    → Gemini Blue   (#4285F4)
 * - Hydrogen → Gemini Green  (#34A853)
 * - Neon     → Gemini Yellow (#FBBC04)
 * - Carbon   → Gemini Red    (#EA4335)
 */
export function ElementMascot({
  laneKey,
  status,
  accentHex,
  badges,
  slaBreached,
  onPoke,
  pokeCount = 0,
}: ElementMascotProps) {
  const isWinner =
    badges.includes('best_value') || badges.includes('highest_quality');
  const isFailed = status === 'schema_fail' || status === 'error';
  const isThinking = status === 'thinking';
  const isStreaming = status === 'streaming';
  const isActive = isThinking || isStreaming;

  const floatAnim = isFailed
    ? { x: [-3, 3, -3, 2, 0], rotate: [-4, 4, -3, 0] }
    : isStreaming
    ? { y: [0, -6, 0], scale: [1, 1.04, 1] }
    : isThinking
    ? { y: [0, -4, 0], rotate: [-1.5, 1.5, -1.5] }
    : { y: [0, -3, 0] };

  const floatTransition = isFailed
    ? { duration: 0.6, repeat: Infinity, repeatDelay: 1.2 }
    : isStreaming
    ? { duration: 0.42, repeat: Infinity, ease: 'easeInOut' as const }
    : isThinking
    ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' as const }
    : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <button
      type="button"
      onClick={onPoke}
      title="Tap character!"
      className="relative flex items-center justify-center w-24 h-24 shrink-0 select-none cursor-pointer group focus:outline-none"
    >
      {/* Gemini brand color aura */}
      <div
        className="absolute inset-1 rounded-full blur-xl transition-opacity duration-500 group-hover:opacity-50"
        style={{
          background: slaBreached
            ? 'rgba(245, 158, 11, 0.35)'
            : isFailed
            ? 'rgba(234, 67, 53, 0.4)'
            : accentHex,
          opacity: isActive ? 0.42 : status === 'done' ? 0.26 : 0.16,
        }}
      />

      {/* Thinking orbital ring */}
      {isThinking && (
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-dashed pointer-events-none"
          style={{ borderColor: accentHex }}
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
      )}

      {/* SLA Breach warning ring */}
      {slaBreached && !isFailed && (
        <div
          className="absolute inset-0 rounded-full border-2 border-amber-400/80 animate-pulse pointer-events-none"
          title="SLA Threshold Breached"
        />
      )}

      <motion.div
        key={pokeCount}
        initial={pokeCount > 0 ? { scale: 1.22, rotate: -8 } : false}
        animate={floatAnim}
        whileTap={{ scale: 0.9 }}
        transition={floatTransition}
        className="relative z-10 w-20 h-20"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          {/* Winner Crown */}
          {isWinner && !isFailed && (
            <g transform="translate(30, -10)">
              <polygon
                points="2,18 8,4 20,13 32,4 38,18"
                fill="#FBBC04"
                stroke="#B06000"
                strokeWidth="2"
              />
              <circle cx="8" cy="4" r="2.3" fill="#FEF7E0" />
              <circle cx="20" cy="11" r="2.3" fill="#4285F4" />
              <circle cx="32" cy="4" r="2.3" fill="#FEF7E0" />
            </g>
          )}

          {/* === FLASH — Gemini Blue (#4285F4) Speedster === */}
          {laneKey === 'flash' && (
            <g>
              {/* Aerodynamic side wings */}
              <path
                d="M18 52 Q4 40 12 32 Q22 36 24 48 Z"
                fill="#D2E3FC"
                stroke="#1967D2"
                strokeWidth="2"
              />
              <path
                d="M82 52 Q96 40 88 32 Q78 36 76 48 Z"
                fill="#D2E3FC"
                stroke="#1967D2"
                strokeWidth="2"
              />
              {/* Top lightning bolt antenna */}
              <polyline
                points="50,18 45,8 55,8 49,0"
                fill="none"
                stroke="#4285F4"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Google Blue #4285F4 round body */}
              <circle
                cx="50"
                cy="52"
                r="28"
                fill="#4285F4"
                stroke="#D2E3FC"
                strokeWidth="2.5"
              />
              <ellipse cx="42" cy="36" rx="9" ry="5" fill="#8AB4F8" opacity="0.65" />
              {/* Visor */}
              <rect
                x="27"
                y="40"
                width="46"
                height="18"
                rx="9"
                fill="#0D2149"
                stroke="#D2E3FC"
                strokeWidth="2"
              />
              <MascotEyes status={status} eyeColor="#8AB4F8" y={49} />
              <MascotMouth status={status} y={66} stroke="#E8F0FE" />
            </g>
          )}

          {/* === HYDROGEN — Gemini Green (#34A853) 1-Proton Atom === */}
          {laneKey === 'hydrogen' && (
            <g>
              {/* Twin boosters */}
              <rect x="22" y="54" width="8" height="18" rx="3" fill="#137333" />
              <rect x="70" y="54" width="8" height="18" rx="3" fill="#137333" />
              {isActive && (
                <>
                  <polygon points="23,72 29,72 26,84" fill="#FBBC04" />
                  <polygon points="71,72 77,72 74,84" fill="#FBBC04" />
                </>
              )}
              {/* Electron orbit */}
              <ellipse
                cx="50"
                cy="52"
                rx="38"
                ry="14"
                transform="rotate(-24 50 52)"
                fill="none"
                stroke="#81C995"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
              <circle cx="83" cy="37" r="4.5" fill="#CEEAD6" stroke="#188038" strokeWidth="1.5" />
              {/* Google Green #34A853 core */}
              <circle
                cx="50"
                cy="52"
                r="26"
                fill="#34A853"
                stroke="#CEEAD6"
                strokeWidth="2.5"
              />
              <ellipse cx="42" cy="37" rx="8" ry="4.5" fill="#81C995" opacity="0.55" />
              {/* Visor */}
              <rect
                x="30"
                y="41"
                width="40"
                height="17"
                rx="7"
                fill="#0D3B1E"
                stroke="#81C995"
                strokeWidth="1.8"
              />
              <MascotEyes status={status} eyeColor="#81C995" y={49.5} />
              <MascotMouth status={status} y={65} stroke="#E6F4EA" />
            </g>
          )}

          {/* === NEON — Gemini Yellow (#FBBC04) Glowing Synth-Bot === */}
          {laneKey === 'neon' && (
            <g>
              {/* Side glow coils */}
              <rect x="15" y="42" width="7" height="20" rx="3.5" fill="#F29900" />
              <rect x="78" y="42" width="7" height="20" rx="3.5" fill="#F29900" />
              {/* Twin glowing antennas */}
              <path
                d="M36 24 L32 12"
                stroke="#FBBC04"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M64 24 L68 12"
                stroke="#FBBC04"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Google Yellow #FBBC04 head */}
              <rect
                x="22"
                y="24"
                width="56"
                height="52"
                rx="16"
                fill="#FBBC04"
                stroke="#FEF7E0"
                strokeWidth="2.5"
              />
              {/* Inner dark visor screen for crisp contrast */}
              <rect
                x="28"
                y="32"
                width="44"
                height="34"
                rx="10"
                fill="#2D2100"
                stroke="#FDD663"
                strokeWidth="1.6"
              />
              <MascotEyes status={status} eyeColor="#FDD663" y={45} />
              {isStreaming ? (
                <g fill="#FBBC04">
                  <rect x="38" y="54" width="4" height="7" rx="1" />
                  <rect x="45" y="51" width="4" height="10" rx="1" />
                  <rect x="52" y="53" width="4" height="8" rx="1" />
                  <rect x="59" y="55" width="4" height="6" rx="1" />
                </g>
              ) : (
                <MascotMouth status={status} y={58} stroke="#FEF7E0" />
              )}
            </g>
          )}

          {/* === CARBON — Gemini Red (#EA4335) Crystalline Diamond Core === */}
          {laneKey === 'carbon' && (
            <g>
              {/* Floating top Gemini Red crystal */}
              <polygon
                points="50,5 57,15 50,22 43,15"
                fill="#FAD2CF"
                stroke="#C5221F"
                strokeWidth="1.8"
              />
              {/* Google Red #EA4335 faceted octagonal body */}
              <polygon
                points="34,24 66,24 82,42 82,64 66,80 34,80 18,64 18,42"
                fill="#EA4335"
                stroke="#FAD2CF"
                strokeWidth="2.5"
              />
              {/* Crystalline facet lines */}
              <polyline
                points="18,42 34,46 66,46 82,42"
                fill="none"
                stroke="#F28B82"
                strokeWidth="1.5"
                opacity="0.75"
              />
              {/* Armored visor */}
              <polygon
                points="28,40 72,40 68,57 32,57"
                fill="#3C0D09"
                stroke="#F28B82"
                strokeWidth="1.8"
              />
              <MascotEyes status={status} eyeColor="#F28B82" y={48.5} />
              <MascotMouth status={status} y={67} stroke="#FCE8E6" />
            </g>
          )}
        </svg>
      </motion.div>
    </button>
  );
}

function MascotEyes({
  status,
  eyeColor,
  y,
}: {
  status: LaneStatus;
  eyeColor: string;
  y: number;
}) {
  if (status === 'error' || status === 'schema_fail') {
    return (
      <g stroke="#F28B82" strokeWidth="2.4" strokeLinecap="round">
        <line x1="36" y1={y - 3.5} x2="43" y2={y + 3.5} />
        <line x1="43" y1={y - 3.5} x2="36" y2={y + 3.5} />
        <line x1="57" y1={y - 3.5} x2="64" y2={y + 3.5} />
        <line x1="64" y1={y - 3.5} x2="57" y2={y + 3.5} />
      </g>
    );
  }

  if (status === 'done') {
    return (
      <g fill="none" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M35 ${y + 2} Q39.5 ${y - 4.5} 44 ${y + 2}`} />
        <path d={`M56 ${y + 2} Q60.5 ${y - 4.5} 65 ${y + 2}`} />
      </g>
    );
  }

  if (status === 'thinking') {
    return (
      <g fill={eyeColor}>
        <circle cx="40" cy={y - 1.5} r="3.6" />
        <circle cx="60" cy={y - 1.5} r="3.6" />
        <circle cx="41.2" cy={y - 2.7} r="1.2" fill="#ffffff" />
        <circle cx="61.2" cy={y - 2.7} r="1.2" fill="#ffffff" />
      </g>
    );
  }

  return (
    <g fill={eyeColor}>
      <circle cx="39.5" cy={y} r="3.8" />
      <circle cx="60.5" cy={y} r="3.8" />
      <circle cx="40.8" cy={y - 1.2} r="1.2" fill="#ffffff" />
      <circle cx="61.8" cy={y - 1.2} r="1.2" fill="#ffffff" />
    </g>
  );
}

function MascotMouth({
  status,
  y,
  stroke,
}: {
  status: LaneStatus;
  y: number;
  stroke: string;
}) {
  if (status === 'error' || status === 'schema_fail') {
    return (
      <path
        d={`M43 ${y + 3} Q50 ${y - 3} 57 ${y + 3}`}
        fill="none"
        stroke="#F28B82"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    );
  }
  if (status === 'streaming') {
    return (
      <ellipse
        cx="50"
        cy={y}
        rx="4.8"
        ry="3.4"
        fill="#0f172a"
        stroke={stroke}
        strokeWidth="1.8"
      />
    );
  }
  if (status === 'thinking') {
    return (
      <line
        x1="45"
        y1={y}
        x2="55"
        y2={y}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    );
  }
  return (
    <path
      d={`M43 ${y - 1} Q50 ${y + 4.5} 57 ${y - 1}`}
      fill="none"
      stroke={stroke}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  );
}
