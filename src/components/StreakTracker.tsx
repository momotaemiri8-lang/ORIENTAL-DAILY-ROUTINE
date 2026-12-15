import React, { useEffect, useMemo } from 'react';
import { Check, Flame, Target, Trophy } from 'lucide-react';
import type { ScheduleBlock, StreakDayRecord, StreakSummary } from '../types/router';

const STREAK_HISTORY_STORAGE_KEY = 'oriental_router_streak_history_v1';
const DAILY_STATE_PREFIX = 'oriental_router_';
const MIN_QUALIFYING_RATIO = 0.8;

interface StoredDayEntry {
  doneBlocks: number;
  totalBlocks: number;
}

interface StreakTrackerProps {
  todayKey: string;
  schedule: ScheduleBlock[];
  checkedBlocks: Record<string, boolean>;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const dt = new Date(`${dateKey}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function diffDays(earlierKey: string, laterKey: string): number {
  const a = Date.parse(`${earlierKey}T00:00:00Z`);
  const b = Date.parse(`${laterKey}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

function formatDayPillLabel(dateKey: string, todayKey: string): { weekday: string; dayNum: string; isToday: boolean } {
  const dt = new Date(`${dateKey}T00:00:00Z`);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    weekday: weekdays[dt.getUTCDay()],
    dayNum: String(dt.getUTCDate()),
    isToday: dateKey === todayKey,
  };
}

function isQualified(doneBlocks: number, totalBlocks: number): boolean {
  if (totalBlocks <= 0) return false;
  return doneBlocks / totalBlocks >= MIN_QUALIFYING_RATIO;
}

function loadCombinedHistory(
  todayKey: string,
  todayDoneBlocks: number,
  totalBlocks: number
): Record<string, StoredDayEntry> {
  const map: Record<string, StoredDayEntry> = {};

  try {
    const rawHistory = localStorage.getItem(STREAK_HISTORY_STORAGE_KEY);
    if (rawHistory) {
      const parsed = JSON.parse(rawHistory) as Record<string, StoredDayEntry>;
      Object.entries(parsed).forEach(([k, v]) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v.doneBlocks === 'number') {
          map[k] = {
            doneBlocks: Math.max(0, v.doneBlocks),
            totalBlocks: v.totalBlocks > 0 ? v.totalBlocks : totalBlocks,
          };
        }
      });
    }

    // Backfill from any individual oriental_router_YYYY-MM-DD entries
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(DAILY_STATE_PREFIX)) continue;
      const suffix = key.slice(DAILY_STATE_PREFIX.length);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(suffix)) continue;
      const rawDay = localStorage.getItem(key);
      if (!rawDay) continue;
      const parsedDay = JSON.parse(rawDay) as { checkedBlocks?: Record<string, boolean> };
      if (parsedDay && parsedDay.checkedBlocks) {
        const doneCount = Object.values(parsedDay.checkedBlocks).filter(Boolean).length;
        map[suffix] = {
          doneBlocks: doneCount,
          totalBlocks: map[suffix]?.totalBlocks || totalBlocks,
        };
      }
    }
  } catch {
    // Ignore malformed localStorage entries
  }

  // Always reflect live state for today
  map[todayKey] = {
    doneBlocks: todayDoneBlocks,
    totalBlocks,
  };

  return map;
}

function computeStreakSummary(
  todayKey: string,
  todayDoneBlocks: number,
  totalBlocks: number
): StreakSummary {
  const history = loadCombinedHistory(todayKey, todayDoneBlocks, totalBlocks);
  const requiredBlocks = Math.ceil(totalBlocks * MIN_QUALIFYING_RATIO);
  const todayQualified = isQualified(todayDoneBlocks, totalBlocks);
  const todayPct = totalBlocks > 0 ? Math.round((todayDoneBlocks / totalBlocks) * 100) : 0;

  // Compute current consecutive streak ending today (if today >= 80%) or yesterday (if today still in progress)
  let currentStreak = 0;
  let cursor = todayQualified ? todayKey : shiftDateKey(todayKey, -1);

  while (true) {
    const entry = history[cursor];
    if (!entry || !isQualified(entry.doneBlocks, entry.totalBlocks)) {
      break;
    }
    currentStreak++;
    cursor = shiftDateKey(cursor, -1);
  }

  // Compute best consecutive streak across all recorded days
  const sortedDates = Object.keys(history).sort();
  let bestStreak = 0;
  let running = 0;
  let prevQualifiedDate: string | null = null;

  for (const dateKey of sortedDates) {
    const entry = history[dateKey];
    if (isQualified(entry.doneBlocks, entry.totalBlocks)) {
      if (prevQualifiedDate && diffDays(prevQualifiedDate, dateKey) === 1) {
        running++;
      } else {
        running = 1;
      }
      prevQualifiedDate = dateKey;
      if (running > bestStreak) {
        bestStreak = running;
      }
    } else {
      running = 0;
      prevQualifiedDate = null;
    }
  }

  // Build trailing 7-day consistency strip (oldest -> today)
  const recentDays: StreakDayRecord[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateKey = shiftDateKey(todayKey, offset);
    const entry = history[dateKey];
    const done = entry ? entry.doneBlocks : 0;
    const total = entry ? entry.totalBlocks : totalBlocks;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    recentDays.push({
      dateKey,
      doneBlocks: done,
      totalBlocks: total,
      pct,
      qualified: isQualified(done, total),
    });
  }

  return {
    currentStreak,
    bestStreak,
    todayQualified,
    todayPct,
    todayDoneBlocks,
    totalBlocks,
    requiredBlocks,
    recentDays,
  };
}

export const StreakTracker: React.FC<StreakTrackerProps> = ({
  todayKey,
  schedule,
  checkedBlocks,
}) => {
  const totalBlocks = schedule.length;
  const todayDoneBlocks = useMemo(
    () => schedule.reduce((acc, block) => acc + (checkedBlocks[block.id] ? 1 : 0), 0),
    [schedule, checkedBlocks]
  );

  // Sync today's block completion into consolidated streak history
  useEffect(() => {
    try {
      const combined = loadCombinedHistory(todayKey, todayDoneBlocks, totalBlocks);
      localStorage.setItem(STREAK_HISTORY_STORAGE_KEY, JSON.stringify(combined));
    } catch {
      // Ignore storage quota errors
    }
  }, [todayKey, todayDoneBlocks, totalBlocks]);

  const summary = useMemo(
    () => computeStreakSummary(todayKey, todayDoneBlocks, totalBlocks),
    [todayKey, todayDoneBlocks, totalBlocks]
  );

  const remainingToQualify = Math.max(0, summary.requiredBlocks - summary.todayDoneBlocks);
  const blockPct = Math.min(100, summary.todayPct);

  return (
    <section
      aria-label="80% Daily Schedule Streak Tracker"
      className="reveal-section p-4 sm:p-5 rounded-2xl bg-carbon border border-zinc-800 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Streak Title & Status */}
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 transition ${
              summary.currentStreak > 0
                ? 'bg-gold/15 border-gold/60 text-gold-light'
                : 'bg-obsidian border-zinc-800 text-zinc-400'
            }`}
          >
            <Flame className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-gold font-bold">
                80%+ DAILY EXECUTION STREAK
              </span>
              {summary.todayQualified ? (
                <span className="px-2 py-0.5 rounded-md bg-gold/15 border border-gold/40 font-mono text-[10px] font-bold text-gold-light uppercase">
                  Today Locked ✓
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-crimson/15 border border-crimson/40 font-mono text-[10px] font-bold text-crimson-glow uppercase">
                  {remainingToQualify} {remainingToQualify === 1 ? 'Block' : 'Blocks'} To Lock
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {summary.todayQualified ? (
                <>
                  Omo, today own don lock! You don smash{' '}
                  <strong className="text-white">
                    {summary.todayDoneBlocks}/{summary.totalBlocks} blocks ({summary.todayPct}%)
                  </strong>
                  .
                </>
              ) : summary.currentStreak > 0 ? (
                <>
                  Streak still dey hot ({summary.currentStreak}{' '}
                  {summary.currentStreak === 1 ? 'day' : 'days'}) — clear{' '}
                  <strong className="text-white">
                    {remainingToQualify} more {remainingToQualify === 1 ? 'block' : 'blocks'}
                  </strong>{' '}
                  today to reach {summary.requiredBlocks}/{summary.totalBlocks} (80%+).
                </>
              ) : (
                <>
                  Complete at least{' '}
                  <strong className="text-white">
                    {summary.requiredBlocks}/{summary.totalBlocks} schedule blocks (80%)
                  </strong>{' '}
                  daily to build consecutive streak days.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right: Current & Best Streak Counters */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-obsidian border border-gold/40 flex items-center gap-2.5">
            <Flame
              className={`w-4 h-4 ${summary.currentStreak > 0 ? 'text-gold-light' : 'text-zinc-500'}`}
            />
            <div>
              <div className="font-mono text-[10px] uppercase text-zinc-400">Current Streak</div>
              <div className="font-display font-black text-base text-white leading-tight tabular-nums">
                {summary.currentStreak}{' '}
                <span className="text-[11px] font-mono font-semibold text-gold">
                  {summary.currentStreak === 1 ? 'DAY' : 'DAYS'}
                </span>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-obsidian border border-zinc-800 flex items-center gap-2.5">
            <Trophy
              className={`w-4 h-4 ${summary.bestStreak > 0 ? 'text-crimson-glow' : 'text-zinc-500'}`}
            />
            <div>
              <div className="font-mono text-[10px] uppercase text-zinc-400">Best Run</div>
              <div className="font-display font-black text-base text-white leading-tight tabular-nums">
                {summary.bestStreak}{' '}
                <span className="text-[11px] font-mono font-semibold text-zinc-400">
                  {summary.bestStreak === 1 ? 'DAY' : 'DAYS'}
                </span>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-obsidian border border-zinc-800 flex items-center gap-2.5">
            <Target className="w-4 h-4 text-gold" />
            <div>
              <div className="font-mono text-[10px] uppercase text-zinc-400">Today Blocks</div>
              <div className="font-display font-black text-base text-white leading-tight tabular-nums">
                {summary.todayDoneBlocks}/{summary.totalBlocks}{' '}
                <span className="text-[11px] font-mono font-semibold text-gold-light">
                  ({summary.todayPct}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 80% Qualification Bar + 7-Day Consistency Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-3 border-t border-zinc-800/80">
        {/* Today 80% Threshold Bar */}
        <div className="lg:col-span-5 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>TODAY BLOCK TARGET</span>
            <span className="text-gold-light font-bold">
              {summary.todayDoneBlocks} / {summary.requiredBlocks} MIN FOR 80%
            </span>
          </div>
          <div className="relative w-full h-2.5 rounded-full bg-obsidian border border-zinc-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                summary.todayQualified
                  ? 'bg-gradient-to-r from-gold-dark via-gold to-gold-light'
                  : 'bg-gradient-to-r from-crimson via-crimson-glow to-gold'
              }`}
              style={{ width: `${blockPct}%` }}
            />
            {/* 80% Gate Marker */}
            <div
              title="80% Daily Qualification Threshold"
              className="absolute top-0 bottom-0 w-0.5 bg-white/80"
              style={{ left: '80%' }}
            />
          </div>
        </div>

        {/* Trailing 7-Day History Strip */}
        <div className="lg:col-span-7 grid grid-cols-7 gap-1.5">
          {summary.recentDays.map((day) => {
            const label = formatDayPillLabel(day.dateKey, todayKey);
            return (
              <div
                key={day.dateKey}
                title={`${day.dateKey}: ${day.doneBlocks}/${day.totalBlocks} blocks (${day.pct}%)`}
                className={`p-2 rounded-xl border text-center transition ${
                  day.qualified
                    ? 'bg-gold/15 border-gold/60 text-gold-light'
                    : label.isToday && day.doneBlocks > 0
                      ? 'bg-crimson/15 border-crimson/50 text-white'
                      : 'bg-obsidian border-zinc-800/90 text-zinc-400'
                }`}
              >
                <div className="font-mono text-[9px] uppercase tracking-wider">
                  {label.isToday ? 'Today' : label.weekday}
                </div>
                <div className="mt-1 flex items-center justify-center h-5">
                  {day.qualified ? (
                    <span className="w-5 h-5 rounded-full bg-gold text-obsidian flex items-center justify-center">
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] font-bold tabular-nums">
                      {day.doneBlocks > 0 ? `${day.pct}%` : label.dayNum}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
