import React, { useEffect, useState } from 'react';
import { CircuitHandshakeEmblem } from './CircuitHandshakeEmblem';

interface AnimatedSplashOverlayProps {
  visible: boolean;
  onFinish: () => void;
}

export const AnimatedSplashOverlay: React.FC<AnimatedSplashOverlayProps> = ({
  visible,
  onFinish,
}) => {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setProgress(0);
    setFading(false);

    const start = Date.now();
    const totalDuration = 3200;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / totalDuration) * 100));
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(interval);
        setFading(true);
        setTimeout(() => onFinish(), 380);
      }
    }, 40);

    return () => clearInterval(interval);
  }, [visible, onFinish]);

  if (!visible) return null;

  let statusStage = 'DEY SYNC WAT TIME...';
  if (progress >= 28 && progress < 60) statusStage = 'DEY LOAD 6:00 AM – 10:00 PM RUNZ...';
  else if (progress >= 60 && progress < 90) statusStage = 'DEY SET PHONE ALARM & AI PADDY...';
  else if (progress >= 90) statusStage = 'BODY DON SET // ENTER COMMAND ROOM';

  return (
    <div
      className={`fixed inset-0 z-50 bg-obsidian flex flex-col items-center justify-center p-6 transition-opacity duration-500 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient Gold & Crimson Radial Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[220px] h-[220px] rounded-full bg-crimson/15 blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center max-w-md w-full text-center">
        <CircuitHandshakeEmblem size={156} animated={true} />

        <div className="mt-6 space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-charcoal border border-gold/40 font-mono text-[10px] tracking-widest text-gold-light uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-crimson live-crimson-beacon" />
            ORIENTAL // EXECUTIVE COMMAND ROUTER
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-white uppercase">
            PRECISION DAILY <span className="text-gold">ROUTING</span>
          </h1>
          <p className="font-mono text-xs text-zinc-400">
            Visual Music Artist • Graphic Designer • Content Creator • Researcher
          </p>
        </div>

        {/* Live Telemetry Progress Bar */}
        <div className="w-full mt-7 space-y-2">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-gold-light font-semibold">{statusStage}</span>
            <span className="text-white font-bold tabular-nums">{progress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-charcoal border border-zinc-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-crimson via-gold to-gold-light transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="mt-6 px-3.5 py-1.5 rounded-full bg-charcoal/80 hover:bg-zinc-800 border border-zinc-800 font-mono text-[11px] text-zinc-400 hover:text-white transition"
        >
          Skip Intro →
        </button>
      </div>
    </div>
  );
};
