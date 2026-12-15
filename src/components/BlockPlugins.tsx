import React, { useRef, useState } from 'react';
import { DAILY_ROTATION, RESEARCH_PILLARS } from '../data/schedule';
import { useCountdown } from '../hooks/useCountdown';
import type { AppState } from '../types/router';
import {
  computeContrastRatio,
  copyTextSafe,
  formatMMSS,
  playStudioChime,
} from '../utils/routerHelpers';

interface BasePluginProps {
  state: AppState;
  updateState: (patch: Partial<AppState>) => void;
  soundEnabled?: boolean;
  showToast?: (msg: string) => void;
}

interface PrayerPluginProps extends BasePluginProps {
  selectedDay: string;
}

export const PrayerPlugin: React.FC<PrayerPluginProps> = ({
  state,
  updateState,
  soundEnabled,
  selectedDay,
}) => {
  const timer = useCountdown(10 * 60, () => {
    if (soundEnabled) playStudioChime('gold');
  });

  const dailyPrayer = (DAILY_ROTATION[selectedDay] || DAILY_ROTATION.Tuesday).dailyPrayer;
  const doneMap = state.prayerPointsDone || {};

  const togglePoint = (idx: number) => {
    const key = `${selectedDay}-${idx}`;
    const nextMap = { ...doneMap, [key]: !doneMap[key] };
    updateState({ prayerPointsDone: nextMap });
    if (nextMap[key] && soundEnabled) playStudioChime('gold');
  };

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-gold/40 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          10-MIN BABA GOD DEVOTION &amp; DAILY SCRIPTURE
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
          >
            {timer.running ? 'Pause' : 'Start 10m'}
          </button>
          <button
            type="button"
            onClick={() => timer.reset(10 * 60)}
            className="px-2 py-1 rounded-md bg-charcoal hover:bg-zinc-800 text-zinc-400 font-mono text-[11px] transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Daily Bible Verse Card */}
      <div className="p-3 rounded-xl bg-carbon border border-gold/30 space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widest text-gold-light font-bold">
            📖 WORD FOR TODAY • {dailyPrayer.reference}
          </span>
          <span className="font-mono text-[10px] text-zinc-400">{selectedDay}</span>
        </div>
        <p className="text-xs sm:text-sm text-white italic leading-relaxed">
          “{dailyPrayer.verse}”
        </p>
      </div>

      {/* Guided Prayer Points */}
      <div className="space-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 font-bold block">
          TODAY PRAYER POINTS (TAP AS YOU PRAY AM)
        </span>
        <div className="space-y-1.5">
          {dailyPrayer.prayerPoints.map((point, idx) => {
            const checked = !!doneMap[`${selectedDay}-${idx}`];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => togglePoint(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-start gap-2 transition ${
                  checked
                    ? 'bg-gold/15 border-gold text-gold-light'
                    : 'bg-carbon border-zinc-800 text-zinc-200 hover:border-gold/40'
                }`}
              >
                <span className="font-mono font-bold shrink-0">
                  {checked ? '✓' : `${idx + 1}.`}
                </span>
                <span className={checked ? 'line-through opacity-80' : ''}>{point}</span>
              </button>
            );
          })}
        </div>
      </div>

      <textarea
        rows={2}
        value={state.prayerNote}
        onChange={(e) => updateState({ prayerNote: e.target.value })}
        placeholder="Write your personal thanksgiving, prophecy or prayer intention for today..."
        className="w-full bg-carbon border border-zinc-800 focus:border-gold rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none"
      />
    </div>
  );
};

export const MollyPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
}) => {
  const timer = useCountdown(15 * 60, () => {
    if (soundEnabled) playStudioChime('gold');
  });
  const elapsedSec = 15 * 60 - timer.secondsLeft;
  const estSteps = Math.round((elapsedSec / 60) * 112);

  const toggles: Array<{ key: keyof AppState; label: string }> = [
    { key: 'mollyLeash', label: 'Leash & Bags Ready' },
    { key: 'mollyWater', label: 'Fresh Water Refilled' },
    { key: 'mollyFed', label: 'Morning Meal Served' },
    { key: 'mollyPaws', label: 'Paw Wipe Complete' },
  ];

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold block">
            MOLLY 15-MIN WAKA &amp; CARE TELEMETRY
          </span>
          <span className="font-mono text-[11px] text-zinc-400">
            Est. Brisk Pace: ~{estSteps.toLocaleString()} steps • ~{(estSteps * 0.00075).toFixed(2)} km
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
          >
            {timer.running ? 'Pause' : 'Walk Timer'}
          </button>
          <button
            type="button"
            onClick={() => timer.reset(15 * 60)}
            className="px-2 py-1 rounded-md bg-charcoal hover:bg-zinc-800 text-zinc-400 font-mono text-[11px] transition"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {toggles.map((item) => {
          const active = !!state[item.key];
          return (
            <button
              key={String(item.key)}
              type="button"
              onClick={() => updateState({ [item.key]: !active })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              {active ? `✓ ${item.label}` : `+ ${item.label}`}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ChoresPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
}) => {
  const timer = useCountdown(50 * 60, () => {
    if (soundEnabled) playStudioChime('gold');
  });

  const items: Array<{ key: keyof AppState; label: string }> = [
    { key: 'choreBed', label: 'Bed & Living Zone' },
    { key: 'choreDesk', label: 'Desk & Cable Wipe' },
    { key: 'choreKitchen', label: 'Kitchen Sink Clear' },
    { key: 'choreTrash', label: 'Trash & Laundry Check' },
  ];

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          50-MIN YARD CLEANUP TRACKER
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
          >
            {timer.running ? 'Pause' : 'Start 50m'}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => {
          const active = !!state[it.key];
          return (
            <button
              key={String(it.key)}
              type="button"
              onClick={() => updateState({ [it.key]: !active })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              {active ? `✓ ${it.label}` : `+ ${it.label}`}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const WorkoutPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
  showToast,
}) => {
  const w = state.workout;
  const workoutTimer = useCountdown(45 * 60, () => {
    if (soundEnabled) playStudioChime('crimson');
  });
  const restTimer = useCountdown(60, () => {
    if (soundEnabled) playStudioChime('gold');
    showToast?.('Rest interval complete — next set!');
  });

  const completedSets = w.sets.filter(Boolean).length;
  const totalLifts = completedSets * 50;

  const toggleSet = (idx: number) => {
    const nextSets = [...w.sets];
    nextSets[idx] = !nextSets[idx];
    updateState({ workout: { ...w, sets: nextSets } });
    if (nextSets[idx] && soundEnabled) playStudioChime('gold');
  };

  const rollRandomTarget = (field: 'pushupTarget' | 'pullupTarget') => {
    const rand = Math.floor(Math.random() * 11) + 10;
    const doneField = field === 'pushupTarget' ? 'pushupsDone' : 'pullupsDone';
    updateState({
      workout: {
        ...w,
        [field]: rand,
        [doneField]: false,
      },
    });
    if (soundEnabled) playStudioChime('crimson');
    showToast?.(`Rolled ${rand} ${field === 'pushupTarget' ? 'Push-ups' : 'Pull-ups'}!`);
  };

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-crimson/40 space-y-4">
      {/* Header & Timers */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-crimson-glow font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-crimson live-crimson-beacon" />
            IRON GINGER &amp; RANDOM REP ENGINE
          </span>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Form Cue: Blow breath as you lift • Back straight • No dulling!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            45m: {formatMMSS(workoutTimer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={workoutTimer.toggle}
            className="px-2.5 py-1 rounded-md bg-crimson hover:bg-crimson-glow text-white font-mono text-[11px] font-bold transition"
          >
            {workoutTimer.running ? 'Pause' : 'Start'}
          </button>
          <span className="font-mono text-xs font-bold text-gold-light bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            Rest: {formatMMSS(restTimer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={() => {
              restTimer.reset(60);
              restTimer.toggle();
            }}
            className="px-2 py-1 rounded-md bg-gold/20 border border-gold/50 text-gold-light font-mono text-[11px] font-bold"
          >
            60s
          </button>
          <button
            type="button"
            onClick={() => {
              restTimer.reset(90);
              restTimer.toggle();
            }}
            className="px-2 py-1 rounded-md bg-gold/20 border border-gold/50 text-gold-light font-mono text-[11px] font-bold"
          >
            90s
          </button>
        </div>
      </div>

      {/* 200 Dumbbell Weight Lifts (4 x 50) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-white font-bold">IRON DUMBBELL LIFTS (4 × 50)</span>
          <span className="text-gold-light font-bold">{totalLifts} / 200 Lifts</span>
        </div>
        <div className="w-full h-2 rounded-full bg-charcoal overflow-hidden border border-zinc-800">
          <div
            className="h-full bg-gradient-to-r from-crimson via-gold to-gold-light transition-all duration-300"
            style={{ width: `${(totalLifts / 200) * 100}%` }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {w.sets.map((done, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => toggleSet(idx)}
              className={`p-2.5 rounded-xl border font-mono text-xs font-bold transition flex flex-col items-center justify-center gap-0.5 ${
                done
                  ? 'bg-gold text-obsidian border-gold shadow-sm'
                  : 'bg-charcoal border-zinc-800 text-zinc-200 hover:border-gold/60'
              }`}
            >
              <span>SET {idx + 1}</span>
              <span className="text-[11px]">{done ? '✓ 50 DONE' : '50 LIFTS'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Random Push-ups & Pull-ups (10 - 20) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-carbon border border-zinc-800 flex items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] text-zinc-400 block">RANDOM PUSH-UPS (10–20)</span>
            <span className="font-display font-black text-xl text-white">
              {w.pushupTarget} <span className="text-xs font-mono text-gold">REPS</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => rollRandomTarget('pushupTarget')}
              className="px-2.5 py-1.5 rounded-lg bg-crimson hover:bg-crimson-glow text-white font-mono text-[11px] font-bold transition"
            >
              🎲 Roll
            </button>
            <button
              type="button"
              onClick={() =>
                updateState({ workout: { ...w, pushupsDone: !w.pushupsDone } })
              }
              className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-bold border transition ${
                w.pushupsDone
                  ? 'bg-gold text-obsidian border-gold'
                  : 'bg-charcoal text-zinc-300 border-zinc-700'
              }`}
            >
              {w.pushupsDone ? '✓ Done' : 'Mark'}
            </button>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-carbon border border-zinc-800 flex items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] text-zinc-400 block">RANDOM PULL-UPS (10–20)</span>
            <span className="font-display font-black text-xl text-white">
              {w.pullupTarget} <span className="text-xs font-mono text-gold">REPS</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => rollRandomTarget('pullupTarget')}
              className="px-2.5 py-1.5 rounded-lg bg-crimson hover:bg-crimson-glow text-white font-mono text-[11px] font-bold transition"
            >
              🎲 Roll
            </button>
            <button
              type="button"
              onClick={() =>
                updateState({ workout: { ...w, pullupsDone: !w.pullupsDone } })
              }
              className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-bold border transition ${
                w.pullupsDone
                  ? 'bg-gold text-obsidian border-gold'
                  : 'bg-charcoal text-zinc-300 border-zinc-700'
              }`}
            >
              {w.pullupsDone ? '✓ Done' : 'Mark'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BreakfastPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
}) => {
  const timer = useCountdown(45 * 60, () => {
    if (soundEnabled) playStudioChime('gold');
  });
  const glasses = state.hydrationGlasses || 0;

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          SCREEN-FREE CHOW &amp; WATER TRACKER
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
          >
            {timer.running ? 'Pause' : 'Start 45m'}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-zinc-300">
            Hydration: <strong className="text-gold-light">{glasses} / 8</strong> ({glasses * 250}ml)
          </span>
          <button
            type="button"
            onClick={() => updateState({ hydrationGlasses: Math.min(8, glasses + 1) })}
            className="px-2.5 py-1 rounded-lg bg-gold/20 border border-gold/60 text-gold-light font-mono text-xs font-bold hover:bg-gold/30 transition"
          >
            +250ml
          </button>
          {glasses > 0 && (
            <button
              type="button"
              onClick={() => updateState({ hydrationGlasses: 0 })}
              className="px-2 py-1 rounded-lg bg-charcoal text-zinc-400 font-mono text-[11px]"
            >
              Reset
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => updateState({ kitchenClean: !state.kitchenClean })}
          className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition ${
            state.kitchenClean
              ? 'bg-gold/20 border-gold text-gold-light font-semibold'
              : 'bg-charcoal border-zinc-800 text-zinc-400'
          }`}
        >
          {state.kitchenClean ? '✓ Kitchen Zero-Clutter' : '+ Kitchen Zero-Clutter'}
        </button>
      </div>
    </div>
  );
};

export const ResearchPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
}) => {
  const r = state.research;
  const [mode, setMode] = useState<'research' | 'tutorial'>('research');
  const timer = useCountdown(90 * 60, () => {
    if (soundEnabled) playStudioChime('crimson');
  });

  const switchHalf = (nextMode: 'research' | 'tutorial') => {
    setMode(nextMode);
    timer.reset(90 * 60);
  };

  const activePillar = RESEARCH_PILLARS[r.pillar] || RESEARCH_PILLARS.music;

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          90M / 90M GUIDED RESEARCH &amp; TUTORIAL ENGINE
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => switchHalf('research')}
            className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold transition ${
              mode === 'research' ? 'bg-gold text-obsidian' : 'bg-charcoal text-zinc-400'
            }`}
          >
            90m Research
          </button>
          <button
            type="button"
            onClick={() => switchHalf('tutorial')}
            className={`px-2 py-1 rounded-md font-mono text-[11px] font-bold transition ${
              mode === 'tutorial' ? 'bg-crimson text-white' : 'bg-charcoal text-zinc-400'
            }`}
          >
            90m Tutorial
          </button>
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold"
          >
            {timer.running ? 'Pause' : 'Start'}
          </button>
        </div>
      </div>

      {/* 4-Pillar Career Selector */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(RESEARCH_PILLARS).map(([key, info]) => (
          <button
            key={key}
            type="button"
            onClick={() => updateState({ research: { ...r, pillar: key } })}
            className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
              r.pillar === key
                ? 'bg-gold/20 border-gold text-gold-light font-bold'
                : 'bg-carbon border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            {info.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-carbon border border-zinc-800">
          <span className="font-mono text-[10px] text-gold uppercase font-bold block mb-1">
            PHASE 1: DEEP RESEARCH DIRECTIVE
          </span>
          <p className="text-zinc-300 leading-relaxed">{activePillar.researchPrompt}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-carbon border border-zinc-800">
          <span className="font-mono text-[10px] text-crimson-glow uppercase font-bold block mb-1">
            PHASE 2: HANDS-ON TUTORIAL DRILL
          </span>
          <p className="text-zinc-300 leading-relaxed">{activePillar.tutorialDrill}</p>
        </div>
      </div>

      <textarea
        rows={2}
        value={r.notes}
        onChange={(e) => updateState({ research: { ...r, notes: e.target.value } })}
        placeholder="Synthesis & Key Takeaways Scratchpad (capture citations, technique shortcuts & ideas)..."
        className="w-full bg-carbon border border-zinc-800 focus:border-gold rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none"
      />
    </div>
  );
};

export const MusicStudioPlugin: React.FC<BasePluginProps> = ({
  state,
  updateState,
  soundEnabled,
  showToast,
}) => {
  const m = state.music;
  const tapTimesRef = useRef<number[]>([]);

  const handleTapTempo = () => {
    const now = Date.now();
    const taps = tapTimesRef.current.filter((t) => now - t < 2500);
    taps.push(now);
    tapTimesRef.current = taps;
    if (taps.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < taps.length; i++) intervals.push(taps[i] - taps[i - 1]);
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const bpm = Math.min(180, Math.max(60, Math.round(60000 / avgMs)));
      updateState({ music: { ...m, bpm } });
    }
  };

  const generatedPrompt = `${m.genre}, ${m.bpm} BPM, ${m.key}, warm analog sub-bass, crisp percussion, soulful harmonic texture, ${
    m.noSpokenIntro
      ? 'immediate sung vocal entry, zero spoken intro, no talking,'
      : 'expressive vocal phrasing,'
  } studio mastered -14 LUFS`;

  const qcItems: Array<{ key: 'qcLufs' | 'qcVocal' | 'qcMono' | 'qcVisual'; label: string }> = [
    { key: 'qcLufs', label: '-14 LUFS Streaming Target' },
    { key: 'qcVocal', label: 'Vocal Clarity & Warmth' },
    { key: 'qcMono', label: 'Low-End Mono Check' },
    { key: 'qcVisual', label: 'Visual Loop Pairing' },
  ];

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-gold/40 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          GBEDU STUDIO CONSOLE (AI MUSIC)
        </span>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-gold-light bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {m.bpm} BPM
          </span>
          <button
            type="button"
            onClick={handleTapTempo}
            className="px-2.5 py-1 rounded-md bg-crimson hover:bg-crimson-glow text-white font-mono text-[11px] font-bold transition"
          >
            Tap Tempo
          </button>
        </div>
      </div>

      {/* Genre, Key & Vocal Conditioning Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <select
          value={m.genre}
          onChange={(e) => updateState({ music: { ...m, genre: e.target.value } })}
          className="p-2.5 rounded-lg bg-carbon border border-zinc-800 text-white font-semibold outline-none focus:border-gold"
        >
          <option value="Conscious Afrobeat / Slow Afro-Rap">Conscious Afrobeat / Slow Afro-Rap</option>
          <option value="Retro-Soul / Afro-Fusion">Retro-Soul / Afro-Fusion</option>
          <option value="Highlife-Infused Ambient Soul">Highlife-Infused Ambient Soul</option>
          <option value="Cinematic Afro-Minimalist">Cinematic Afro-Minimalist</option>
        </select>

        <select
          value={m.key}
          onChange={(e) => updateState({ music: { ...m, key: e.target.value } })}
          className="p-2.5 rounded-lg bg-carbon border border-zinc-800 text-white font-mono outline-none focus:border-gold"
        >
          {['F Minor', 'C Minor', 'A Minor', 'D Minor', 'G Major', 'Eb Major'].map((k) => (
            <option key={k} value={k}>
              Key: {k}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => updateState({ music: { ...m, noSpokenIntro: !m.noSpokenIntro } })}
          className={`p-2.5 rounded-lg border text-left font-mono text-[11px] transition ${
            m.noSpokenIntro
              ? 'bg-gold/15 border-gold text-gold-light font-bold'
              : 'bg-carbon border-zinc-800 text-zinc-400'
          }`}
        >
          {m.noSpokenIntro ? '✓ Sung Entry (No Spoken Intro)' : '+ Enforce Sung Entry'}
        </button>
      </div>

      {/* AI Prompt Seed Box */}
      <div className="p-2.5 rounded-lg bg-carbon border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <code className="font-mono text-[11px] text-zinc-300 leading-relaxed">{generatedPrompt}</code>
        <button
          type="button"
          onClick={() => {
            copyTextSafe(generatedPrompt);
            if (soundEnabled) playStudioChime('gold');
            showToast?.('AI Music Style Prompt copied!');
          }}
          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
        >
          Copy Prompt
        </button>
      </div>

      {/* Stem & Mastering QC Checklist */}
      <div className="flex flex-wrap gap-1.5">
        {qcItems.map((qc) => {
          const active = !!m[qc.key];
          return (
            <button
              key={qc.key}
              type="button"
              onClick={() => updateState({ music: { ...m, [qc.key]: !active } })}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400'
              }`}
            >
              {active ? `✓ ${qc.label}` : `+ ${qc.label}`}
            </button>
          );
        })}
      </div>

      <textarea
        rows={2}
        value={m.lyrics}
        onChange={(e) => updateState({ music: { ...m, lyrics: e.target.value } })}
        placeholder="Structure & Lyric Scratchpad: [Intro] -> [Verse 1] -> [Hook] -> [Verse 2] -> [Outro]..."
        className="w-full bg-carbon border border-zinc-800 focus:border-gold rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none"
      />
    </div>
  );
};

export const DesignPlugin: React.FC<BasePluginProps> = ({ state, updateState }) => {
  const d = state.design;
  const ratio = computeContrastRatio(d.bgHex, d.fgHex);
  const passAA = parseFloat(ratio) >= 4.5;
  const passAAA = parseFloat(ratio) >= 7.0;

  const specs: Array<{ key: 'specCover' | 'specStory' | 'specRealism'; label: string }> = [
    { key: 'specCover', label: '3000×3000 Cover Art' },
    { key: 'specStory', label: '1080×1920 Reel Canvas' },
    { key: 'specRealism', label: 'Unretouched Realism & Typography Check' },
  ];

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          DESIGN &amp; WCAG 2.1 CONTRAST LAB
        </span>
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          <span className="px-2 py-0.5 rounded bg-charcoal border border-zinc-700 text-white font-bold">
            {ratio}:1
          </span>
          <span
            className={`px-2 py-0.5 rounded font-bold ${
              passAA ? 'bg-gold text-obsidian' : 'bg-crimson text-white'
            }`}
          >
            AA {passAA ? 'PASS' : 'FAIL'}
          </span>
          <span
            className={`px-2 py-0.5 rounded font-bold ${
              passAAA ? 'bg-gold-light text-obsidian' : 'bg-charcoal text-zinc-400'
            }`}
          >
            AAA {passAAA ? 'PASS' : 'LOW'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-carbon border border-zinc-800">
          <input
            type="color"
            value={d.bgHex}
            onChange={(e) => updateState({ design: { ...d, bgHex: e.target.value } })}
            className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
          />
          <div className="font-mono text-xs">
            <span className="text-zinc-400 text-[10px] block">CANVAS BG</span>
            <span className="text-white uppercase">{d.bgHex}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-carbon border border-zinc-800">
          <input
            type="color"
            value={d.fgHex}
            onChange={(e) => updateState({ design: { ...d, fgHex: e.target.value } })}
            className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
          />
          <div className="font-mono text-xs">
            <span className="text-zinc-400 text-[10px] block">TYPE / INK</span>
            <span className="text-white uppercase">{d.fgHex}</span>
          </div>
        </div>

        {/* Live Cover-Art Typography Preview Card */}
        <div
          className="p-3 rounded-lg border border-zinc-700 flex flex-col justify-between min-h-[62px]"
          style={{ backgroundColor: d.bgHex, color: d.fgHex }}
        >
          <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
            ORIENTAL // MASTER
          </span>
          <span className="font-display font-black text-sm tracking-tight">SONIC ARCHITECTURE</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {specs.map((sp) => {
          const active = !!d[sp.key];
          return (
            <button
              key={sp.key}
              type="button"
              onClick={() => updateState({ design: { ...d, [sp.key]: !active } })}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400'
              }`}
            >
              {active ? `✓ ${sp.label}` : `+ ${sp.label}`}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ContentPlugin: React.FC<BasePluginProps> = ({ state, updateState }) => {
  const c = state.content;
  const checks: Array<{ key: 'hook2s' | 'safeMargin' | 'audioSync'; label: string }> = [
    { key: 'hook2s', label: 'Hook in First 2s' },
    { key: 'safeMargin', label: '9:16 Safe-Zone Margins' },
    { key: 'audioSync', label: 'Audio Sync & CTA Pinned' },
  ];
  const platforms = ['YouTube', 'Audiomack', 'IG / TikTok', 'X (Twitter)'];

  const togglePlatform = (plat: string) => {
    const list = c.platforms || [];
    const next = list.includes(plat) ? list.filter((p) => p !== plat) : [...list, plat];
    updateState({ content: { ...c, platforms: next } });
  };

  const updateTop3 = (idx: number, val: string) => {
    const next = [...(c.top3 || ['', '', ''])];
    next[idx] = val;
    updateState({ content: { ...c, top3: next } });
  };

  return (
    <div className="mt-4 p-4 rounded-xl bg-obsidian border border-zinc-800/90 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
          9:16 DROP PIPELINE &amp; TOMORROW TOP 3 LOCKER
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {checks.map((chk) => {
          const active = !!c[chk.key];
          return (
            <button
              key={chk.key}
              type="button"
              onClick={() => updateState({ content: { ...c, [chk.key]: !active } })}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400'
              }`}
            >
              {active ? `✓ ${chk.label}` : `+ ${chk.label}`}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] text-zinc-400 mr-1">CHANNELS:</span>
        {platforms.map((plat) => {
          const active = (c.platforms || []).includes(plat);
          return (
            <button
              key={plat}
              type="button"
              onClick={() => togglePlatform(plat)}
              className={`px-2.5 py-1 rounded-md font-mono text-[11px] border transition ${
                active
                  ? 'bg-crimson text-white border-crimson font-bold'
                  : 'bg-carbon border-zinc-800 text-zinc-400'
              }`}
            >
              {active ? `✓ ${plat}` : plat}
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5 pt-1">
        <span className="font-mono text-[10px] text-gold uppercase font-bold block">
          LOCK TOMORROW’S TOP 3 NON-NEGOTIABLE PRIORITIES
        </span>
        {[0, 1, 2].map((i) => (
          <input
            key={i}
            type="text"
            value={(c.top3 && c.top3[i]) || ''}
            onChange={(e) => updateTop3(i, e.target.value)}
            placeholder={`Priority #${i + 1} for tomorrow morning...`}
            className="w-full bg-carbon border border-zinc-800 focus:border-gold rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none"
          />
        ))}
      </div>
    </div>
  );
};

interface BreakOrSleepPluginProps extends BasePluginProps {
  type: 'break1' | 'break2' | 'break3' | 'sleep';
}

export const BreakOrSleepPlugin: React.FC<BreakOrSleepPluginProps> = ({
  type,
  state,
  updateState,
  soundEnabled,
}) => {
  const duration = type === 'sleep' ? 0 : 60 * 60;
  const timer = useCountdown(duration, () => {
    if (soundEnabled) playStudioChime('crimson');
  });

  const itemsByType: Record<
    'break1' | 'break2' | 'break3' | 'sleep',
    Array<{ key: keyof AppState; label: string }>
  > = {
    break1: [
      { key: 'b1Eyes', label: '20-20-20 Eye-Strain Reset' },
      { key: 'b1Desk', label: 'Desk Cleared & Audio Staged' },
    ],
    break2: [
      { key: 'b2Ears', label: 'Studio Monitor Ear Rest' },
      { key: 'b2Kitchen', label: 'Kitchen Reset & Design Opened' },
    ],
    break3: [
      { key: 'b3Molly', label: 'Quick Evening Molly Walk' },
      { key: 'b3Light', label: 'Light Evening Snack' },
    ],
    sleep: [
      { key: 'slLeash', label: 'Molly Leash & Bags at Door' },
      { key: 'slGear', label: 'Dumbbells & Workout Gear Staged' },
      { key: 'slDnd', label: 'Phone on Do Not Disturb (22:00)' },
    ],
  };

  const items = itemsByType[type] || [];

  return (
    <div className="mt-4 p-3.5 rounded-xl bg-obsidian border border-zinc-800/90 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const active = !!state[it.key];
          return (
            <button
              key={String(it.key)}
              type="button"
              onClick={() => updateState({ [it.key]: !active })}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                active
                  ? 'bg-gold/20 border-gold text-gold-light font-semibold'
                  : 'bg-charcoal border-zinc-800 text-zinc-400'
              }`}
            >
              {active ? `✓ ${it.label}` : `+ ${it.label}`}
            </button>
          );
        })}
      </div>

      {type !== 'sleep' && (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-white bg-charcoal px-2.5 py-1 rounded-md border border-zinc-800 tabular-nums">
            {formatMMSS(timer.secondsLeft)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="px-2.5 py-1 rounded-md bg-gold hover:bg-gold-light text-obsidian font-mono text-[11px] font-bold transition"
          >
            {timer.running ? 'Pause' : '1h Break Timer'}
          </button>
        </div>
      )}
    </div>
  );
};
