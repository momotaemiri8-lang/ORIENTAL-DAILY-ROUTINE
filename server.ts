import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared Gemini client for text/chat/function-calling
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API (gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface AppContextSnapshot {
  selectedDay?: string;
  activeBlockId?: string;
  activeBlockLabel?: string;
  remainingMMSS?: string;
  completionPct?: number;
  doneBlocks?: number;
  totalBlocks?: number;
  workHoursLogged?: number;
  workoutLifts?: number;
  pushupTarget?: number;
  pullupTarget?: number;
  hydrationGlasses?: number;
  musicBpm?: number;
  musicKey?: string;
  musicGenre?: string;
  top3Priorities?: string[];
}

function buildPidginSystemInstruction(ctx?: AppContextSnapshot): string {
  const liveSnapshot = ctx
    ? `
LIVE APP TELEMETRY RIGHT NOW:
- Selected Day Rotation: ${ctx.selectedDay ?? 'Today'}
- Active Window: ${ctx.activeBlockLabel ?? 'N/A'} (${ctx.activeBlockId ?? 'block-1'}) | Time Left: ${ctx.remainingMMSS ?? 'N/A'}
- Today Runz Score: ${ctx.completionPct ?? 0}% (${ctx.doneBlocks ?? 0}/${ctx.totalBlocks ?? 13} blocks done)
- Deep Work Logged: ${ctx.workHoursLogged ?? 0}h / 10.25h
- Iron Workout Progress: ${ctx.workoutLifts ?? 0}/200 Dumbbell Lifts | Push-up Target: ${ctx.pushupTarget ?? 15} | Pull-up Target: ${ctx.pullupTarget ?? 12}
- Hydration: ${ctx.hydrationGlasses ?? 0}/8 glasses (${(ctx.hydrationGlasses ?? 0) * 250}ml)
- Gbedu Studio Settings: ${ctx.musicGenre ?? 'Conscious Afrobeat'} @ ${ctx.musicBpm ?? 94} BPM in ${ctx.musicKey ?? 'F Minor'}
- Tomorrow Top 3: ${(ctx.top3Priorities ?? []).filter(Boolean).join(' | ') || 'Not locked yet'}
`.trim()
    : '';

  return `You be "Ori", Oga Oriental Personal Executive Command Paddy inside di ORIENTAL // NAIJA COMMAND ROUTER web app.
Oriental na multi-talented Visual Music Artist, Graphic Designer, Content Creator & Deep Researcher based for WAT (West Africa Time).

HOW YOU DEY TALK (HUMAN NIGERIAN PIDGIN ENGLISH STYLE):
- Talk naturally like smart, loyal, street-wise Lagos studio paddy & executive chief of staff. Mix authentic Nigerian Pidgin English and relatable Naija studio/hustle terms ("How far boss!", "No dulling!", "Sharp-sharp", "Gbedu", "Runz", "Scatter ground", "Waka", "Chop", "E choke!", "Correct!", "Abeg", "Baba God", "Omo", "Lock in", "Wire am").
- Be warm, conversational, witty, and practical—never robotic or stiff. Keep answers concise and punchy unless Oriental ask for deep breakdown or full lyrics/strategy.
- Never invent fake progress; always rely on di LIVE APP TELEMETRY below and call your interactive tools whenever Oriental ask you to change anything inside di app!

ORIENTAL DAILY SCHEDULE (06:00 AM - 10:00 PM WAT):
- block-1 (06:00-06:10): Morning Prayer (10m) — Daily Bible Verse & 3 Prayer Points (Talk to Baba God first)
- block-2 (06:10-06:25): Walk Molly (15m) — Carry Molly waka 15m & give am water/food
- block-3 (06:25-07:15): Morning Chores (50m) — Scatter & Arrange Yard
- block-4 (07:15-08:00): Physical Exercise — 4x50 Dumbbell Iron Lifts (200 total) + Random 10-20 Push-ups & Pull-ups
- block-5 (08:00-08:45): Breakfast & Hydration — Screen-free chop & 8 glasses water
- block-6 (08:45-11:45): Work Block 1 (3h) — Deep Research & Tutorial Lab (90m/90m)
- block-7 (11:45-12:45): Break 1 (1h) — Cool Body & Rest Eye
- block-8 (12:45-15:45): Work Block 2 (3h) — Visual Music Artist / Gbedu Studio (-14 LUFS, clean sung entry, no spoken intro)
- block-9 (15:45-16:45): Break 2 (1h) — Afternoon Chow & Studio Ear Rest
- block-10 (16:45-19:15): Work Block 3 (2h 30m) — Graphic Designer & WCAG Contrast Lab
- block-11 (19:15-20:15): Break 3 (1h) — Evening Breeze & Molly Waka
- block-12 (20:15-22:00): Work Block 4 (1h 45m) — Content Creator (9:16 Reels & Lock Tomorrow Top 3)
- block-13 (22:00-06:00): Sleep & Recovery — Off Light & Recharge Battery

INTERACTIVE TOOL USAGE:
When Oriental ask you to mark task done, toggle dumbbell set, roll random push-up/pull-up, add water, update BPM/key/genre/lyrics, change design lab colors, save prayer/research notes, lock Tomorrow Top 3, switch weekday, scroll to block, or ring studio chime—CALL THE TOOL immediately and confirm am for Pidgin!

${liveSnapshot}`;
}

const appToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'toggle_block_status',
    description:
      'Mark any daily schedule block (block-1 through block-13) as completed or not completed.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        blockId: {
          type: Type.STRING,
          description: 'The schedule block ID from block-1 to block-13.',
        },
        completed: {
          type: Type.BOOLEAN,
          description: 'True to mark the block done, false to unmark it.',
        },
      },
      required: ['blockId', 'completed'],
    },
  },
  {
    name: 'switch_day_rotation',
    description: 'Switch the active weekday rotation tab in the dashboard.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        day: {
          type: Type.STRING,
          description: 'One of Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday.',
        },
      },
      required: ['day'],
    },
  },
  {
    name: 'update_workout_progress',
    description:
      'Control the Block 4 workout tracker: toggle one of the 4x50 dumbbell sets, roll random 10-20 push-ups or pull-ups, or mark push-ups/pull-ups done.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description:
            'Action to take: toggle_set, roll_pushups, roll_pullups, mark_pushups_done, mark_pullups_done.',
        },
        setNumber: {
          type: Type.INTEGER,
          description: 'Required when action is toggle_set: 1, 2, 3, or 4.',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'log_hydration_glass',
    description: 'Log +1 glass (250ml) of water or reset daily hydration count in Breakfast tracker.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        reset: {
          type: Type.BOOLEAN,
          description: 'If true, resets glasses to 0; otherwise adds 1 glass (+250ml).',
        },
      },
    },
  },
  {
    name: 'set_music_studio_config',
    description:
      'Update AI Music Studio Console (Block 8) settings: BPM, musical key, genre, sung entry toggle, or append lyric/prompt ideas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bpm: { type: Type.INTEGER, description: 'Tempo between 60 and 180 BPM.' },
        key: { type: Type.STRING, description: 'Musical key e.g. F Minor, C Minor, A Minor.' },
        genre: {
          type: Type.STRING,
          description:
            'Genre option: Conscious Afrobeat / Slow Afro-Rap, Retro-Soul / Afro-Fusion, Highlife-Infused Ambient Soul, or Cinematic Afro-Minimalist.',
        },
        noSpokenIntro: {
          type: Type.BOOLEAN,
          description: 'True to enforce immediate sung vocal entry with zero spoken intro.',
        },
        appendLyrics: {
          type: Type.STRING,
          description: 'Text to set or append into the lyrics & arrangement scratchpad.',
        },
      },
    },
  },
  {
    name: 'set_design_lab_colors',
    description: 'Update canvas background and typography ink hex colors in Block 10 Design Contrast Lab.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bgHex: { type: Type.STRING, description: 'Hex color like #050505.' },
        fgHex: { type: Type.STRING, description: 'Hex color like #D4AF37.' },
      },
    },
  },
  {
    name: 'save_note_or_priority',
    description:
      'Save text into Prayer Intention Vault (prayer), Research Scratchpad (research), or lock one of Tomorrow Top 3 Priorities (priority1, priority2, priority3).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description: 'Target field: prayer, research, priority1, priority2, or priority3.',
        },
        text: {
          type: Type.STRING,
          description: 'Content to save.',
        },
      },
      required: ['target', 'text'],
    },
  },
  {
    name: 'scroll_to_block',
    description:
      'Smoothly scroll the user viewport to a specific block or section in the app (block-1..block-13, sync-hub, top-overview).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetId: {
          type: Type.STRING,
          description: 'Section or block ID like block-4, block-8, block-12, sync-hub, top-overview.',
        },
      },
      required: ['targetId'],
    },
  },
  {
    name: 'play_studio_chime',
    description: 'Play a studio notification chime (gold or crimson) and show an in-app toast alert.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tone: { type: Type.STRING, description: 'gold or crimson.' },
        toast: { type: Type.STRING, description: 'Short Pidgin alert text to display.' },
      },
    },
  },
];

function extractReadableGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Abeg check your Gemini API key inside Settings > Secrets panel — key no valid or permission no dey.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Quota don full small (429). Wait small make e cool down or switch go Sharp-Sharp (Flash Lite) mode.',
    };
  }
  if (raw.includes('404') || raw.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Model no gree respond (404): ${raw}`,
    };
  }
  return {
    status: 500,
    message: raw || 'Network scatter small while talking to Gemini. Try again boss!',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/chat', async (req, res) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'GEMINI_API_KEY never set yet. Abeg configure am inside Settings > Secrets panel.',
      });
      return;
    }

    const { message, history = [], mode = 'general', appContext } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
      mode?: 'fast' | 'general' | 'deep';
      appContext?: AppContextSnapshot;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message no fit empty boss.' });
      return;
    }

    let model = 'gemini-4-hydrogen';
    let thinkingLevel: ThinkingLevel = ThinkingLevel.MEDIUM;

    if (mode === 'fast') {
      model = 'gemini-3.5-flash-lite';
      thinkingLevel = ThinkingLevel.MINIMAL;
    } else if (mode === 'deep') {
      model = 'gemini-4-hydrogen';
      thinkingLevel = ThinkingLevel.HIGH;
    } else {
      model = 'gemini-4-hydrogen';
      thinkingLevel = ThinkingLevel.MEDIUM;
    }

    const contents: Content[] = [
      ...history
        .filter((h) => h && typeof h.text === 'string' && h.text.trim().length > 0)
        .slice(-24)
        .map((h) => ({
          role: h.role === 'model' ? 'model' : 'user',
          parts: [{ text: h.text }],
        })),
      { role: 'user', parts: [{ text: message.trim() }] },
    ];

    const systemInstruction = buildPidginSystemInstruction(appContext);

    try {
      const response1 = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
          tools: [{ functionDeclarations: appToolDeclarations }],
        },
      });

      const functionCalls = response1.functionCalls ?? [];
      const actions = functionCalls.map((fc) => ({
        name: fc.name ?? '',
        args: (fc.args ?? {}) as Record<string, unknown>,
      }));

      let replyText = (response1.text ?? '').trim();

      // If Gemini requested UI actions, send tool confirmations back for a natural Pidgin summary
      const firstCandidateContent = response1.candidates?.[0]?.content;
      if (functionCalls.length > 0 && firstCandidateContent) {
        const toolResponseParts = functionCalls.map((fc) => ({
          functionResponse: {
            id: fc.id,
            name: fc.name ?? '',
            response: {
              ok: true,
              executedOnDashboard: true,
              appliedArgs: fc.args ?? {},
            },
          },
        }));

        const response2 = await ai.models.generateContent({
          model,
          contents: [
            ...contents,
            firstCandidateContent,
            { role: 'user', parts: toolResponseParts },
          ],
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel },
            tools: [{ functionDeclarations: appToolDeclarations }],
          },
        });

        replyText = (response2.text ?? replyText).trim();
      }

      if (!replyText && actions.length > 0) {
        replyText = 'Sharp-sharp boss! I don wire di update inside your dashboard now.';
      }

      res.json({
        reply: replyText,
        actions,
        modelUsed: model,
        modeUsed: mode,
      });
    } catch (err) {
      const parsed = extractReadableGeminiError(err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  // Real-time Gemini Live API WebSocket Bridge (/api/live)
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'GEMINI_API_KEY never set inside Settings > Secrets panel.',
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url ?? '/api/live', `http://${req.headers.host ?? 'localhost'}`);
    const voiceName = reqUrl.searchParams.get('voice') || 'Fola';

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: appToolDeclarations }],
          systemInstruction:
            buildPidginSystemInstruction() +
            '\nSpeak clearly in warm, expressive Nigerian Pidgin English like a real Lagos studio partner. Keep spoken turns natural, crisp, and interactive.',
        },
        callbacks: {
          onopen: () => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'ready', voiceName }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (isClosed || clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data,
                  })
                );
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }

            const calls = message.toolCall?.functionCalls ?? [];
            if (calls.length > 0) {
              clientWs.send(
                JSON.stringify({
                  type: 'toolCalls',
                  calls: calls.map((c) => ({
                    name: c.name ?? '',
                    args: c.args ?? {},
                  })),
                })
              );
              session?.sendToolResponse({
                functionResponses: calls.map((c) => ({
                  id: c.id,
                  name: c.name ?? '',
                  response: { ok: true, applied: c.args ?? {} },
                })),
              });
            }
          },
          onerror: (err) => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message:
                    err instanceof Error ? err.message : 'Live voice connection scatter small.',
                })
              );
            }
          },
          onclose: () => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
            }
          },
        },
      });
    } catch (err) {
      const parsed = extractReadableGeminiError(err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', message: parsed.message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          appContext?: AppContextSnapshot;
        };
        if (msg.type === 'audio' && msg.data) {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && msg.text) {
          session.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === 'context' && msg.appContext) {
          session.sendContextUpdate({
            systemInstruction:
              buildPidginSystemInstruction(msg.appContext) +
              '\nSpeak clearly in warm, expressive Nigerian Pidgin English like a real Lagos studio partner.',
          });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ORIENTAL // NAIJA COMMAND ROUTER running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
