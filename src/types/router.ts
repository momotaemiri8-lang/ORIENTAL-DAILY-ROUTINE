export type BlockCategory = 'morning' | 'work' | 'break' | 'sleep';

export type PluginType =
  | 'prayer'
  | 'molly'
  | 'chores'
  | 'workout'
  | 'breakfast'
  | 'research'
  | 'break1'
  | 'music'
  | 'break2'
  | 'design'
  | 'break3'
  | 'content'
  | 'sleep';

export interface ScheduleBlock {
  id: string;
  start: string;
  end: string;
  durationLabel: string;
  category: BlockCategory;
  phase: string;
  role: string;
  alarmLabel: string;
  summary: string;
  plugin: PluginType;
  subtasks: string[];
}

export interface DailyPrayer {
  reference: string;
  verse: string;
  prayerPoints: string[];
}

export interface DayRotation {
  theme: string;
  choreFocus: string;
  researchFocus: string;
  musicFocus: string;
  designFocus: string;
  contentFocus: string;
  dailyPrayer: DailyPrayer;
}

export interface ResearchPillar {
  label: string;
  researchPrompt: string;
  tutorialDrill: string;
}

export interface WorkoutState {
  sets: boolean[];
  pushupTarget: number;
  pullupTarget: number;
  pushupsDone: boolean;
  pullupsDone: boolean;
}

export interface ResearchState {
  pillar: string;
  notes: string;
}

export interface MusicState {
  genre: string;
  bpm: number;
  key: string;
  noSpokenIntro: boolean;
  qcLufs: boolean;
  qcVocal: boolean;
  qcMono: boolean;
  qcVisual: boolean;
  lyrics: string;
}

export interface DesignState {
  bgHex: string;
  fgHex: string;
  specCover: boolean;
  specStory: boolean;
  specRealism: boolean;
}

export interface ContentState {
  hook2s: boolean;
  safeMargin: boolean;
  audioSync: boolean;
  platforms: string[];
  top3: string[];
}

export interface AppState {
  checkedBlocks: Record<string, boolean>;
  checkedSubtasks: Record<string, boolean>;
  prayerPointsDone?: Record<string, boolean>;
  prayerNote: string;
  mollyLeash: boolean;
  mollyWater: boolean;
  mollyFed: boolean;
  mollyPaws: boolean;
  choreBed: boolean;
  choreDesk: boolean;
  choreKitchen: boolean;
  choreTrash: boolean;
  hydrationGlasses: number;
  kitchenClean: boolean;
  b1Eyes?: boolean;
  b1Desk?: boolean;
  b2Ears?: boolean;
  b2Kitchen?: boolean;
  b3Molly?: boolean;
  b3Light?: boolean;
  slLeash?: boolean;
  slGear?: boolean;
  slDnd?: boolean;
  workout: WorkoutState;
  research: ResearchState;
  music: MusicState;
  design: DesignState;
  content: ContentState;
  [key: string]: unknown;
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type ChatMode = 'fast' | 'general' | 'deep';

export interface AppActionCall {
  name: string;
  args: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modeUsed?: ChatMode;
  modelUsed?: string;
  actions?: AppActionCall[];
  isVoice?: boolean;
}

export interface AppContextSnapshot {
  selectedDay: string;
  activeBlockId: string;
  activeBlockLabel: string;
  remainingMMSS: string;
  completionPct: number;
  doneBlocks: number;
  totalBlocks: number;
  workHoursLogged: number;
  workoutLifts: number;
  pushupTarget: number;
  pullupTarget: number;
  hydrationGlasses: number;
  musicBpm: number;
  musicKey: string;
  musicGenre: string;
  top3Priorities: string[];
}
