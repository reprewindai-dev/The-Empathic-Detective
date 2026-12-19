export type StudioView =
  | 'brief'
  | 'architect'
  | 'matcher'
  | 'mood'
  | 'strategy';

export type ContentFormatId =
  | 'psychology-minute'
  | 'you-decide'
  | 'mini-documentary'
  | 'crowd-solve'
  | 'behind-psychology';

export type EpisodeStatus = 'Concept' | 'Research' | 'Drafting' | 'Ethics Review' | 'Ready';

export interface EthicalChecks {
  privacyProtection: boolean;
  factualResponsibility: boolean;
  victimDignity: boolean;
  emotionalResponsibility: boolean;
  transparency: boolean;
}

export interface FourMovements {
  emotionalHook: string;
  psychologicalDiscovery: string;
  ethicalReflection: string;
  humanTruth: string;
}

export interface GroundedCitation {
  title: string;
  uri: string;
}

export interface EpisodeDossier {
  id: string;
  code: string;
  title: string;
  formatId: ContentFormatId;
  status: EpisodeStatus;
  publishDay: 'Sunday' | 'Wednesday' | 'Thursday';
  targetAudience: string;
  psychologicalThesis: string;
  midStoryQuestion: string;
  pinnedQuestion: string;
  movements: FourMovements;
  ethics: EthicalChecks;
  sources: GroundedCitation[];
  audioTranscript?: string;
  updatedAt: string;
}

export interface AudienceSegment {
  id: string;
  name: string;
  ageRange: string;
  summary: string;
  viewingHabits: string;
  marketingAngle: string;
}

export interface ContentFormatSpec {
  id: ContentFormatId;
  name: string;
  duration: string;
  cadenceRole: string;
  platforms: string;
  description: string;
  imagePath?: string;
  imageCaption?: string;
}

export interface PsychologicalFramework {
  id: string;
  code: string;
  title: string;
  category: 'Behavioral Mechanism' | 'Relational Dynamic' | 'Forensic Bias' | 'Recovery & Resilience';
  summary: string;
  clinicalContext: string;
  ethicalGuardrail: string;
  recommendedFormat: ContentFormatId;
  audienceFit: string;
  keywords: string[];
}

export interface LaunchMilestone {
  id: string;
  month: 1 | 2 | 3;
  phaseTitle: string;
  task: string;
  completed: boolean;
}

export interface BrandChecklistItem {
  id: string;
  pillar: 'Audio' | 'Visual' | 'Content' | 'Community';
  label: string;
  checked: boolean;
}

export interface KpiInputs {
  watchTimePct: number;
  ctrRecommendedPct: number;
  ctrSearchPct: number;
  returningViewerPct: number;
  commentRatePct: number;
  subConversionPct: number;
}

export interface MonetizationInputs {
  monthlyViews: number;
  subscribers: number;
  affiliateConversions: number;
  avgAffiliateCommission: number;
  memberConversionPct: number;
  sponsorshipSlots: number;
  sponsorshipCpm: number;
}

export interface MoodPreset {
  id: string;
  name: string;
  subtitle: string;
  keyColor: string;
  fillColor: string;
  groundColor: string;
  fogColor: string;
  keyIntensity: number;
  fillIntensity: number;
  lampGlow: string;
  gradeNotes: string;
  paletteSwatches: string[];
}
