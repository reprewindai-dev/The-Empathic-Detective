export type EngineView = 'command' | 'rsi' | 'queue' | 'runtime';

export type RuntimeProvider = 'gemini-cloud' | 'ollama-local';

export type CycleStageId =
  | 'discover'
  | 'synthesize'
  | 'ethics-gate'
  | 'package'
  | 'telemetry'
  | 'rsi-mutate';

export type CycleStageStatus = 'idle' | 'running' | 'completed' | 'failed';

export interface FormatWeights {
  miniDocumentary: number;
  psychologyMinute: number;
  youDecide: number;
  crowdSolve: number;
}

export interface HookWeights {
  psychologicalQuestion: number;
  moralContrast: number;
  caseMystery: number;
}

export interface EngineGenome {
  version: string;
  generation: number;
  updatedAt: string;
  formatWeights: FormatWeights;
  hookWeights: HookWeights;
  ethicalThreshold: number; // 1-5 gates required (5 = strict)
  dailyShortsTarget: number;
  weeklyAnchorTarget: number;
  // Hybrid Podcast (8-12m) -> Serialized Short-Form (45-60s) policy
  podcastTargetMin: number; // 8-12 minutes audio anchor
  targetShortDurationSec: number; // 45-60 seconds, tuned by retention RSI
  shortsPerEpisode: number; // 3-6 serialized parts per podcast episode
  promptDirectives: string[];
}

export interface TelemetrySnapshot {
  cycleNumber: number;
  recordedAt: string;
  watchTimePct: number;
  ctrPct: number;
  returningViewerPct: number;
  commentRatePct: number;
  subConversionPct: number;
  views24h: number;
  // Hybrid serialized retention telemetry
  shortRetentionSec: number; // Avg seconds retained on 45-60s Shorts
  seriesCompletionPct: number; // % of Part 1 viewers watching Part 2+
  source: 'operator-input' | 'cohort-test' | 'youtube-live';
}

export interface YouTubeChannelSummary {
  id: string;
  title: string;
  customUrl: string;
  thumbnailUrl: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
}

export interface YouTubeUploadRecord {
  videoId: string;
  title: string;
  privacyStatus: 'private' | 'unlisted' | 'public';
  uploadedAt: string;
  studioUrl: string;
  watchUrl: string;
}

export interface RsiMutationRecord {
  id: string;
  fromVersion: string;
  toVersion: string;
  timestamp: string;
  triggerDeficits: string[];
  changesSummary: string[];
  hypothesis: string;
  previousGenome: EngineGenome;
  nextGenome: EngineGenome;
}

export interface AutomatedEthicsVerdict {
  privacyProtection: boolean;
  factualResponsibility: boolean;
  victimDignity: boolean;
  emotionalResponsibility: boolean;
  transparency: boolean;
  passed: boolean;
  notes: string;
}

export interface PodcastDialogueTurn {
  speaker: 'Marcus' | 'Elena';
  line: string;
}

export interface SerializedShortPart {
  partNumber: number;
  totalParts: number;
  partCode: string; // e.g. S01·E02·P1/4
  title: string;
  targetDurationSec: number; // 45-60s
  captionHeadline: string;
  spokenScript: string;
  cliffhangerBridge: string;
}

export interface AutonomousOutputPackage {
  id: string;
  cycleNumber: number;
  genomeVersion: string;
  createdAt: string;
  seasonNumber: number;
  episodeNumber: number;
  seriesArcTitle: string;
  podcastDurationMin: number; // 8-12 min audio anchor
  targetShortDurationSec: number; // 45-60s target at generation time
  format: 'Mini-Documentary' | 'The Psychology Minute' | 'Interactive You Decide' | 'Cold Case Crowd Solve';
  title: string;
  altTitles: string[];
  psychologicalMechanism: string;
  hookArchetype: string;
  thumbnailBrief: string;
  movements: {
    emotionalHook: string;
    psychologicalDiscovery: string;
    ethicalReflection: string;
    humanTruth: string;
  };
  podcastDialogue: PodcastDialogueTurn[];
  shortFormDerivatives: string[];
  serializedShorts: SerializedShortPart[];
  midStoryQuestion: string;
  pinnedQuestion: string;
  sources: Array<{ title: string; uri: string }>;
  ethicsVerdict: AutomatedEthicsVerdict;
  queueStatus: 'Queued for Publish' | 'Needs Review' | 'Published';
  runtimeUsed: string;
}

export interface CycleLogEntry {
  id: string;
  timestamp: string;
  cycleNumber: number;
  stage: CycleStageId;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
}

export interface CompanionGameConfig {
  enabled: boolean;
  title: string;
  playUrl: string;
  remixUrl: string;
  ctaLine: string;
}

export interface RuntimeConfig {
  provider: RuntimeProvider;
  geminiModel: 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen';
  ollamaUrl: string;
  ollamaModel: string;
  cycleIntervalHours: number;
  autoMutateOnDeficit: boolean;
  autoLoopActive: boolean;
  companionGame: CompanionGameConfig;
}
