import type { ScheduleBlock } from '../types/router';

export function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatMMSS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function playStudioChime(type: 'gold' | 'crimson' = 'gold'): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      type === 'crimson' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.6);
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export function hexToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const rgb = [0, 2, 4].map((i) => {
    const val = parseInt(clean.slice(i, i + 2), 16) / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function computeContrastRatio(hex1: string, hex2: string): string {
  const l1 = hexToLuminance(hex1);
  const l2 = hexToLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return ((lighter + 0.05) / (darker + 0.05)).toFixed(2);
}

export function copyTextSafe(text: string): void {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // Fallback ignored
  }
  document.body.removeChild(ta);
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildICSFileContent(schedule: ScheduleBlock[]): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const dateStamp = `${yyyy}${mm}${dd}`;

  const events = schedule.map((b) => {
    const [sh, sm] = b.start.split(':');
    const [eh, em] = b.end.split(':');
    let endDateStamp = dateStamp;
    if (parseMinutes(b.end) < parseMinutes(b.start)) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      endDateStamp = `${tomorrow.getFullYear()}${String(tomorrow.getMonth() + 1).padStart(2, '0')}${String(tomorrow.getDate()).padStart(2, '0')}`;
    }
    return [
      'BEGIN:VEVENT',
      `UID:oriental-${b.id}-${dateStamp}@orientalrouter.app`,
      `DTSTAMP:${dateStamp}T050000Z`,
      `DTSTART;TZID=Africa/Lagos:${dateStamp}T${sh}${sm}00`,
      `DTEND;TZID=Africa/Lagos:${endDateStamp}T${eh}${em}00`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${b.alarmLabel} (${b.role})`,
      `DESCRIPTION:${b.summary.replace(/\n/g, ' ')}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:START NOW: ${b.alarmLabel}`,
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT5M',
      'ACTION:DISPLAY',
      `DESCRIPTION:5-MIN WARNING: ${b.alarmLabel}`,
      'END:VALARM',
      'END:VEVENT',
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Oriental Executive Command Router//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Oriental Daily Command Router',
    'X-WR-TIMEZONE:Africa/Lagos',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildGoogleCalendarURL(block: ScheduleBlock): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const dateStr = `${yyyy}${mm}${dd}`;
  const [sh, sm] = block.start.split(':');
  const [eh, em] = block.end.split(':');
  let endDateStr = dateStr;
  if (parseMinutes(block.end) < parseMinutes(block.start)) {
    const tmr = new Date(now);
    tmr.setDate(tmr.getDate() + 1);
    endDateStr = `${tmr.getFullYear()}${String(tmr.getMonth() + 1).padStart(2, '0')}${String(tmr.getDate()).padStart(2, '0')}`;
  }
  const dates = `${dateStr}T${sh}${sm}00/${endDateStr}T${eh}${em}00`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${block.alarmLabel} — ${block.role}`,
    dates,
    details: `${block.summary}\n\nTasks:\n- ${block.subtasks.join('\n- ')}`,
    recur: 'RRULE:FREQ=DAILY',
    ctz: 'Africa/Lagos',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export const SW_SOURCE = `const CACHE_NAME = 'oriental-router-v2';
const ASSETS = ['./', './index.html'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request).catch(() => c)));
});`;
