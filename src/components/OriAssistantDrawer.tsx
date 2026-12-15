import React, { useEffect, useRef, useState } from 'react';
import type {
  AppActionCall,
  AppContextSnapshot,
  ChatMessage,
  ChatMode,
} from '../types/router';

interface OriAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  appContext: AppContextSnapshot;
  onExecuteActions: (actions: AppActionCall[]) => string[];
  showToast: (msg: string) => void;
}

const STORAGE_KEY = 'oriental_ori_chat_history_v1';

const QUICK_PROMPTS = [
  'How far Ori, wetin dey run now?',
  'Log my 4×50 dumbbell set 1',
  'Roll random press-up & pull-up',
  'Set gbedu studio to 98 BPM C Minor',
  'Add +250ml water for breakfast',
  'Lock Priority #1: Finish EP cover art',
];

const VOICE_PRESETS = [
  { id: 'Fola', label: 'Fola (Naija Warm)' },
  { id: 'Zephyr', label: 'Zephyr (Crisp Studio)' },
  { id: 'Puck', label: 'Puck (Sharp Hype)' },
  { id: 'Kore', label: 'Kore (Calm Boss)' },
  { id: 'Fenrir', label: 'Fenrir (Deep Bass)' },
];

function float32ToPcmBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export const OriAssistantDrawer: React.FC<OriAssistantDrawerProps> = ({
  open,
  onClose,
  appContext,
  onExecuteActions,
  showToast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [
      {
        id: 'welcome-1',
        role: 'model',
        text: 'How far boss! Na me Ori, your personal Lagos Command Paddy. Tell me make I mark any block done, roll your press-up/pull-up target, set gbedu BPM, or yarn live with mic anytime!',
        timestamp: new Date().toTimeString().slice(0, 5),
        modeUsed: 'general',
      },
    ];
  });

  const [input, setInput] = useState('');
  const [mode, setMode] = useState<ChatMode>('general');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Live API Voice States
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceConnecting, setVoiceConnecting] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Fola');
  const [liveStatusText, setLiveStatusText] = useState('Mic ready for Live Yarn');
  const [liveDraftInput, setLiveDraftInput] = useState('');
  const [liveDraftOutput, setLiveDraftOutput] = useState('');

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const onExecuteActionsRef = useRef(onExecuteActions);
  onExecuteActionsRef.current = onExecuteActions;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const liveInBufferRef = useRef('');
  const liveOutBufferRef = useRef('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-50)));
    } catch {
      // Ignore storage error
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, liveDraftInput, liveDraftOutput]);

  // Keep live voice session updated when dashboard telemetry changes
  useEffect(() => {
    if (voiceActive && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'context', appContext }));
    }
  }, [appContext, voiceActive]);

  const stopLiveVoice = () => {
    setVoiceActive(false);
    setVoiceConnecting(false);
    setLiveStatusText('Live Yarn closed');

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Ignore
      }
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
    setLiveDraftInput('');
    setLiveDraftOutput('');
    liveInBufferRef.current = '';
    liveOutBufferRef.current = '';
  };

  useEffect(() => {
    return () => {
      stopLiveVoice();
    };
  }, []);

  const playPcm24kChunk = (base64: string) => {
    const outCtx = outputAudioCtxRef.current;
    if (!outCtx) return;

    const float32 = base64PcmToFloat32(base64);
    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(new Float32Array(float32), 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const startTime = Math.max(outCtx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const startLiveVoice = async () => {
    if (voiceActive || voiceConnecting) {
      stopLiveVoice();
      return;
    }
    setErrorMsg('');
    setVoiceConnecting(true);
    setLiveStatusText('Connecting to gemini-4-live...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${wsProto}//${window.location.host}/api/live?voice=${encodeURIComponent(selectedVoice)}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        setLiveStatusText('Arming Naija Voice Studio...');
        ws.send(JSON.stringify({ type: 'context', appContext }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data as string) as {
            type: string;
            data?: string;
            text?: string;
            message?: string;
            calls?: AppActionCall[];
          };

          if (payload.type === 'ready') {
            setVoiceConnecting(false);
            setVoiceActive(true);
            setLiveStatusText(`Live Yarn Active (${selectedVoice}) — Yarn now boss!`);

            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (ws.readyState !== WebSocket.OPEN) return;
              const pcmBase64 = float32ToPcmBase64(e.inputBuffer.getChannelData(0));
              ws.send(JSON.stringify({ type: 'audio', data: pcmBase64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          } else if (payload.type === 'audio' && payload.data) {
            playPcm24kChunk(payload.data);
          } else if (payload.type === 'interrupted') {
            activeSourcesRef.current.forEach((s) => {
              try {
                s.stop();
              } catch {
                // Ignore
              }
            });
            activeSourcesRef.current = [];
            nextStartTimeRef.current = 0;
          } else if (payload.type === 'inputTranscript' && payload.text) {
            liveInBufferRef.current += payload.text;
            setLiveDraftInput(liveInBufferRef.current);
          } else if (payload.type === 'outputTranscript' && payload.text) {
            liveOutBufferRef.current += payload.text;
            setLiveDraftOutput(liveOutBufferRef.current);
          } else if (payload.type === 'turnComplete') {
            const userSpoken = liveInBufferRef.current.trim();
            const modelSpoken = liveOutBufferRef.current.trim();
            const nowStr = new Date().toTimeString().slice(0, 5);
            const additions: ChatMessage[] = [];
            if (userSpoken) {
              additions.push({
                id: `voice-u-${Date.now()}`,
                role: 'user',
                text: userSpoken,
                timestamp: nowStr,
                isVoice: true,
              });
            }
            if (modelSpoken) {
              additions.push({
                id: `voice-m-${Date.now() + 1}`,
                role: 'model',
                text: modelSpoken,
                timestamp: nowStr,
                modelUsed: 'gemini-4-live',
                isVoice: true,
              });
            }
            if (additions.length > 0) {
              setMessages((prev) => [...prev, ...additions]);
            }
            liveInBufferRef.current = '';
            liveOutBufferRef.current = '';
            setLiveDraftInput('');
            setLiveDraftOutput('');
          } else if (payload.type === 'toolCalls' && payload.calls) {
            const summaries = onExecuteActionsRef.current(payload.calls);
            if (summaries.length > 0) {
              showToastRef.current(`Ori Live: ${summaries.join(' • ')}`);
            }
          } else if (payload.type === 'error') {
            setErrorMsg(payload.message || 'Live Voice error happen.');
            stopLiveVoice();
          } else if (payload.type === 'closed') {
            stopLiveVoice();
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setErrorMsg('Live Voice WebSocket no gree connect. Check mic permission or server.');
        stopLiveVoice();
      };

      ws.onclose = () => {
        stopLiveVoice();
      };
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Mic access fail: ${err.message}`
          : 'Abeg allow microphone access make we yarn live.'
      );
      stopLiveVoice();
    }
  };

  const handleSend = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || loading) return;

    setErrorMsg('');
    if (!customText) setInput('');

    // If Live Voice session is active and user types, send directly into Live stream too
    if (voiceActive && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'text', text: textToSend }));
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          text: textToSend,
          timestamp: new Date().toTimeString().slice(0, 5),
        },
      ]);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toTimeString().slice(0, 5),
    };

    const historySnapshot = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historySnapshot,
          mode,
          appContext,
        }),
      });

      const data = (await resp.json()) as {
        reply?: string;
        actions?: AppActionCall[];
        modelUsed?: string;
        error?: string;
      };

      if (!resp.ok || data.error) {
        setErrorMsg(data.error || `Server return error (${resp.status}).`);
        setLoading(false);
        return;
      }

      const actions = data.actions ?? [];
      if (actions.length > 0) {
        const summaries = onExecuteActions(actions);
        if (summaries.length > 0) {
          showToast(`Ori: ${summaries[0]}`);
        }
      }

      const botMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply || 'Sharp-sharp boss, I don run am!',
        timestamp: new Date().toTimeString().slice(0, 5),
        modeUsed: mode,
        modelUsed: data.modelUsed,
        actions,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Network shake small — check server connection boss.'
      );
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'model',
        text: 'Fresh slate boss! Wetin we dey tackle next inside your daily runz?',
        timestamp: new Date().toTimeString().slice(0, 5),
        modeUsed: mode,
      },
    ]);
    setErrorMsg('');
  };

  if (!open) return null;

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end"
    >
      <aside className="w-full max-w-lg bg-carbon border-l border-gold/40 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-zinc-800 bg-obsidian flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gold/15 border border-gold flex items-center justify-center shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-crimson live-crimson-beacon" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-black text-sm text-white uppercase truncate">
                ORI <span className="text-gold">//</span> NAIJA COMMAND PADDY
              </h2>
              <p className="font-mono text-[10px] text-zinc-400 truncate">
                Live Interactive Gemini Assistant • {appContext.activeBlockLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={clearHistory}
              title="Clear Chat History"
              className="px-2 py-1.5 rounded-lg bg-charcoal hover:bg-zinc-800 border border-zinc-700 font-mono text-[10px] text-zinc-300"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-charcoal hover:bg-zinc-800 text-zinc-300 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Model Brain Selector + Live Voice Control Bar */}
        <div className="p-3 bg-obsidian/70 border-b border-zinc-800 space-y-2.5">
          {/* 3 Thinking/Speed Modes */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setMode('fast')}
              className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold border transition text-center ${
                mode === 'fast'
                  ? 'bg-gold text-obsidian border-gold'
                  : 'bg-charcoal border-zinc-800 text-zinc-300 hover:border-gold/50'
              }`}
            >
              ⚡ Sharp-Sharp
              <span className="block text-[9px] font-normal opacity-80">3.5 Flash Lite</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('general')}
              className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold border transition text-center ${
                mode === 'general'
                  ? 'bg-gold text-obsidian border-gold'
                  : 'bg-charcoal border-zinc-800 text-zinc-300 hover:border-gold/50'
              }`}
            >
              🧠 Correct Gist
              <span className="block text-[9px] font-normal opacity-80">4 Hydrogen</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('deep')}
              className={`px-2 py-1.5 rounded-lg font-mono text-[10px] font-bold border transition text-center ${
                mode === 'deep'
                  ? 'bg-crimson text-white border-crimson'
                  : 'bg-charcoal border-zinc-800 text-zinc-300 hover:border-crimson/50'
              }`}
            >
              🔥 Deep Matter
              <span className="block text-[9px] font-normal opacity-80">4 Hydrogen High</span>
            </button>
          </div>

          {/* Live API Voice Strip (gemini-4-live) */}
          <div className="p-2.5 rounded-xl bg-carbon border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <select
                value={selectedVoice}
                disabled={voiceActive || voiceConnecting}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="bg-obsidian border border-zinc-700 rounded-lg px-2 py-1 font-mono text-[10px] text-gold-light outline-none disabled:opacity-60"
              >
                {VOICE_PRESETS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[10px] text-zinc-400 truncate">
                {liveStatusText}
              </span>
            </div>

            <button
              type="button"
              onClick={startLiveVoice}
              className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-bold flex items-center gap-1.5 transition shrink-0 ${
                voiceActive
                  ? 'bg-crimson hover:bg-crimson-glow text-white'
                  : voiceConnecting
                    ? 'bg-gold/40 text-obsidian cursor-wait'
                    : 'bg-gold hover:bg-gold-light text-obsidian'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  voiceActive ? 'bg-white animate-ping' : 'bg-obsidian'
                }`}
              />
              {voiceActive
                ? 'End Live Yarn'
                : voiceConnecting
                  ? 'Connecting...'
                  : '🎙️ Live Voice (4-Live)'}
            </button>
          </div>
        </div>

        {/* Scrollable Conversation Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-architectural-grid">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 font-mono text-[10px] text-zinc-400">
                  <span className={isUser ? 'text-gold-light font-bold' : 'text-crimson-glow font-bold'}>
                    {isUser ? 'OGA ORIENTAL' : 'ORI (PADDY)'}
                  </span>
                  <span>• {msg.timestamp}</span>
                  {msg.isVoice && (
                    <span className="px-1.5 py-0.2 rounded bg-crimson/20 text-crimson-glow">
                      VOICE
                    </span>
                  )}
                  {msg.modelUsed && !isUser && (
                    <span className="px-1.5 py-0.2 rounded bg-charcoal border border-zinc-800 text-zinc-400">
                      {msg.modelUsed}
                    </span>
                  )}
                </div>

                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-gold text-obsidian font-medium rounded-tr-sm'
                      : 'bg-obsidian border border-zinc-800 text-zinc-100 rounded-tl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 max-w-[88%]">
                    {msg.actions.map((act, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-gold/15 border border-gold/40 font-mono text-[10px] text-gold-light"
                      >
                        ⚡ {act.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Live Voice Streaming Transcripts */}
          {liveDraftInput && (
            <div className="flex flex-col items-end">
              <span className="font-mono text-[10px] text-gold-light mb-1">OGA (SPEAKING...)</span>
              <div className="max-w-[88%] rounded-2xl px-3.5 py-2 text-xs bg-gold/25 border border-gold/50 text-white italic">
                {liveDraftInput}
              </div>
            </div>
          )}
          {liveDraftOutput && (
            <div className="flex flex-col items-start">
              <span className="font-mono text-[10px] text-crimson-glow mb-1">ORI (SPEAKING...)</span>
              <div className="max-w-[88%] rounded-2xl px-3.5 py-2 text-xs bg-obsidian border border-crimson/50 text-zinc-200 italic">
                {liveDraftOutput}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex items-start">
              <div className="px-3.5 py-2.5 rounded-2xl bg-obsidian border border-zinc-800 font-mono text-xs text-gold-light flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gold animate-ping" />
                Ori dey run am sharp-sharp...
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-crimson/15 border border-crimson/50 font-mono text-xs text-crimson-glow">
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Quick Pidgin Prompts + Input Composer */}
        <div className="p-3 border-t border-zinc-800 bg-obsidian space-y-2.5">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="shrink-0 px-2.5 py-1 rounded-lg bg-charcoal hover:bg-zinc-800 border border-zinc-800 hover:border-gold/50 font-mono text-[10px] text-zinc-300 hover:text-gold-light transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                voiceActive
                  ? 'Type message or just yarn for mic...'
                  : 'Yarn with Ori (e.g. "Mark Prayer done", "Roll pushups")...'
              }
              className="flex-1 bg-carbon border border-zinc-800 focus:border-gold rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-zinc-500 outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-light disabled:opacity-40 text-obsidian font-display font-bold text-xs transition shrink-0"
            >
              Send
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
