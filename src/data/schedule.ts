import type { DayRotation, ResearchPillar, ScheduleBlock } from '../types/router';

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DAILY_ROTATION: Record<string, DayRotation> = {
  Monday: {
    theme: 'WEEKLY RUNZ SETUP & GBEDU SEEDING',
    choreFocus: 'Change bedsheet, arrange studio desk wires sharp-sharp, empty dustbin',
    researchFocus: 'Map out weekly creative deliverables & study AI vocal flow prompts',
    musicFocus: 'Cook 3 fresh Conscious Afrobeat / Slow Afro-Rap beat ideas',
    designFocus: 'Set up master cover art grid & bold typography templates',
    contentFocus: 'Cut 2 vertical teaser reels & queue Monday evening drop',
    dailyPrayer: {
      reference: 'Proverbs 16:3',
      verse: 'Commit to the Lord whatever you do, and He will establish your plans.',
      prayerPoints: [
        'Thank Baba God for fresh breath, sound mind, and a brand-new week of open doors.',
        'Commit this week’s beats, designs, and content drops into God’s hands for divine favour.',
        'Ask for sharp focus and zero procrastination during every work block today.',
      ],
    },
  },
  Tuesday: {
    theme: 'PROPER CRAFT & GBEDU-VISUAL PAIRING',
    choreFocus: 'Vacuum studio rug, wipe monitors & MIDI gear, clear kitchen table',
    researchFocus: 'Study trending visualizers & lyric motion pacing for Naija Afro-fusion',
    musicFocus: 'Tighten verse flow, smooth transitions & clean sung entry (no talking intro)',
    designFocus: 'Cook single/EP cover art options & run WCAG contrast check',
    contentFocus: 'Edit behind-the-scenes studio gist reel & write catchy hook captions',
    dailyPrayer: {
      reference: 'Psalm 90:17',
      verse: 'May the favor of the Lord our God rest on us; establish the work of our hands for us—yes, establish the work of our hands.',
      prayerPoints: [
        'Bless Baba God for steady grace and strength over my body and studio craft.',
        'Pray for excellence and fresh inspiration in every melody, design layout, and research brief.',
        'Ask for protection over my home, Molly, and peace of mind throughout today.',
      ],
    },
  },
  Wednesday: {
    theme: 'MID-WEEK STUDIO GRIND & POLISH',
    choreFocus: 'Run quick washing machine load, wash kitchen sink & arrange food bowls',
    researchFocus: 'Deep tutorial on stem separation, clean reverb & -14 LUFS loudness',
    musicFocus: 'Balance bass for mono speakers & bounce clean stems for top 2 jams',
    designFocus: 'Build 1080×1920 vertical motion canvas & IG promo carousel',
    contentFocus: 'Drop mid-week visualizer snippet & reply fans for comments',
    dailyPrayer: {
      reference: 'Isaiah 40:31',
      verse: 'But those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint.',
      prayerPoints: [
        'Thank God for carrying me through the first half of the week without breaking down.',
        'Pray for renewed energy and mid-week ginger so I no go tire for afternoon studio work.',
        'Ask for divine connections and right ears to hear my music and see my visual art.',
      ],
    },
  },
  Thursday: {
    theme: 'SOUND COHESION & BRAND PACKAGING',
    choreFocus: 'Dust shelves, pack hard drives & cables neat, sweep balcony & front door',
    researchFocus: 'Check Audiomack/YouTube tags, distribution metadata & retention gist',
    musicFocus: 'Check track-to-track transitions so your EP/album flow like butter',
    designFocus: 'Verify brand colors (#050505 / #D4AF37) & export 3000×3000 masters',
    contentFocus: 'Build audiogram promo visuals & line up Friday release materials',
    dailyPrayer: {
      reference: 'Colossians 3:23',
      verse: 'Whatever you do, work at it with all your heart, as working for the Lord, not for human masters.',
      prayerPoints: [
        'Give thanks to Baba God for clarity of vision and steady creative growth.',
        'Pray for discipline to finish strong and package every file with zero sloppiness.',
        'Ask God to shield my spirit from comparison, anxiety, and negative energy.',
      ],
    },
  },
  Friday: {
    theme: 'FRIDAY RELEASE DROP & HEAVY VISUALS',
    choreFocus: 'Clean bathroom & kitchen well-well, restock sachet/bottle water & groceries',
    researchFocus: 'Study sharp 2-second visual hooks & high-contrast thumbnail designs',
    musicFocus: 'Final loudness check (-14 LUFS) & save backup WAV/MP3 masters',
    designFocus: 'Finish release banner, YouTube thumbnail & streaming canvas art',
    contentFocus: 'Drop flagship Friday release across YouTube, Audiomack, IG & X',
    dailyPrayer: {
      reference: 'Deuteronomy 28:12',
      verse: 'The Lord will open the heavens, the storehouse of his bounty, to send rain on your land in season and to bless all the work of your hands.',
      prayerPoints: [
        'Thank Baba God for bringing Friday safely and crowning this week’s hustle.',
        'Pray over today’s release drops—let them reach the right audience and open financial doors.',
        'Ask for wisdom to manage success, rest well, and stay humble.',
      ],
    },
  },
  Saturday: {
    theme: 'EXPERIMENTAL LAB & FREESTYLE VIBES',
    choreFocus: 'Deep-clean sitting room, wash Molly plates/bedding, open window for fresh air',
    researchFocus: 'Test experimental AI sound blending & fresh graphic layout styles',
    musicFocus: 'Freestyle vocal session & experimental talking-drum / percussion vibes',
    designFocus: 'Design bold poster art & kinetic typography experiments',
    contentFocus: 'Post raw studio work-in-progress clip & run community poll',
    dailyPrayer: {
      reference: 'Exodus 31:3',
      verse: 'And I have filled him with the Spirit of God, with wisdom, with understanding, with knowledge and with all kinds of skills.',
      prayerPoints: [
        'Thank Baba God for the gift of creativity, rhythm, and visual imagination.',
        'Pray for bold breakthroughs as I experiment with new sounds and poster concepts today.',
        'Ask for joy, peace, and refreshment for both body and mind this weekend.',
      ],
    },
  },
  Sunday: {
    theme: 'CHILL RESET, ARCHIVE & NEXT-WEEK LOCK',
    choreFocus: 'Full bachelor pad reset, prep small food & arrange Monday gym gear',
    researchFocus: 'Check weekly stats, save research notes & pick next week tutorials',
    musicFocus: 'Arrange studio folders neat, tag best AI beats & update reference playlist',
    designFocus: 'Tidy Figma/Photoshop layers & archive exported artwork',
    contentFocus: 'Schedule Monday morning teaser & lock Top 3 priorities for Monday',
    dailyPrayer: {
      reference: 'Psalm 23:1-3',
      verse: 'The Lord is my shepherd, I lack nothing. He makes me lie down in green pastures, He leads me beside quiet waters, He refreshes my soul.',
      prayerPoints: [
        'Worship and thank Baba God for His faithfulness from Monday till Sunday.',
        'Ask for deep soul rest, mental reset, and clear direction for the incoming week.',
        'Pray for provision, good health, and divine favour over every plan locked for Monday.',
      ],
    },
  },
};

export function buildDailySchedule(dayName: string): ScheduleBlock[] {
  const rot = DAILY_ROTATION[dayName] || DAILY_ROTATION.Tuesday;
  return [
    {
      id: 'block-1',
      start: '06:00',
      end: '06:10',
      durationLabel: '10m',
      category: 'morning',
      phase: 'Morning Prayer',
      role: 'Talk to Baba God First',
      alarmLabel: '06:00 — Baba God Time (10m)',
      summary:
        'Spend 10 focused minutes reading today’s Bible verse and praying through your morning prayer points before touching notifications.',
      plugin: 'prayer',
      subtasks: [
        `Read Today's Word (${rot.dailyPrayer.reference}) & meditate quietly for 3 mins`,
        'Pray through today’s 3 prayer points & lock spiritual intention (7 mins)',
      ],
    },
    {
      id: 'block-2',
      start: '06:10',
      end: '06:25',
      durationLabel: '15m',
      category: 'morning',
      phase: 'Molly Waka',
      role: 'Carry Molly Waka',
      alarmLabel: '06:10 — Walk Molly (15m)',
      summary:
        'Carry Molly go outside for sharp 15-minute morning waka, change her drinking water, and drop her morning chow.',
      plugin: 'molly',
      subtasks: [
        'Brisk 15-minute outdoor waka with Molly',
        'Change water bowl, serve morning food & wipe her paws',
      ],
    },
    {
      id: 'block-3',
      start: '06:25',
      end: '07:15',
      durationLabel: '50m',
      category: 'morning',
      phase: 'Morning Chores',
      role: 'Arrange Yard',
      alarmLabel: '06:25 — Arrange Yard & Clean',
      summary:
        'Arrange bedroom and sitting room, pack nylon/trash, wash small clothes if needed, and wipe studio table clean.',
      plugin: 'chores',
      subtasks: [
        rot.choreFocus,
        'Wipe workstation desk & clear clutter before iron workout',
      ],
    },
    {
      id: 'block-4',
      start: '07:15',
      end: '08:00',
      durationLabel: '45m',
      category: 'morning',
      phase: 'Iron Workout',
      role: 'Body Ginger & Strength',
      alarmLabel: '07:15 — Iron Workout Time',
      summary:
        'Knock 200 Dumbbell Weight Lifts (4×50 sets) plus random 10–20 Press-ups and 10–20 Pull-ups, then enter sharp bath.',
      plugin: 'workout',
      subtasks: [
        'Complete 200 Dumbbell Weight Lifts inside 4 sets of 50 reps',
        'Knock random Press-up (10–20) & Pull-up (10–20) sets + quick shower',
      ],
    },
    {
      id: 'block-5',
      start: '08:00',
      end: '08:45',
      durationLabel: '45m',
      category: 'morning',
      phase: 'Morning Chow',
      role: 'Breakfast & Reset',
      alarmLabel: '08:00 — Breakfast & Hydration',
      summary:
        'Cook and chop better protein breakfast without staring at work screen. Wash plate sharp-sharp so kitchen go clean.',
      plugin: 'breakfast',
      subtasks: [
        'Cook & chop protein-rich breakfast screen-free',
        'Wash plates immediately & refill water bottle for Work Block 1',
      ],
    },
    {
      id: 'block-6',
      start: '08:45',
      end: '11:45',
      durationLabel: '3h',
      category: 'work',
      phase: 'Work Block 1',
      role: 'Deep Research & Skill Lab',
      alarmLabel: '08:45 — Block 1: Research & Tutorials',
      summary:
        'Divide morning brain power into 90m deep research and 90m hands-on tutorial practice to upgrade your craft.',
      plugin: 'research',
      subtasks: [
        `First 90m Deep Research: ${rot.researchFocus}`,
        'Second 90m Tutorial Lab: Practice audio, design, or editing skill & jot notes',
      ],
    },
    {
      id: 'block-7',
      start: '11:45',
      end: '12:45',
      durationLabel: '1h',
      category: 'break',
      phase: 'Break 1',
      role: 'Cool Body & Rest Eye',
      alarmLabel: '11:45 — Break 1 (1 Hour)',
      summary:
        'Comot from desk completely. Stretch body, drink water, chop light snack, rest eye—no open project file.',
      plugin: 'break1',
      subtasks: [
        'Close all browser tabs & rest eye from monitor glare',
        'Drink water, stretch shoulder/back & open studio DAW for last 5 mins',
      ],
    },
    {
      id: 'block-8',
      start: '12:45',
      end: '15:45',
      durationLabel: '3h',
      category: 'work',
      phase: 'Work Block 2',
      role: 'Visual Music Artist (Gbedu Studio)',
      alarmLabel: '12:45 — Block 2: Gbedu Studio',
      summary:
        'AI-assisted music production, slow-flow vocal delivery, smooth beat arrangement, -14 LUFS mastering, and visual pairing.',
      plugin: 'music',
      subtasks: [
        rot.musicFocus,
        'Confirm clean sung entry (zero talking intro) & -14 LUFS loudness',
      ],
    },
    {
      id: 'block-9',
      start: '15:45',
      end: '16:45',
      durationLabel: '1h',
      category: 'break',
      phase: 'Break 2',
      role: 'Afternoon Chow & Ear Rest',
      alarmLabel: '15:45 — Break 2 (1 Hour)',
      summary:
        'Cook and chop proper afternoon food, give your ears rest from studio speakers, and clear kitchen sharp-sharp.',
      plugin: 'break2',
      subtasks: [
        'Cook & enjoy main afternoon meal far from studio monitors',
        'Clear kitchen sink & open Graphic Design workspace for last 5 mins',
      ],
    },
    {
      id: 'block-10',
      start: '16:45',
      end: '19:15',
      durationLabel: '2h 30m',
      category: 'work',
      phase: 'Work Block 3',
      role: 'Graphic Designer & Contrast Lab',
      alarmLabel: '16:45 — Block 3: Design Craft',
      summary:
        'Heavy visual design sprint for cover art, layouts, crisp typography hierarchy, WCAG contrast check, and clean exports.',
      plugin: 'design',
      subtasks: [
        rot.designFocus,
        'Run WCAG contrast check & export crisp high-res PNG/JPG masters',
      ],
    },
    {
      id: 'block-11',
      start: '19:15',
      end: '20:15',
      durationLabel: '1h',
      category: 'break',
      phase: 'Break 3',
      role: 'Evening Breeze & Molly Waka',
      alarmLabel: '19:15 — Break 3 (1 Hour)',
      summary:
        'Full 1-hour cool-down from screen and heavy thinking—carry Molly waka small, chop light evening food, reset brain.',
      plugin: 'break3',
      subtasks: [
        'Quick evening waka with Molly & light evening refreshment',
        'Screen-free cool down before final Content Creator push',
      ],
    },
    {
      id: 'block-12',
      start: '20:15',
      end: '22:00',
      durationLabel: '1h 45m',
      category: 'work',
      phase: 'Work Block 4',
      role: 'Content Creator & Drop Zone',
      alarmLabel: '20:15 — Block 4: Content Drop',
      summary:
        'Cut sharp vertical clips, package promo visuals, schedule multi-platform posts, and lock tomorrow Top 3 priorities.',
      plugin: 'content',
      subtasks: [
        rot.contentFocus,
        'Check 9:16 safe-zone captions & lock Tomorrow Top 3 Priorities',
      ],
    },
    {
      id: 'block-13',
      start: '22:00',
      end: '06:00',
      durationLabel: '8h',
      category: 'sleep',
      phase: 'Sleep & Recharge',
      role: 'Off Light & Recharge Battery',
      alarmLabel: '22:00 — Hard Stop & Sleep',
      summary:
        'Shut down all work apps 10:00 PM sharp, put phone for Do Not Disturb, off light, protect 8 hours solid sleep.',
      plugin: 'sleep',
      subtasks: [
        'Hard stop all work apps at 22:00 & arrange Molly leash + gym gear',
        'Put Do Not Disturb & off light for 8h sleep before 06:00 Prayer',
      ],
    },
  ];
}

export const RESEARCH_PILLARS: Record<string, ResearchPillar> = {
  music: {
    label: 'AI Visual Music Artist',
    researchPrompt:
      'Study vocal flow, Afro-soul chord progressions & AI prompt tags wey go cancel spoken intro.',
    tutorialDrill:
      '90m Drill: Cook 2 smooth 8-bar stem transitions & test dynamic EQ / -14 LUFS limiter chain.',
  },
  design: {
    label: 'Graphic Designer',
    researchPrompt:
      'Study editorial Swiss grid typography, minimalist album cover & gold/obsidian contrast ratios.',
    tutorialDrill:
      '90m Drill: Rebuild high-contrast 3000×3000 cover layout with studio lighting & grain texture.',
  },
  content: {
    label: 'Content Creator',
    researchPrompt:
      'Audit sweet 15–30s music visualizer hooks, retention curves & cross-platform caption pacing.',
    tutorialDrill:
      '90m Drill: Build reusable 9:16 kinetic lyric template with clean safe-zone guides.',
  },
  researcher: {
    label: 'Deep Researcher',
    researchPrompt:
      'Gather cultural gist, sound history & listener psychology inside clean Markdown briefs.',
    tutorialDrill:
      '90m Drill: Practice sharp research synthesis & build reusable 5-point concept outline.',
  },
};
