import React from 'react';

interface CircuitHandshakeEmblemProps {
  size?: number;
  animated?: boolean;
}

export const CircuitHandshakeEmblem: React.FC<CircuitHandshakeEmblemProps> = ({
  size = 44,
  animated = false,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none"
      aria-label="Oriental Circuit-Handshake Emblem"
    >
      <defs>
        <linearGradient id="goldOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5D061" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id="scanGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(212,175,55,0)" />
          <stop offset="50%" stopColor="rgba(245,208,97,0.9)" />
          <stop offset="100%" stopColor="rgba(220,38,38,0)" />
        </linearGradient>
      </defs>

      {/* Pitch Black Circular Badge Base */}
      <circle cx="100" cy="100" r="95" fill="#050505" stroke="#27272A" strokeWidth="2" />

      {/* Rotating Gold & Crimson Orbital Rings */}
      <circle
        cx="100"
        cy="100"
        r="89"
        stroke="url(#goldOrbitGrad)"
        strokeWidth="2.5"
        strokeDasharray="44 14 10 14"
        className={animated ? 'orbit-cw' : ''}
      />
      <circle
        cx="100"
        cy="100"
        r="81"
        stroke="#D4AF37"
        strokeOpacity="0.32"
        strokeWidth="1.2"
        strokeDasharray="6 8"
        className={animated ? 'orbit-ccw' : ''}
      />

      {/* Left Wrist Circuit Traces (3 Traces + Circular Nodes) */}
      <path
        d="M58 84 L38 64 L26 64"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.1s' } : undefined}
      />
      <circle
        cx="24"
        cy="64"
        r="4.5"
        fill="#F5D061"
        className={animated ? 'node-pulse-gold' : ''}
        style={animated ? { animationDelay: '0.2s' } : undefined}
      />

      <path
        d="M66 76 L48 52 L48 38"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.25s' } : undefined}
      />
      <circle
        cx="48"
        cy="35"
        r="4.5"
        fill="#FFFFFF"
        className={animated ? 'node-pulse-crimson' : ''}
        style={animated ? { animationDelay: '0.45s' } : undefined}
      />

      <path
        d="M75 70 L66 53"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.4s' } : undefined}
      />
      <circle
        cx="65"
        cy="49"
        r="4"
        fill="#D4AF37"
        className={animated ? 'node-pulse-gold' : ''}
        style={animated ? { animationDelay: '0.6s' } : undefined}
      />

      {/* Right Wrist Circuit Traces (3 Traces + Circular Nodes) */}
      <path
        d="M142 84 L162 64 L174 64"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.15s' } : undefined}
      />
      <circle
        cx="176"
        cy="64"
        r="4.5"
        fill="#EF4444"
        className={animated ? 'node-pulse-crimson' : ''}
        style={animated ? { animationDelay: '0.3s' } : undefined}
      />

      <path
        d="M134 76 L152 52 L152 38"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.3s' } : undefined}
      />
      <circle
        cx="152"
        cy="35"
        r="4.5"
        fill="#FFFFFF"
        className={animated ? 'node-pulse-gold' : ''}
        style={animated ? { animationDelay: '0.5s' } : undefined}
      />

      <path
        d="M125 70 L134 53"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        className={animated ? 'circuit-trace-anim' : ''}
        style={animated ? { animationDelay: '0.45s' } : undefined}
      />
      <circle
        cx="135"
        cy="49"
        r="4"
        fill="#D4AF37"
        className={animated ? 'node-pulse-crimson' : ''}
        style={animated ? { animationDelay: '0.7s' } : undefined}
      />

      {/* Geometric Left & Right Cuffs */}
      <rect
        x="43"
        y="88"
        width="18"
        height="34"
        rx="4"
        transform="rotate(-42 52 105)"
        fill="#FFFFFF"
      />
      <rect
        x="139"
        y="88"
        width="18"
        height="34"
        rx="4"
        transform="rotate(42 148 105)"
        fill="#FFFFFF"
      />

      {/* Stylized Geometric Interlocking Handshake */}
      <path
        d="M64 103 L86 84 C93 78 104 79 111 85 L136 105 L122 121 L106 108 L94 118 C89 122 82 121 78 117 L64 103 Z"
        fill="#FFFFFF"
      />
      <path
        d="M73 122 L92 138 C98 143 107 143 113 137 L129 123"
        stroke="#D4AF37"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Interlocking Clasp Fingers */}
      <line x1="84" y1="127" x2="91" y2="120" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="93" y1="133" x2="100" y2="126" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="103" y1="135" x2="110" y2="128" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />

      {/* Sweeping Gold Scan Beam (Loading Screen Only) */}
      {animated && (
        <rect
          x="28"
          y="98"
          width="144"
          height="3.5"
          rx="2"
          fill="url(#scanGrad)"
          className="scan-beam-anim"
        />
      )}
    </svg>
  );
};
