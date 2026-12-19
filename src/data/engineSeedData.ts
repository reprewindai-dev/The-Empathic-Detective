import type {
  AutonomousOutputPackage,
  CycleLogEntry,
  EngineGenome,
  RsiMutationRecord,
  RuntimeConfig,
  TelemetrySnapshot,
} from '../types/engine';

export const INITIAL_GENOME: EngineGenome = {
  version: 'v1.0',
  generation: 0,
  updatedAt: '2026-12-08T08:00:00.000Z',
  formatWeights: {
    miniDocumentary: 40,
    psychologyMinute: 30,
    youDecide: 15,
    crowdSolve: 15,
  },
  hookWeights: {
    psychologicalQuestion: 40,
    moralContrast: 35,
    caseMystery: 25,
  },
  ethicalThreshold: 5,
  dailyShortsTarget: 2,
  weeklyAnchorTarget: 1,
  podcastTargetMin: 10,
  targetShortDurationSec: 55,
  shortsPerEpisode: 4,
  promptDirectives: [
    'Explore the mind behind the mystery, never the gore behind the headline.',
    'Produce one 8–12m audio-first podcast anchor and condense it into serialized 45–60s video parts.',
    'End every serialized part with a clean psychological cliffhanger that bridges to the next part and full podcast.',
    'Protect victim dignity, anonymize tangential individuals, and explain behavior without excusing harm.',
  ],
};

export const INITIAL_RUNTIME_CONFIG: RuntimeConfig = {
  provider: 'gemini-cloud',
  geminiModel: 'gemini-3.1-flash-lite',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen2.5:3b',
  cycleIntervalHours: 24,
  autoMutateOnDeficit: true,
  autoLoopActive: false,
  companionGame: {
    enabled: true,
    title: 'The Empathic Detective (Google Labs Pillowfort)',
    playUrl: 'https://labs.google.com/pillowfort/g/0ccd3e29-23ec-4918-bb86-e52182a1d53a',
    remixUrl: 'https://labs.google.com/pillowfort/title/0ccd3e29-23ec-4918-bb86-e52182a1d53a',
    ctaLine: 'Think you can spot the behavioral signals? Play or remix The Empathic Detective:',
  },
};

export const INITIAL_TELEMETRY: TelemetrySnapshot[] = [
  {
    cycleNumber: 1,
    recordedAt: '2026-12-06T20:00:00.000Z',
    watchTimePct: 58,
    ctrPct: 4.3,
    returningViewerPct: 16,
    commentRatePct: 5.2,
    subConversionPct: 0.8,
    views24h: 2840,
    shortRetentionSec: 39,
    seriesCompletionPct: 28,
    source: 'cohort-test',
  },
  {
    cycleNumber: 2,
    recordedAt: '2026-12-07T20:00:00.000Z',
    watchTimePct: 63,
    ctrPct: 5.1,
    returningViewerPct: 19,
    commentRatePct: 6.4,
    subConversionPct: 1.1,
    views24h: 4920,
    shortRetentionSec: 41,
    seriesCompletionPct: 31,
    source: 'cohort-test',
  },
];

export const INITIAL_OUTPUT_QUEUE: AutonomousOutputPackage[] = [
  {
    id: 'pkg-seed-002',
    cycleNumber: 2,
    genomeVersion: 'v1.0',
    createdAt: '2026-12-07T16:12:00.000Z',
    seasonNumber: 1,
    episodeNumber: 2,
    seriesArcTitle: 'Season 1 · The Architecture of Trust',
    podcastDurationMin: 10,
    targetShortDurationSec: 55,
    format: 'Mini-Documentary',
    title: 'Why Sharp People Fall for Warmth: The Psychology of Affinity Deception',
    altTitles: [
      'The Halo of Shared Identity: How Trust Becomes a Weapon',
      'Inside Affinity Fraud: Why Intelligence Does Not Immunize Against Urgency',
    ],
    psychologicalMechanism: 'In-Group Affinity Heuristic & Manufactured Time Compression',
    hookArchetype: 'Psychological Question',
    thumbnailBrief:
      'Muted warm tungsten table lamp beside an open linen ledger; high-contrast readable serif title "Why Warmth Works"; zero crime-scene graphics.',
    movements: {
      emotionalHook:
        'Why do financially literate, deeply empathetic people become the prime targets of long-con deception—not because they lack judgment, but because they value community trust?',
      psychologicalDiscovery:
        'When a perpetrator arrives through a shared social circle, cognitive defense shifts from verification mode to relational reciprocity. Pairing shared identity with subtle time pressure suppresses prefrontal risk appraisal—explaining the dynamic without blaming victims.',
      ethicalReflection:
        'Public mockery of fraud victims reinforces silence and protects repeat offenders. Normalizing calm third-party verification turns transparency into a shared community standard.',
      humanTruth:
        'In documented recovery networks, survivors who speak openly dismantle the isolation schemes depend on—proving empathy paired with boundaries is resilience, not vulnerability.',
    },
    podcastDialogue: [
      {
        speaker: 'Marcus',
        line: 'Welcome back to The Empathic Detective. <breath> Today we are opening Episode Two of Season One—looking at a pattern that catches almost everyone off guard: why financially sharp, deeply caring people are often the first targets of long-con deception.',
      },
      {
        speaker: 'Elena',
        line: '|mhm| And that is the myth we need to dismantle right away. People hear about affinity fraud and assume the target must have been careless. In reality, behavioral data points in the exact opposite direction.',
      },
      {
        speaker: 'Marcus',
        line: 'Walk us through what actually shifts in the brain when someone arrives through a trusted circle—a neighborhood group, a professional association, or a family friend.',
      },
      {
        speaker: 'Elena',
        line: 'It is called the in-group affinity heuristic. When an offer comes from a stranger, your prefrontal cortex runs normal verification checks. When it comes wrapped in shared community warmth, your brain switches from auditing risk to protecting the relationship.',
      },
      {
        speaker: 'Marcus',
        line: '|yeah| And manipulators rarely stop at warmth alone. They pair that shared identity with a quiet clock—a private deadline before Friday.',
      },
      {
        speaker: 'Elena',
        line: 'Exactly. Manufactured time compression narrows attention so asking for an independent review feels socially rude. <breath> And here is the ethical piece: when society mocks victims afterward, shame keeps them silent—which literally protects the perpetrator for the next town.',
      },
      {
        speaker: 'Marcus',
        line: 'So the healthiest takeaway is not cynicism—it is turning verification into a calm, boring default. "I always sleep on commitments for 24 hours." Honest people never push back on a pause.',
      },
      {
        speaker: 'Elena',
        line: 'Empathy paired with clear boundaries is resilience, not vulnerability. If you discovered us from our four-part short series, thank you for sitting with the full breakdown today.',
      },
    ],
    shortFormDerivatives: [
      'Part 1/4: Why intelligence does not protect against in-group warmth.',
      'Part 2/4: The 24-hour urgency trap that shuts down skeptical thinking.',
      'Part 3/4: Why shame keeps affinity schemes invisible for years.',
      'Part 4/4: Three calm phrases that verify anyone without breaking trust.',
    ],
    serializedShorts: [
      {
        partNumber: 1,
        totalParts: 4,
        partCode: 'S01·E02·P1/4',
        title: 'Why Smart People Get Targeted First',
        targetDurationSec: 55,
        captionHeadline: 'TRUST IS NOT NAIVETY',
        spokenScript:
          'Why do financially literate, thoughtful people get targeted by long-con schemes more often than cynical strangers? Behavioral research points to a quiet cognitive shortcut called the in-group affinity heuristic. When someone arrives through your own community, your brain stops auditing facts and starts protecting the relationship. That is not a character flaw—it is the exact social wiring that makes communities work. But manipulators know one second lever that turns warmth into silence.',
        cliffhangerBridge: 'In Part 2, we unpack the 24-hour urgency rule that overrides logic—or listen to the full 10-minute podcast.',
      },
      {
        partNumber: 2,
        totalParts: 4,
        partCode: 'S01·E02·P2/4',
        title: 'The 24-Hour Urgency Trap',
        targetDurationSec: 55,
        captionHeadline: 'MANUFACTURED URGENCY',
        spokenScript:
          'Once shared identity lowers your guard, the second stage almost always introduces a quiet clock. A private deadline before Friday. A favor that must stay between friends. Cognitive studies show time compression narrows attention away from independent verification toward avoiding social awkwardness. The moment someone discourages a calm overnight pause, the pressure itself is the signal.',
        cliffhangerBridge: 'Part 3 reveals why public mockery actually protects repeat offenders—full breakdown in the Episode 2 podcast.',
      },
      {
        partNumber: 3,
        totalParts: 4,
        partCode: 'S01·E02·P3/4',
        title: 'How Shame Protects Repeat Deception',
        targetDurationSec: 55,
        captionHeadline: 'THE SILENCE SHIELD',
        spokenScript:
          'When headlines ridicule people who were deceived, they accidentally build the exact shield perpetrators rely on: embarrassment. Victims stay quiet to avoid judgment, leaving the same script free to move to the next community. Reframing deception around behavioral mechanisms—not personal gullibility—removes the shame that keeps patterns hidden.',
        cliffhangerBridge: 'In the Part 4 finale, learn three calm verification phrases you can use with anyone.',
      },
      {
        partNumber: 4,
        totalParts: 4,
        partCode: 'S01·E02·P4/4',
        title: 'Three Calm Verification Boundaries',
        targetDurationSec: 55,
        captionHeadline: 'EMPATHY WITH BOUNDARIES',
        spokenScript:
          'You do not have to become cynical to stay protected. Behavioral prevention specialists recommend treating verification as a boring habit, not an accusation. Saying "I always sleep on commitments for 24 hours" or "I run paperwork past an outside pair of eyes" filters out pressure instantly. Honest people welcome transparency; only manufactured urgency resists a pause.',
        cliffhangerBridge: 'Hear the full 10-minute Episode 2 podcast on The Empathic Detective—Season 1 continues tomorrow.',
      },
    ],
    midStoryQuestion:
      'Pause here: If a respected member of your own circle asked you to act quietly before Friday, what exact question would you ask first?',
    pinnedQuestion:
      'Where is the line between healthy openness and necessary verification in tight-knit communities?',
    sources: [
      {
        title: 'FINRA Foundation — Behavioral Patterns in Affinity Fraud',
        uri: 'https://www.finrafoundation.org/',
      },
    ],
    ethicsVerdict: {
      privacyProtection: true,
      factualResponsibility: true,
      victimDignity: true,
      emotionalResponsibility: true,
      transparency: true,
      passed: true,
      notes: 'All 5 ethical gates passed automatically; no identifying victim details or graphic depictions present.',
    },
    queueStatus: 'Queued for Publish',
    runtimeUsed: 'gemini-3.1-flash-lite',
  },
  {
    id: 'pkg-seed-001',
    cycleNumber: 1,
    genomeVersion: 'v1.0',
    createdAt: '2026-12-06T16:05:00.000Z',
    seasonNumber: 1,
    episodeNumber: 1,
    seriesArcTitle: 'Season 1 · The Architecture of Trust',
    podcastDurationMin: 9,
    targetShortDurationSec: 55,
    format: 'Interactive You Decide',
    title: 'You Decide: Four Silent Witnesses and the Corridor Effect',
    altTitles: [
      'Would You Step In? The Hidden Math of Bystander Freeze',
      'Why Ambiguity—Not Apathy—Freezes a Crowded Room',
    ],
    psychologicalMechanism: 'Pluralistic Ignorance & Diffusion of Responsibility',
    hookArchetype: 'Moral Contrast',
    thumbnailBrief:
      'Rain-lit quiet hallway doorway with cool slate shadow and single warm corridor lamp; bold clean serif caption "What Would You Do?".',
    movements: {
      emotionalHook:
        'Almost everyone believes they would intervene immediately in an uncertain crisis. Yet controlled experiments show adding just four calm bystanders cuts intervention in half.',
      psychologicalDiscovery:
        'Under social ambiguity, humans scan nearby faces to calibrate threat. Because everyone suppresses visible panic, each observer misreads the room as safe—creating pluralistic ignorance.',
      ethicalReflection:
        'Prevention research replaces post-event blame with direct delegation: pointing to one person and assigning one clear action breaks diffusion in seconds.',
      humanTruth:
        'Courage in uncertain moments rarely looks cinematic; it usually begins with one steady voice checking whether someone is safe.',
    },
    podcastDialogue: [
      {
        speaker: 'Marcus',
        line: 'Welcome to Season One, Episode One of The Empathic Detective. <breath> Picture a quiet hallway after hours—heated voices behind a half-open door, and three colleagues standing beside you staring straight at their phones.',
      },
      {
        speaker: 'Elena',
        line: '|yeah| Almost every listener pictures themselves knocking immediately. Yet decades of controlled social psychology experiments show adding just four calm bystanders cuts intervention in half.',
      },
      {
        speaker: 'Marcus',
        line: 'Why does a bigger room create more silence? Most people assume it is apathy or selfishness.',
      },
      {
        speaker: 'Elena',
        line: 'It is actually ambiguity. Under uncertainty, humans scan nearby faces to decide whether something is truly an emergency. Because everyone hides panic to avoid looking foolish, the entire group accidentally signals that everything is fine—that is pluralistic ignorance.',
      },
      {
        speaker: 'Marcus',
        line: 'And the good news from intervention research is that breaking that freeze takes about five seconds—not heroics, just specific delegation.',
      },
      {
        speaker: 'Elena',
        line: '|mhm| Pointing to one person and giving one concrete task—"You in the blue jacket, call front desk now while I knock"—dissolves diffusion of responsibility instantly. Courage usually starts with one calm voice breaking ambiguity.',
      },
    ],
    shortFormDerivatives: [
      'Part 1/3: Why four calm strangers make an emergency look harmless.',
      'Part 2/3: The silent room test—what would you do behind the corridor door?',
      'Part 3/3: The 5-second delegation trick that breaks bystander freeze.',
    ],
    serializedShorts: [
      {
        partNumber: 1,
        totalParts: 3,
        partCode: 'S01·E01·P1/3',
        title: 'Why Four Calm Strangers Freeze a Room',
        targetDurationSec: 55,
        captionHeadline: 'AMBIGUITY, NOT APATHY',
        spokenScript:
          'Almost everyone believes they would step in during a crisis. Yet classic behavioral studies show adding just four calm bystanders cuts action in half. Why? Not because people are cold—because when a situation is ambiguous, we scan other faces for clues. Everyone looks calm to avoid overreacting, so the whole room misreads danger as normal.',
        cliffhangerBridge: 'In Part 2, step into the corridor scenario yourself—what would you decide?',
      },
      {
        partNumber: 2,
        totalParts: 3,
        partCode: 'S01·E01·P2/3',
        title: 'You Decide: The Half-Open Corridor Door',
        targetDurationSec: 55,
        captionHeadline: 'WHAT WOULD YOU DO?',
        spokenScript:
          'Picture a quiet hallway after hours. Behind a half-open office door, voices turn sharp and distressed. Three colleagues beside you stare at their phones, waiting for someone else to move. You have ten seconds: do you knock calmly, assign one colleague to alert security, or keep walking? Drop your answer before Part 3 breaks down what works best.',
        cliffhangerBridge: 'Part 3 reveals the 5-second behavioral reset that ends group freeze immediately.',
      },
      {
        partNumber: 3,
        totalParts: 3,
        partCode: 'S01·E01·P3/3',
        title: 'The 5-Second Delegation Reset',
        targetDurationSec: 55,
        captionHeadline: 'NAME ONE ACTION',
        spokenScript:
          'Bystander research shows shouting "Somebody help!" keeps responsibility scattered across everyone. The fix takes five seconds: make eye contact with one specific person and assign one concrete task—"You in the blue jacket, call front desk now while I check if they are okay." Clarity dissolves social hesitation instantly.',
        cliffhangerBridge: 'Listen to the full 9-minute Episode 1 podcast for the full Darley & Latané breakdown.',
      },
    ],
    midStoryQuestion:
      'You hear a heated argument behind a half-open door while three colleagues look down. Do you knock, assign a coworker to call security, or wait?',
    pinnedQuestion:
      'Have you ever been in a room where everyone hesitated until one person broke the silence? What changed?',
    sources: [
      {
        title: 'American Psychological Association — Bystander Intervention & Social Cues',
        uri: 'https://www.apa.org/',
      },
    ],
    ethicsVerdict: {
      privacyProtection: true,
      factualResponsibility: true,
      victimDignity: true,
      emotionalResponsibility: true,
      transparency: true,
      passed: true,
      notes: 'Composite behavioral scenario grounded in Darley & Latané literature; passes all 5 ethical criteria.',
    },
    queueStatus: 'Published',
    runtimeUsed: 'gemini-3.1-flash-lite',
  },
];

export const INITIAL_MUTATION_LEDGER: RsiMutationRecord[] = [];

export const INITIAL_CYCLE_LOGS: CycleLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '2026-12-07T16:12:00.000Z',
    cycleNumber: 2,
    stage: 'package',
    level: 'success',
    message: 'Cycle #2 completed: Generated S01·E02 (10m podcast anchor + 4 serialized 55s Shorts) under Genome v1.0.',
  },
  {
    id: 'log-2',
    timestamp: '2026-12-07T20:00:00.000Z',
    cycleNumber: 2,
    stage: 'telemetry',
    level: 'warn',
    message: 'Telemetry check: Avg Short retention 41s vs 55s target (75%) and series return 31% vs 35% — ready for RSI condensation tuning.',
  },
];
