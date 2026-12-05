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
}

export function ElementMascot({
  laneKey,
  status,
  accentHex,
  badges,
  slaBreached,
}: ElementMascotProps) {
  const isWinner =
    badges.includes('best_value') || badges.includes('highest_quality');
  const isFailed = status === 'schema_fail' || status === 'error';
  const isThinking = status === 'thinking';
  const isStreaming = status === 'streaming';
  const isActive = isThinking || isStreaming;

  // Motion animation profile driven directly by live telemetry state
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
    <div className="relative flex items-center justify-center w-24 h-24 shrink-0 select-none">
      {/* Ambient elemental aura */}
      <div
        className="absolute inset-1 rounded-full blur-xl transition-opacity duration-500"
        style={{
          background: slaBreached
            ? 'rgba(245, 158, 11, 0.35)'
            : isFailed
            ? 'rgba(239, 68, 68, 0.35)'
            : accentHex,
          opacity: isActive ? 0.42 : status === 'done' ? 0.25 : 0.14,
        }}
      />

      {/* Active thinking orbital ring */}
      {isThinking && (
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-dashed pointer-events-none"
          style={{ borderColor: accentHex }}
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
        />
      )}

      {/* SLA Breach warning ring (Developers mode) */}
      {slaBreached && !isFailed && (
        <div
          className="absolute inset-0 rounded-full border-2 border-amber-400/80 animate-pulse pointer-events-none"
          title="SLA Threshold Breached"
        />
      )}

      <motion.div
        animate={floatAnim}
        transition={floatTransition}
        className="relative z-10 w-20 h-20"
      >
        <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
          {/* Winner Crown */}
          {isWinner && !isFailed && (
            <g transform="translate(30, -10)">
              <polygon
                points="2,18 8,4 20,13 32,4 38,18"
                fill="#facc15"
                stroke="#ca8a04"
                strokeWidth="2"
              />
              <circle cx="8" cy="4" r="2.3" fill="#fef08a" />
              <circle cx="20" cy="11" r="2.3" fill="#38bdf8" />
              <circle cx="32" cy="4" r="2.3" fill="#fef08a" />
            </g>
          )}

          {/* === HELIUM ("ZIP") — Winged Aerodynamic Courier Sprite === */}
          {laneKey === 'helium' && (
            <g>
              {/* Little side wings */}
              <path
                d="M18 52 Q4 40 12 32 Q22 36 24 48 Z"
                fill="#e0f2fe"
                stroke="#0284c7"
                strokeWidth="2"
              />
              <path
                d="M82 52 Q96 40 88 32 Q78 36 76 48 Z"
                fill="#e0f2fe"
                stroke="#0284c7"
                strokeWidth="2"
              />
              {/* Antenna lightning */}
              <polyline
                points="50,18 46,8 54,8 50,0"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Round balloon-bot body */}
              <circle
                cx="50"
                cy="52"
                r="28"
                fill="#0ea5e9"
                stroke="#bae6fd"
                strokeWidth="2.5"
              />
              <ellipse cx="42" cy="36" rx="9" ry="5" fill="#7dd3fc" opacity="0.55" />
              {/* Aviator visor */}
              <rect
                x="27"
                y="40"
                width="46"
                height="18"
                rx="9"
                fill="#0f172a"
                stroke="#e0f2fe"
                strokeWidth="2"
              />
              <MascotEyes status={status} eyeColor="#38bdf8" y={49} />
              <MascotMouth status={status} y={66} stroke="#e0f2fe" />
            </g>
          )}

          {/* === HYDROGEN ("HYDRO") — Jetpack 1-Proton Atom Bot === */}
          {laneKey === 'hydrogen' && (
            <g>
              {/* Jetpack thrusters */}
              <rect x="22" y="54" width="8" height="18" rx="3" fill="#065f46" />
              <rect x="70" y="54" width="8" height="18" rx="3" fill="#065f46" />
              {isActive && (
                <>
                  <polygon points="23,72 29,72 26,84" fill="#fbbf24" />
                  <polygon points="71,72 77,72 74,84" fill="#fbbf24" />
                </>
              )}
              {/* Electron orbital ellipse */}
              <ellipse
                cx="50"
                cy="52"
                rx="38"
                ry="14"
                transform="rotate(-24 50 52)"
                fill="none"
                stroke="#6ee7b7"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />
              <circle cx="83" cy="37" r="4.5" fill="#a7f3d0" stroke="#059669" strokeWidth="1.5" />
              {/* Core sphere */}
              <circle
                cx="50"
                cy="52"
                r="26"
                fill="#10b981"
                stroke="#a7f3d0"
                strokeWidth="2.5"
              />
              {/* Visor screen */}
              <rect
                x="30"
                y="41"
                width="40"
                height="17"
                rx="7"
                fill="#062c22"
                stroke="#6ee7b7"
                strokeWidth="1.8"
              />
              <MascotEyes status={status} eyeColor="#34d399" y={49.5} />
              <MascotMouth status={status} y={65} stroke="#ecfdf5" />
            </g>
          )}

          {/* === NEON ("PULSE") — Electric Plasma Synth-Bot === */}
          {laneKey === 'neon' && (
            <g>
              {/* Side plasma coils */}
              <rect x="15" y="42" width="7" height="20" rx="3.5" fill="#e879f9" />
              <rect x="78" y="42" width="7" height="20" rx="3.5" fill="#e879f9" />
              {/* Twin neon tube horns */}
              <path
                d="M36 26 L32 13"
                stroke="#f0abfc"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M64 26 L68 13"
                stroke="#f0abfc"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Rounded CRT synth head */}
              <rect
                x="22"
                y="24"
                width="56"
                height="52"
                rx="16"
                fill="#7e22ce"
                stroke="#e9d5ff"
                strokeWidth="2.5"
              />
              {/* Inner dark plasma face */}
              <rect
                x="28"
                y="32"
                width="44"
                height="34"
                rx="10"
                fill="#1a082e"
                stroke="#c084fc"
                strokeWidth="1.6"
              />
              <MascotEyes status={status} eyeColor="#e879f9" y={45} />
              {isStreaming ? (
                /* Synth equalizer bars when streaming */
                <g fill="#f0abfc">
                  <rect x="38" y="54" width="4" height="7" rx="1" />
                  <rect x="45" y="51" width="4" height="10" rx="1" />
                  <rect x="52" y="53" width="4" height="8" rx="1" />
                  <rect x="59" y="55" width="4" height="6" rx="1" />
                </g>
              ) : (
                <MascotMouth status={status} y={58} stroke="#f5d0fe" />
              )}
            </g>
          )}

          {/* === CARBON ("TITAN") — Diamond-Core Crystalline Golem === */}
          {laneKey === 'carbon' && (
            <g>
              {/* Floating top crystal shard */}
              <polygon
                points="50,6 57,16 50,22 43,16"
                fill="#fde68a"
                stroke="#d97706"
                strokeWidth="1.8"
              />
              {/* Octagonal diamond body */}
              <polygon
                points="34,24 66,24 82,42 82,64 66,80 34,80 18,64 18,42"
                fill="#d97706"
                stroke="#fef3c7"
                strokeWidth="2.5"
              />
              {/* Inner diamond facet lines */}
              <polyline
                points="18,42 34,46 66,46 82,42"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.4"
                opacity="0.65"
              />
              {/* Armored visor */}
              <polygon
                points="28,40 72,40 68,57 32,57"
                fill="#1c1306"
                stroke="#fcd34d"
                strokeWidth="1.8"
              />
              <MascotEyes status={status} eyeColor="#fbbf24" y={48.5} />
              <MascotMouth status={status} y={67} stroke="#fef3c7" />
            </g>
          )}
        </svg>
      </motion.div>
    </div>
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
    // Comedic X_X / dizzy eyes on schema fail or error
    return (
      <g stroke="#f87171" strokeWidth="2.4" strokeLinecap="round">
        <line x1="36" y1={y - 3.5} x2="43" y2={y + 3.5} />
        <line x1="43" y1={y - 3.5} x2="36" y2={y + 3.5} />
        <line x1="57" y1={y - 3.5} x2="64" y2={y + 3.5} />
        <line x1="64" y1={y - 3.5} x2="57" y2={y + 3.5} />
      </g>
    );
  }

  if (status === 'done') {
    // Happy ^ ^ crescent eyes
    return (
      <g fill="none" stroke={eyeColor} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M35 ${y + 2} Q39.5 ${y - 4.5} 44 ${y + 2}`} />
        <path d={`M56 ${y + 2} Q60.5 ${y - 4.5} 65 ${y + 2}`} />
      </g>
    );
  }

  if (status === 'thinking') {
    // Focused upward-looking eyes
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
        stroke="#fca5a5"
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
