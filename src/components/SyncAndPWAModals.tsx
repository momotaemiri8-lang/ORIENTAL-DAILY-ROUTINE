import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ScheduleBlock } from '../types/router';
import {
  buildICSFileContent,
  copyTextSafe,
  downloadFile,
  SW_SOURCE,
} from '../utils/routerHelpers';

interface SyncHubModalProps {
  open: boolean;
  onClose: () => void;
  schedule: ScheduleBlock[];
  googleAssistantVoiceScript: string;
  showToast: (msg: string) => void;
}

export const SyncHubModal: React.FC<SyncHubModalProps> = ({
  open,
  onClose,
  schedule,
  googleAssistantVoiceScript,
  showToast,
}) => {
  if (!open) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-carbon border border-gold/50 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h2 className="font-display font-black text-base sm:text-lg text-white uppercase">
            ANDROID &amp; IOS <span className="text-gold">ALARM + CALENDAR</span> SYNC HUB
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-charcoal text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 text-xs text-zinc-300 leading-relaxed max-h-[70vh] overflow-y-auto pr-1">
          {/* 1. Universal .ics */}
          <div className="p-3.5 rounded-xl bg-obsidian border border-zinc-800 space-y-2">
            <div className="font-mono text-gold font-bold uppercase">
              1. Universal Recurring .ICS Calendar (iPhone, iPad, Android &amp; Mac)
            </div>
            <p>
              Downloads an RFC-5545 calendar file containing all 13 daily blocks (
              <code className="text-gold-light">RRULE:FREQ=DAILY</code>) with automatic{' '}
              <strong>0-minute start alerts</strong> and{' '}
              <strong>5-minute advance transition warnings</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                downloadFile(
                  'Oriental_Daily_Alarms.ics',
                  buildICSFileContent(schedule),
                  'text/calendar;charset=utf-8'
                );
                showToast('Downloaded Oriental_Daily_Alarms.ics');
              }}
              className="px-3 py-1.5 rounded-lg bg-gold hover:bg-gold-light text-obsidian font-mono font-bold transition"
            >
              Download Oriental_Daily_Alarms.ics
            </button>
          </div>

          {/* 2. Android Clock & Google Assistant Bulk Voice Script */}
          <div className="p-3.5 rounded-xl bg-obsidian border border-zinc-800 space-y-2">
            <div className="font-mono text-crimson-glow font-bold uppercase">
              2. Android Clock / Google Assistant &amp; Alarmy Export
            </div>
            <p>
              Use Google Assistant voice commands to create all daily alarms in seconds, or download
              the structured JSON schedule for automation apps (Tasker / MacroDroid):
            </p>
            <pre className="p-2.5 rounded-lg bg-carbon border border-zinc-800 font-mono text-[10px] text-zinc-300 overflow-x-auto">
              {googleAssistantVoiceScript}
            </pre>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  copyTextSafe(googleAssistantVoiceScript);
                  showToast('Copied Google Assistant voice commands!');
                }}
                className="px-3 py-1.5 rounded-lg bg-crimson hover:bg-crimson-glow text-white font-mono font-bold transition"
              >
                Copy Voice Commands
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadFile(
                    'Oriental_Android_Alarms.json',
                    JSON.stringify(schedule, null, 2),
                    'application/json'
                  );
                  showToast('Downloaded Oriental_Android_Alarms.json');
                }}
                className="px-3 py-1.5 rounded-lg bg-charcoal border border-zinc-700 text-white font-mono font-bold transition"
              >
                Download .JSON Pack
              </button>
            </div>
          </div>

          {/* 3. iOS Clock & Apple Shortcuts Recipe */}
          <div className="p-3.5 rounded-xl bg-obsidian border border-zinc-800 space-y-1.5">
            <div className="font-mono text-gold font-bold uppercase">
              3. iOS Clock &amp; Apple Shortcuts Lock-Screen Automation
            </div>
            <p>
              On iPhone: Open <strong>Oriental_Daily_Alarms.ics</strong> → tap{' '}
              <strong>Add All</strong> in Apple Calendar so iOS delivers native Lock Screen banners
              &amp; chimes at 06:00, 06:10, 06:25, 07:15, 08:00, 08:45, 11:45, 12:45, 15:45, 16:45,
              19:15, 20:15, and 22:00 daily.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PWAInstallModalProps {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  showToast: (msg: string) => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  open,
  onClose,
  isIOS,
  showToast,
}) => {
  if (!open) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-carbon border border-gold/50 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h2 className="font-display font-black text-base sm:text-lg text-white uppercase">
            INSTALL <span className="text-gold">ORIENTAL ROUTER</span> APP
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-charcoal text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 text-xs text-zinc-300 leading-relaxed">
          {isIOS && (
            <div className="p-3 rounded-xl bg-gold/10 border border-gold/50">
              <div className="font-mono text-gold-light font-bold uppercase mb-1">
                Detected iOS Safari
              </div>
              <p>
                Tap the <strong>Share</strong> icon in Safari&apos;s toolbar, scroll down, and
                choose <strong>Add to Home Screen</strong>.
              </p>
            </div>
          )}
          <div className="p-3 rounded-xl bg-obsidian border border-zinc-800">
            <div className="font-mono text-gold font-bold uppercase mb-1">
              Chrome / Edge / Android
            </div>
            <p>
              Open in an HTTPS browser tab and click <strong>Install App</strong> in the top bar or
              the <strong>Install icon</strong> in the browser address bar.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-obsidian border border-zinc-800">
            <div className="font-mono text-gold font-bold uppercase mb-1">
              Safari (iPhone / iPad / Mac)
            </div>
            <p>
              Tap <strong>Share → Add to Home Screen</strong> (or <em>Add to Dock</em> on macOS) for
              full-screen standalone mode.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-obsidian border border-zinc-800 space-y-2">
            <div className="font-mono text-crimson-glow font-bold uppercase">
              Standalone Hosting Bundle
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const manifest = {
                    id: '/',
                    name: 'ORIENTAL // EXECUTIVE COMMAND ROUTER',
                    short_name: 'Oriental Cmd',
                    start_url: '/',
                    scope: '/',
                    display: 'standalone',
                    background_color: '#050505',
                    theme_color: '#050505',
                    icons: [
                      {
                        src: '/pwa-192x192.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'any',
                      },
                      {
                        src: '/pwa-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                      },
                      {
                        src: '/pwa-maskable-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                      },
                    ],
                  };
                  downloadFile(
                    'manifest.webmanifest',
                    JSON.stringify(manifest, null, 2),
                    'application/manifest+json'
                  );
                  showToast('Downloaded manifest.webmanifest');
                }}
                className="px-3 py-1.5 rounded-lg bg-gold text-obsidian font-mono font-bold"
              >
                manifest.webmanifest
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadFile('sw.js', SW_SOURCE, 'application/javascript');
                  showToast('Downloaded sw.js');
                }}
                className="px-3 py-1.5 rounded-lg bg-charcoal border border-zinc-700 text-white font-mono font-bold"
              >
                sw.js
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-carbon border border-gold/60 px-3 py-2 font-mono text-xs font-medium text-gold-light shadow-xl">
      <span className="h-2 w-2 rounded-full bg-crimson animate-pulse" />
      Offline Mode — Cached routine active.
    </div>
  );
};
