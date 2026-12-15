import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedSplashOverlay } from './components/AnimatedSplashOverlay';
import {
  BreakfastPlugin,
  BreakOrSleepPlugin,
  ChoresPlugin,
  ContentPlugin,
  DesignPlugin,
  MollyPlugin,
  MusicStudioPlugin,
  PrayerPlugin,
  ResearchPlugin,
  WorkoutPlugin,
} from './components/BlockPlugins';
import { CircuitHandshakeEmblem } from './components/CircuitHandshakeEmblem';
import { OriAssistantDrawer } from './components/OriAssistantDrawer';
import {
  OfflineIndicator,
  PWAInstallModal,
  SyncHubModal,
} from './components/SyncAndPWAModals';
import { buildDailySchedule, DAILY_ROTATION, WEEKDAYS } from './data/schedule';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  AppActionCall,
  AppContextSnapshot,
  AppState,
  ScheduleBlock,
} from './types/router';
import {
  buildGoogleCalendarURL,
  buildICSFileContent,
  copyTextSafe,
  downloadFile,
  formatMMSS,
  parseMinutes,
  playStudioChime,
} from './utils/routerHelpers';

export default function App() {
  const todayDate = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => todayDate.toISOString().slice(0, 10), [todayDate]);
  const todayWeekday = WEEKDAYS[todayDate.getDay()];

  const [selectedDay, setSelectedDay] = useState<string>(todayWeekday);
  const [splashVisible, setSplashVisible] = useState(true);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveAlertsArmed, setLiveAlertsArmed] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);
  const [oriOpen, setOriOpen] = useState(false);
  const [showJumpTop, setShowJumpTop] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const lastAlertKeyRef = useRef('');

  const defaultAppState: AppState = useMemo(
    () => ({
      checkedBlocks: {},
      checkedSubtasks: {},
      prayerPointsDone: {},
      prayerNote: '',
      mollyLeash: false,
      mollyWater: false,
      mollyFed: false,
      mollyPaws: false,
      choreBed: false,
      choreDesk: false,
      choreKitchen: false,
      choreTrash: false,
      hydrationGlasses: 0,
      kitchenClean: false,
      workout: {
        sets: [false, false, false, false],
        pushupTarget: 15,
        pullupTarget: 12,
        pushupsDone: false,
        pullupsDone: false,
      },
      research: {
        pillar: 'music',
        notes: '',
      },
      music: {
        genre: 'Conscious Afrobeat / Slow Afro-Rap',
        bpm: 94,
        key: 'F Minor',
        noSpokenIntro: true,
        qcLufs: false,
        qcVocal: false,
        qcMono: false,
        qcVisual: false,
        lyrics: '',
      },
      design: {
        bgHex: '#050505',
        fgHex: '#D4AF37',
        specCover: false,
        specStory: false,
        specRealism: false,
      },
      content: {
        hook2s: false,
        safeMargin: false,
        audioSync: false,
        platforms: [],
        top3: ['', '', ''],
      },
    }),
    []
  );

  const [appState, setAppState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(`oriental_router_${todayKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        return {
          ...defaultAppState,
          ...parsed,
          workout: { ...defaultAppState.workout, ...(parsed.workout || {}) },
          research: { ...defaultAppState.research, ...(parsed.research || {}) },
          music: { ...defaultAppState.music, ...(parsed.music || {}) },
          design: { ...defaultAppState.design, ...(parsed.design || {}) },
          content: { ...defaultAppState.content, ...(parsed.content || {}) },
        };
      }
    } catch {
      // Fallback to default
    }
    return defaultAppState;
  });

  const updateAppState = useCallback(
    (patch: Partial<AppState>) => {
      setAppState((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [todayKey]
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = setTimeout(() => setToastMsg(''), 3200);
    return () => clearTimeout(id);
  }, [toastMsg]);

  const schedule = useMemo(() => buildDailySchedule(selectedDay), [selectedDay]);
  const dayRotation = DAILY_ROTATION[selectedDay] || DAILY_ROTATION.Tuesday;

  /* Live Clock + Transition Alert Watcher */
  useEffect(() => {
    const id = setInterval(() => {
      const current = new Date();
      setNowClock(current);

      if (liveAlertsArmed) {
        const nowMins = current.getHours() * 60 + current.getMinutes();
        const sec = current.getSeconds();
        if (sec === 0) {
          schedule.forEach((b) => {
            const startM = parseMinutes(b.start);
            if (nowMins === startM && lastAlertKeyRef.current !== `start-${b.id}-${nowMins}`) {
              lastAlertKeyRef.current = `start-${b.id}-${nowMins}`;
              if (soundEnabled) playStudioChime('crimson');
              showToast(`ALARM DON RING: ${b.alarmLabel}`);
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(`ORIENTAL ROUTER // ${b.alarmLabel}`, { body: b.summary });
              }
            } else if (
              nowMins === startM - 5 &&
              lastAlertKeyRef.current !== `warn-${b.id}-${nowMins}`
            ) {
              lastAlertKeyRef.current = `warn-${b.id}-${nowMins}`;
              if (soundEnabled) playStudioChime('gold');
              showToast(`5-MIN HEADS UP: ${b.alarmLabel}`);
            }
          });
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [liveAlertsArmed, schedule, soundEnabled, showToast]);

  /* Active Block Detection */
  const activeInfo = useMemo(() => {
    const curMins = nowClock.getHours() * 60 + nowClock.getMinutes();
    const curSecs = nowClock.getSeconds();

    let activeBlock = schedule[schedule.length - 1];
    let nextBlock = schedule[0];

    for (let i = 0; i < schedule.length; i++) {
      const b = schedule[i];
      const s = parseMinutes(b.start);
      const e = parseMinutes(b.end);
      if (e > s) {
        if (curMins >= s && curMins < e) {
          activeBlock = b;
          nextBlock = schedule[(i + 1) % schedule.length];
          break;
        }
      } else {
        if (curMins >= s || curMins < e) {
          activeBlock = b;
          nextBlock = schedule[(i + 1) % schedule.length];
          break;
        }
      }
    }

    const s = parseMinutes(activeBlock.start);
    const e = parseMinutes(activeBlock.end);
    const totalDurMins = e > s ? e - s : 24 * 60 - s + e;
    const elapsedMins = curMins >= s ? curMins - s : 24 * 60 - s + curMins;
    const remainingSecs = Math.max(0, totalDurMins * 60 - (elapsedMins * 60 + curSecs));
    const pct = Math.min(
      100,
      Math.max(0, Math.round(((elapsedMins * 60 + curSecs) / (totalDurMins * 60)) * 100))
    );

    return { activeBlock, nextBlock, remainingSecs, pct };
  }, [nowClock, schedule]);

  /* Scroll Reveal Observer & Jump-to-Top Visibility */
  useEffect(() => {
    const onScroll = () => setShowJumpTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.05 }
    );

    const nodes = document.querySelectorAll('.reveal-section');
    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        el.classList.add('is-visible');
      }
      observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [selectedDay, splashVisible]);

  /* Completion Telemetry */
  const stats = useMemo(() => {
    const totalBlocks = schedule.length;
    let doneBlocks = 0;
    let totalSub = 0;
    let doneSub = 0;

    schedule.forEach((b) => {
      if (appState.checkedBlocks[b.id]) doneBlocks++;
      b.subtasks.forEach((_, idx) => {
        totalSub++;
        if (appState.checkedSubtasks[`${b.id}-${idx}`]) doneSub++;
      });
    });

    const total = totalBlocks + totalSub;
    const done = doneBlocks + doneSub;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const workDurations: Record<string, number> = {
      'block-6': 3.0,
      'block-8': 3.0,
      'block-10': 2.5,
      'block-12': 1.75,
    };
    let workHours = 0;
    Object.entries(workDurations).forEach(([id, h]) => {
      if (appState.checkedBlocks[id]) workHours += h;
    });

    return { totalBlocks, doneBlocks, totalSub, doneSub, pct, workHours };
  }, [schedule, appState.checkedBlocks, appState.checkedSubtasks]);

  /* Live Context Snapshot for Ori Gemini Chatbot & Live Voice */
  const appContextSnapshot: AppContextSnapshot = useMemo(
    () => ({
      selectedDay,
      activeBlockId: activeInfo.activeBlock.id,
      activeBlockLabel: `${activeInfo.activeBlock.phase} — ${activeInfo.activeBlock.role}`,
      remainingMMSS: formatMMSS(activeInfo.remainingSecs),
      completionPct: stats.pct,
      doneBlocks: stats.doneBlocks,
      totalBlocks: stats.totalBlocks,
      workHoursLogged: Number(stats.workHours.toFixed(2)),
      workoutLifts: appState.workout.sets.filter(Boolean).length * 50,
      pushupTarget: appState.workout.pushupTarget,
      pullupTarget: appState.workout.pullupTarget,
      hydrationGlasses: appState.hydrationGlasses,
      musicBpm: appState.music.bpm,
      musicKey: appState.music.key,
      musicGenre: appState.music.genre,
      top3Priorities: appState.content.top3 || [],
    }),
    [selectedDay, activeInfo, stats, appState]
  );

  /* Execute Interactive Tool Calls from Gemini Chat & Live Voice */
  const executeAiActions = useCallback(
    (actions: AppActionCall[]): string[] => {
      const summaries: string[] = [];

      actions.forEach((act) => {
        const args = act.args || {};

        if (act.name === 'toggle_block_status') {
          const blockId = String(args.blockId || '');
          const completed = Boolean(args.completed);
          const targetBlock = schedule.find((b) => b.id === blockId);
          if (targetBlock) {
            setAppState((prev) => {
              const nextBlocks = { ...prev.checkedBlocks, [blockId]: completed };
              const nextSub = { ...prev.checkedSubtasks };
              targetBlock.subtasks.forEach((_, idx) => {
                nextSub[`${blockId}-${idx}`] = completed;
              });
              const next = { ...prev, checkedBlocks: nextBlocks, checkedSubtasks: nextSub };
              try {
                localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
              } catch {
                // Ignore
              }
              return next;
            });
            if (soundEnabled) playStudioChime('gold');
            summaries.push(`${targetBlock.phase} ${completed ? 'marked done' : 'unmarked'}`);
          }
        } else if (act.name === 'switch_day_rotation') {
          const day = String(args.day || '');
          if ((WEEKDAYS as readonly string[]).includes(day)) {
            setSelectedDay(day);
            summaries.push(`Switched runz to ${day}`);
          }
        } else if (act.name === 'update_workout_progress') {
          const action = String(args.action || '');
          setAppState((prev) => {
            const w = { ...prev.workout, sets: [...prev.workout.sets] };
            if (action === 'toggle_set') {
              const idx = Math.min(3, Math.max(0, Number(args.setNumber || 1) - 1));
              w.sets[idx] = !w.sets[idx];
              summaries.push(`Dumbbell Set ${idx + 1} (50) toggled`);
            } else if (action === 'roll_pushups') {
              w.pushupTarget = Math.floor(Math.random() * 11) + 10;
              w.pushupsDone = false;
              summaries.push(`Rolled ${w.pushupTarget} Press-ups`);
            } else if (action === 'roll_pullups') {
              w.pullupTarget = Math.floor(Math.random() * 11) + 10;
              w.pullupsDone = false;
              summaries.push(`Rolled ${w.pullupTarget} Pull-ups`);
            } else if (action === 'mark_pushups_done') {
              w.pushupsDone = true;
              summaries.push('Press-ups marked done');
            } else if (action === 'mark_pullups_done') {
              w.pullupsDone = true;
              summaries.push('Pull-ups marked done');
            }
            const next = { ...prev, workout: w };
            try {
              localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
          if (soundEnabled) playStudioChime('crimson');
        } else if (act.name === 'log_hydration_glass') {
          const reset = Boolean(args.reset);
          setAppState((prev) => {
            const nextCount = reset ? 0 : Math.min(8, (prev.hydrationGlasses || 0) + 1);
            const next = { ...prev, hydrationGlasses: nextCount };
            try {
              localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
          summaries.push(reset ? 'Hydration reset' : '+250ml water logged');
        } else if (act.name === 'set_music_studio_config') {
          setAppState((prev) => {
            const m = { ...prev.music };
            if (typeof args.bpm === 'number') m.bpm = Math.min(180, Math.max(60, args.bpm));
            if (typeof args.key === 'string') m.key = args.key;
            if (typeof args.genre === 'string') m.genre = args.genre;
            if (typeof args.noSpokenIntro === 'boolean') m.noSpokenIntro = args.noSpokenIntro;
            if (typeof args.appendLyrics === 'string' && args.appendLyrics.trim()) {
              m.lyrics = m.lyrics
                ? `${m.lyrics}\n${args.appendLyrics.trim()}`
                : args.appendLyrics.trim();
            }
            const next = { ...prev, music: m };
            try {
              localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
          if (soundEnabled) playStudioChime('gold');
          summaries.push('Gbedu Studio updated');
        } else if (act.name === 'set_design_lab_colors') {
          setAppState((prev) => {
            const d = { ...prev.design };
            if (typeof args.bgHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(args.bgHex)) {
              d.bgHex = args.bgHex;
            }
            if (typeof args.fgHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(args.fgHex)) {
              d.fgHex = args.fgHex;
            }
            const next = { ...prev, design: d };
            try {
              localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
            } catch {
              // Ignore
            }
            return next;
          });
          summaries.push('Design Contrast colors updated');
        } else if (act.name === 'save_note_or_priority') {
          const target = String(args.target || '');
          const text = String(args.text || '').trim();
          if (text) {
            setAppState((prev) => {
              let next = { ...prev };
              if (target === 'prayer') {
                next.prayerNote = text;
                summaries.push('Prayer intention saved');
              } else if (target === 'research') {
                next.research = {
                  ...prev.research,
                  notes: prev.research.notes ? `${prev.research.notes}\n${text}` : text,
                };
                summaries.push('Research note added');
              } else if (target === 'priority1' || target === 'priority2' || target === 'priority3') {
                const idx = target === 'priority1' ? 0 : target === 'priority2' ? 1 : 2;
                const top3 = [...(prev.content.top3 || ['', '', ''])];
                top3[idx] = text;
                next.content = { ...prev.content, top3 };
                summaries.push(`Tomorrow Priority #${idx + 1} locked`);
              }
              try {
                localStorage.setItem(`oriental_router_${todayKey}`, JSON.stringify(next));
              } catch {
                // Ignore
              }
              return next;
            });
          }
        } else if (act.name === 'scroll_to_block') {
          const rawId = String(args.targetId || '');
          const domId = rawId.startsWith('block-') ? `card-${rawId}` : rawId;
          const el = document.getElementById(domId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            summaries.push(`Jumped to ${rawId}`);
          }
        } else if (act.name === 'play_studio_chime') {
          const tone = args.tone === 'crimson' ? 'crimson' : 'gold';
          playStudioChime(tone);
          if (typeof args.toast === 'string' && args.toast) {
            showToast(args.toast);
          }
          summaries.push('Studio chime ringed');
        }
      });

      return summaries;
    },
    [schedule, soundEnabled, todayKey, showToast]
  );

  const toggleBlock = (block: ScheduleBlock) => {
    const nextVal = !appState.checkedBlocks[block.id];
    const nextBlocks = { ...appState.checkedBlocks, [block.id]: nextVal };
    const nextSub = { ...appState.checkedSubtasks };
    block.subtasks.forEach((_, idx) => {
      nextSub[`${block.id}-${idx}`] = nextVal;
    });
    updateAppState({ checkedBlocks: nextBlocks, checkedSubtasks: nextSub });
    if (nextVal && soundEnabled) playStudioChime('gold');
  };

  const toggleSubtask = (block: ScheduleBlock, idx: number) => {
    const key = `${block.id}-${idx}`;
    const nextSub = { ...appState.checkedSubtasks, [key]: !appState.checkedSubtasks[key] };
    const allDone = block.subtasks.every((_, i) => !!nextSub[`${block.id}-${i}`]);
    const nextBlocks = { ...appState.checkedBlocks, [block.id]: allDone };
    updateAppState({ checkedBlocks: nextBlocks, checkedSubtasks: nextSub });
    if (nextSub[key] && soundEnabled) playStudioChime('gold');
  };

  const handleArmAlerts = async () => {
    const next = !liveAlertsArmed;
    if (next && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore notification permission errors
      }
    }
    setLiveAlertsArmed(next);
    if (next) {
      playStudioChime('crimson');
      showToast('Live Alarms Don Arm Sharp-Sharp!');
    } else {
      showToast('Live Alarms Paused Small');
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        showToast('Oriental Router don land inside your phone!');
      }
    } else {
      setPwaModalOpen(true);
    }
  };

  const handleCopyAllAlarms = () => {
    const lines = schedule.map((b) => `${b.start} – ${b.end} | ${b.alarmLabel} (${b.role})`);
    copyTextSafe(
      `ORIENTAL DAILY ALARM SCHEDULE (${selectedDay.toUpperCase()}):\n\n${lines.join('\n')}`
    );
    if (soundEnabled) playStudioChime('gold');
    showToast('All 13 daily alarms don copy!');
  };

  const handleExportMarkdown = () => {
    const md = [
      `# ORIENTAL // NAIJA COMMAND LOG — ${selectedDay} (${todayKey})`,
      `- **Today Runz Score:** ${stats.pct}% (${stats.doneBlocks}/${stats.totalBlocks} blocks)`,
      `- **Deep Work Logged:** ${stats.workHours.toFixed(2)}h / 10.25h`,
      `- **Iron Workout:** ${appState.workout.sets.filter(Boolean).length * 50}/200 Dumbbell Lifts | Press-ups: ${appState.workout.pushupTarget} | Pull-ups: ${appState.workout.pullupTarget}`,
      `- **Prayer Intention:** ${appState.prayerNote || '—'}`,
      `- **Research Notes:** ${appState.research.notes || '—'}`,
      `- **Gbedu Studio / Lyrics:** ${appState.music.lyrics || '—'}`,
      `- **Tomorrow Top 3:** ${(appState.content.top3 || []).filter(Boolean).join(' | ') || '—'}`,
      '',
      '## Schedule Checklist',
      ...schedule.map(
        (b) =>
          `- [${appState.checkedBlocks[b.id] ? 'x' : ' '}] **${b.start}–${b.end}** ${b.alarmLabel} — ${b.role}`
      ),
    ].join('\n');
    downloadFile(`Oriental_Daily_Log_${todayKey}.md`, md, 'text/markdown');
    showToast('Exported Markdown Daily Log!');
  };

  const handleResetDay = () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      setTimeout(() => setResetConfirm(false), 3000);
      return;
    }
    setResetConfirm(false);
    setAppState(defaultAppState);
    try {
      localStorage.removeItem(`oriental_router_${todayKey}`);
    } catch {
      // Ignore
    }
    showToast('Today runz don clear fresh!');
  };

  const clockStr = nowClock.toTimeString().slice(0, 8);
  const ringCircumference = 2 * Math.PI * 34;
  const ringOffset = ringCircumference - (stats.pct / 100) * ringCircumference;

  const googleAssistantVoiceScript = schedule
    .slice(0, 12)
    .map(
      (b) =>
        `"Hey Google, set a daily alarm for ${b.start} labeled ${b.alarmLabel.replace(/^[0-9:]+\s*—\s*/, '')}"`
    )
    .join('\n');

  const badgeStyles: Record<ScheduleBlock['category'], string> = {
    morning: 'bg-gold/15 text-gold-light border-gold/40',
    work: 'bg-crimson/15 text-crimson-glow border-crimson/40',
    break: 'bg-zinc-800 text-zinc-300 border-zinc-700',
    sleep: 'bg-charcoal text-zinc-400 border-zinc-800',
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hands-Free Animated Logo Loading Screen */}
      <AnimatedSplashOverlay visible={splashVisible} onFinish={() => setSplashVisible(false)} />

      {/* STICKY TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-obsidian/90 backdrop-blur-md border-b border-zinc-800/90">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <a href="#top-overview" className="flex items-center gap-2.5 min-w-0">
            <CircuitHandshakeEmblem size={40} animated={false} />
            <div className="min-w-0">
              <div className="font-display font-black text-xs sm:text-sm tracking-wider text-white truncate">
                ORIENTAL <span className="text-gold">//</span> ROUTER
              </div>
              <div className="font-mono text-[10px] text-zinc-400 truncate">
                NAIJA BOSS COMMAND • WAT
              </div>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-1 font-mono text-xs text-zinc-300">
            <a
              href="#top-overview"
              className="px-2.5 py-1.5 rounded-lg hover:bg-charcoal hover:text-gold transition"
            >
              Gist Hub
            </a>
            <a
              href="#sync-hub"
              className="px-2.5 py-1.5 rounded-lg hover:bg-charcoal hover:text-gold transition"
            >
              Phone Sync
            </a>
            <a
              href="#card-block-4"
              className="px-2.5 py-1.5 rounded-lg hover:bg-charcoal hover:text-gold transition"
            >
              4×50 Iron
            </a>
            <a
              href="#card-block-8"
              className="px-2.5 py-1.5 rounded-lg hover:bg-charcoal hover:text-gold transition"
            >
              Gbedu Studio
            </a>
            <a
              href="#card-block-12"
              className="px-2.5 py-1.5 rounded-lg hover:bg-charcoal hover:text-gold transition"
            >
              Drop Zone
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Live Clock */}
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-carbon border border-zinc-800 font-mono text-xs">
              <span className="w-2 h-2 rounded-full bg-crimson live-crimson-beacon" />
              <span className="font-bold text-white tabular-nums">{clockStr}</span>
            </div>

            {/* Ori AI Paddy Launch Button */}
            <button
              type="button"
              onClick={() => setOriOpen(true)}
              className="px-2.5 py-2 rounded-xl bg-gold hover:bg-gold-light text-obsidian font-display font-black text-[11px] tracking-wide transition shadow-sm flex items-center gap-1.5"
            >
              <span>🎙️</span>
              <span>Ori AI</span>
            </button>

            {/* Android & iOS Sync Hub Trigger */}
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="hidden sm:inline-block px-2.5 py-2 rounded-xl bg-carbon hover:bg-charcoal border border-gold/50 text-gold-light font-mono text-[11px] font-bold transition"
            >
              Sync Hub
            </button>

            {/* PWA Install Button */}
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-crimson hover:bg-crimson-glow text-white font-display font-bold text-[11px] tracking-wide transition shadow-sm"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span className="hidden md:inline">
                  {isInstallable ? 'Install Now' : isIOS ? 'Add iOS' : 'Install'}
                </span>
              </button>
            )}

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title="Toggle Studio Chime"
              className="p-2 rounded-xl bg-carbon border border-zinc-800 hover:border-gold/50 text-zinc-200 transition"
            >
              {soundEnabled ? (
                <svg
                  className="w-4 h-4 text-gold"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4 text-zinc-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                  />
                </svg>
              )}
            </button>

            {/* Replay Intro */}
            <button
              type="button"
              onClick={() => setSplashVisible(true)}
              className="hidden md:inline-block px-2.5 py-2 rounded-xl bg-carbon border border-zinc-800 hover:border-gold/50 font-mono text-[11px] text-zinc-300 hover:text-gold transition"
            >
              Intro
            </button>
          </div>
        </div>
      </header>

      {/* MAIN DASHBOARD CONTAINER */}
      <main
        id="top-overview"
        className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6"
      >
        {/* HERO TELEMETRY COCKPIT */}
        <section className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Active Sprint Telemetry */}
          <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-carbon border border-zinc-800 relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-crimson/15 border border-crimson/40 font-mono text-[11px] text-crimson-glow font-bold">
                <span className="w-2 h-2 rounded-full bg-crimson live-crimson-beacon" />
                WETIN DEY RUN NOW • {activeInfo.activeBlock.start}–{activeInfo.activeBlock.end}
              </span>
              <span className="font-mono text-xs text-gold font-bold">
                TIME LEFT: {formatMMSS(activeInfo.remainingSecs)}
              </span>
            </div>

            <h1 className="mt-3 font-display font-black text-xl sm:text-2xl text-white tracking-tight uppercase">
              {activeInfo.activeBlock.phase}:{' '}
              <span className="text-gold">{activeInfo.activeBlock.role}</span>
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {activeInfo.activeBlock.summary}
            </p>

            {/* Live Block Progress Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                <span>TIME DON WAKA: {activeInfo.pct}%</span>
                <span>
                  NEXT MATTER: <strong className="text-white">{activeInfo.nextBlock.alarmLabel}</strong>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-obsidian border border-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-crimson via-gold to-gold-light transition-all duration-500"
                  style={{ width: `${activeInfo.pct}%` }}
                />
              </div>
            </div>

            {/* Live Transition Alerts Arming Bar + Quick Ori Launch */}
            <div className="mt-4 pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleArmAlerts}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold border transition flex items-center gap-2 ${
                  liveAlertsArmed
                    ? 'bg-crimson text-white border-crimson'
                    : 'bg-obsidian text-zinc-200 border-zinc-700 hover:border-gold'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    liveAlertsArmed ? 'bg-white animate-ping' : 'bg-gold'
                  }`}
                />
                {liveAlertsArmed ? 'Alarms Don Arm Sharp!' : 'Arm Live Alarms'}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playStudioChime('crimson');
                    showToast(`Test Chime: ${activeInfo.activeBlock.alarmLabel}`);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-charcoal hover:bg-zinc-800 border border-zinc-700 font-mono text-xs text-gold-light transition"
                >
                  Test Chime
                </button>
                <button
                  type="button"
                  onClick={() => setOriOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-gold/15 hover:bg-gold/25 border border-gold/50 font-mono text-xs text-gold-light font-bold transition"
                >
                  🎙️ Yarn with Ori
                </button>
              </div>
            </div>
          </div>

          {/* Right: Radial Score & Daily Actions */}
          <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-carbon border border-zinc-800 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] text-gold uppercase tracking-wider font-bold">
                  TODAY RUNZ SCOREBOARD
                </span>
                <div className="mt-1 font-display font-black text-2xl sm:text-3xl text-white">
                  {stats.pct}%{' '}
                  <span className="text-xs font-mono font-normal text-zinc-400">DON RUN</span>
                </div>
                <div className="mt-1 font-mono text-xs text-zinc-400">
                  {stats.doneBlocks}/{stats.totalBlocks} blocks • {stats.doneSub}/{stats.totalSub}{' '}
                  subtasks
                </div>
                <div className="mt-0.5 font-mono text-xs text-gold-light font-semibold">
                  {stats.workHours.toFixed(2)}h / 10.25h heavy grind
                </div>
              </div>

              {/* SVG Circular Gauge */}
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" stroke="#18181B" strokeWidth="6" fill="none" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    stroke="#D4AF37"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute font-mono text-xs font-bold text-white">{stats.pct}%</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopyAllAlarms}
                className="px-3 py-1.5 rounded-xl bg-gold hover:bg-gold-light text-obsidian font-display font-bold text-xs transition"
              >
                Copy All Alarms
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="px-2.5 py-1.5 rounded-xl bg-charcoal hover:bg-zinc-800 border border-zinc-700 font-mono text-[11px] text-zinc-200 transition"
                >
                  Export .md
                </button>
                <button
                  type="button"
                  onClick={handleResetDay}
                  className="px-2.5 py-1.5 rounded-xl bg-crimson/15 hover:bg-crimson/25 border border-crimson/40 font-mono text-[11px] text-crimson-glow transition"
                >
                  {resetConfirm ? 'Sure?' : 'Reset'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ANDROID & IOS ALARM + CALENDAR SYNC COMMAND STRIP */}
        <section
          id="sync-hub"
          className="reveal-section p-4 sm:p-5 rounded-2xl bg-carbon border border-gold/35 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[11px] text-gold font-bold uppercase tracking-wider">
              <span>PHONE ALARM &amp; CALENDAR BRIDGE (ANDROID / IPHONE)</span>
            </div>
            <p className="text-xs text-zinc-300">
              Carry all 13 daily alarms with 5-minute heads-up enter Apple Calendar (iPhone), Google
              Calendar (Android), or Clock sharp-sharp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                downloadFile(
                  'Oriental_Daily_Alarms.ics',
                  buildICSFileContent(schedule),
                  'text/calendar;charset=utf-8'
                );
                if (soundEnabled) playStudioChime('gold');
                showToast('Downloaded Oriental_Daily_Alarms.ics!');
              }}
              className="px-3 py-2 rounded-xl bg-gold hover:bg-gold-light text-obsidian font-display font-bold text-xs transition"
            >
              Download .ics (iOS / Android)
            </button>
            <a
              href={buildGoogleCalendarURL(activeInfo.activeBlock)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-charcoal hover:bg-zinc-800 border border-zinc-700 font-mono text-xs text-white transition"
            >
              + Google Calendar
            </a>
            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-crimson/20 hover:bg-crimson/30 border border-crimson/50 font-mono text-xs text-crimson-glow font-bold transition"
            >
              Clock Guide
            </button>
          </div>
        </section>

        {/* MONDAY–SUNDAY MILD ROTATION SELECTOR */}
        <section className="reveal-section p-4 rounded-2xl bg-carbon border border-zinc-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              WEEKLY RUNZ ROTATION:{' '}
              <strong className="text-gold-light">{dayRotation.theme}</strong>
            </span>
            <span className="font-mono text-[11px] text-zinc-400">
              Today Na: <strong className="text-white">{todayWeekday}</strong>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((day) => {
              const isSel = selectedDay === day;
              const isToday = todayWeekday === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs transition border ${
                    isSel
                      ? 'bg-gold text-obsidian border-gold font-bold'
                      : 'bg-obsidian text-zinc-300 border-zinc-800 hover:border-gold/50'
                  }`}
                >
                  {day.slice(0, 3)} {isToday ? '•' : ''}
                </button>
              );
            })}
          </div>
        </section>

        {/* 13-BLOCK DAILY ROUTING TIMELINE CARDS */}
        <section className="space-y-4">
          {schedule.map((block) => {
            const isActive = activeInfo.activeBlock.id === block.id;
            const isDone = !!appState.checkedBlocks[block.id];

            return (
              <article
                key={block.id}
                id={`card-${block.id}`}
                className={`reveal-section rounded-2xl p-4 sm:p-5 border transition-all duration-300 ${
                  isActive
                    ? 'bg-carbon border-gold active-sprint-glow'
                    : isDone
                      ? 'bg-carbon/60 border-zinc-800/70 opacity-85'
                      : 'bg-carbon border-zinc-800 hover:border-gold/45'
                }`}
              >
                {/* Card Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleBlock(block)}
                      aria-label={`Mark ${block.phase} complete`}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                        isDone
                          ? 'bg-gold border-gold text-obsidian font-bold'
                          : 'bg-obsidian border-zinc-700 hover:border-gold'
                      }`}
                    >
                      {isDone && (
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="3"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs sm:text-sm font-bold text-white">
                          {block.start} – {block.end}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold uppercase ${
                            badgeStyles[block.category]
                          }`}
                        >
                          {block.durationLabel} • {block.phase}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-crimson text-white font-mono text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                            DEY RUN NOW
                          </span>
                        )}
                      </div>
                      <h2
                        className={`mt-1 font-display font-extrabold text-base sm:text-lg ${
                          isDone ? 'line-through text-zinc-400' : 'text-white'
                        }`}
                      >
                        {block.role}
                      </h2>
                      <p className="mt-1 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {block.summary}
                      </p>
                    </div>
                  </div>

                  {/* Alarm Label Badge + Quick Google Cal Sync */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (soundEnabled)
                          playStudioChime(block.category === 'work' ? 'crimson' : 'gold');
                        copyTextSafe(block.alarmLabel);
                        showToast(`Copied alarm: ${block.alarmLabel}`);
                      }}
                      title="Tap to test chime & copy alarm label"
                      className="px-2.5 py-1 rounded-lg bg-obsidian border border-zinc-800 hover:border-gold font-mono text-[11px] text-gold-light transition"
                    >
                      ⏰ {block.alarmLabel}
                    </button>
                    <a
                      href={buildGoogleCalendarURL(block)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[10px] text-zinc-400 hover:text-gold transition"
                    >
                      + Push go Cal ↗
                    </a>
                  </div>
                </div>

                {/* Subtasks Checklist */}
                <div className="mt-3.5 pl-0 sm:pl-9 space-y-2">
                  {block.subtasks.map((sub, idx) => {
                    const subChecked = !!appState.checkedSubtasks[`${block.id}-${idx}`];
                    return (
                      <label
                        key={idx}
                        onClick={() => toggleSubtask(block, idx)}
                        className="flex items-start gap-2.5 cursor-pointer group select-none"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                            subChecked
                              ? 'bg-gold border-gold text-obsidian'
                              : 'bg-obsidian border-zinc-700 group-hover:border-gold'
                          }`}
                        >
                          {subChecked && (
                            <svg
                              className="w-3 h-3"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="3"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </span>
                        <span
                          className={`text-xs leading-relaxed ${
                            subChecked ? 'line-through text-zinc-500' : 'text-zinc-200'
                          }`}
                        >
                          {sub}
                        </span>
                      </label>
                    );
                  })}

                  {/* Contextual Interactive Block Plug-in */}
                  {block.plugin === 'prayer' && (
                    <PrayerPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                      selectedDay={selectedDay}
                    />
                  )}
                  {block.plugin === 'molly' && (
                    <MollyPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                    />
                  )}
                  {block.plugin === 'chores' && (
                    <ChoresPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                    />
                  )}
                  {block.plugin === 'workout' && (
                    <WorkoutPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                      showToast={showToast}
                    />
                  )}
                  {block.plugin === 'breakfast' && (
                    <BreakfastPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                    />
                  )}
                  {block.plugin === 'research' && (
                    <ResearchPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                    />
                  )}
                  {block.plugin === 'music' && (
                    <MusicStudioPlugin
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                      showToast={showToast}
                    />
                  )}
                  {block.plugin === 'design' && (
                    <DesignPlugin state={appState} updateState={updateAppState} />
                  )}
                  {block.plugin === 'content' && (
                    <ContentPlugin state={appState} updateState={updateAppState} />
                  )}
                  {(block.plugin === 'break1' ||
                    block.plugin === 'break2' ||
                    block.plugin === 'break3' ||
                    block.plugin === 'sleep') && (
                    <BreakOrSleepPlugin
                      type={block.plugin}
                      state={appState}
                      updateState={updateAppState}
                      soundEnabled={soundEnabled}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-zinc-900 bg-obsidian py-6 px-4 text-center font-mono text-xs text-zinc-500">
        ORIENTAL // NAIJA COMMAND ROUTER • 06:00 AM – 10:00 PM WAT • PWA + GEMINI LIVE READY
      </footer>

      {/* FLOATING ACTION BUTTONS (AI PADDY + JUMP TO TOP) */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
        <button
          type="button"
          onClick={() => setOriOpen(true)}
          aria-label="Talk to Ori AI Assistant"
          className="px-4 py-3 rounded-2xl bg-crimson hover:bg-crimson-glow text-white font-display font-black text-xs tracking-wide shadow-2xl border border-gold/60 flex items-center gap-2 transition active-sprint-glow"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-gold-light animate-ping" />
          <span>🎙️ Yarn With Ori</span>
        </button>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Jump to Top"
          className={`w-11 h-11 rounded-full bg-gold hover:bg-gold-light text-obsidian shadow-xl border border-gold-light flex items-center justify-center transition-all duration-300 ${
            showJumpTop
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>

      {/* TOAST NOTIFICATION BANNER */}
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-carbon border border-gold text-white font-mono text-xs shadow-2xl flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-crimson live-crimson-beacon" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* OFFLINE STATE INDICATOR */}
      <OfflineIndicator />

      {/* ORI INTERACTIVE GEMINI CHAT & LIVE VOICE DRAWER */}
      <OriAssistantDrawer
        open={oriOpen}
        onClose={() => setOriOpen(false)}
        appContext={appContextSnapshot}
        onExecuteActions={executeAiActions}
        showToast={showToast}
      />

      {/* MODALS */}
      <SyncHubModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        schedule={schedule}
        googleAssistantVoiceScript={googleAssistantVoiceScript}
        showToast={showToast}
      />

      <PWAInstallModal
        open={pwaModalOpen}
        onClose={() => setPwaModalOpen(false)}
        isIOS={isIOS}
        showToast={showToast}
      />
    </div>
  );
}
