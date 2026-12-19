import type { EthicalChecks, KpiInputs, MonetizationInputs } from '../types/studio';

export interface KpiEvaluation {
  id: string;
  label: string;
  actual: number;
  target: number;
  unit: string;
  status: 'On Target' | 'Needs Focus' | 'Below Target';
  guidance: string;
}

export interface MonetizationBreakdown {
  stageOneAdSense: number;
  stageTwoAffiliates: number;
  stageThreeMemberships: number;
  stageFourSponsorships: number;
  totalMonthly: number;
  totalAnnual: number;
  activeStageLabel: string;
}

export interface RepurposingYield {
  psychologyMinutes: number;
  caseHookTeasers: number;
  linkedinReflections: number;
  quoteGraphics: number;
  twitterThreads: number;
  emailExclusives: number;
  totalDerivativeAssets: number;
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  return dot / denom;
}

export function evaluateEthicalClearance(checks: EthicalChecks): {
  completed: number;
  total: number;
  percentage: number;
  isCleared: boolean;
} {
  const values = Object.values(checks);
  const completed = values.filter(Boolean).length;
  const total = values.length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return {
    completed,
    total,
    percentage,
    isCleared: completed === total,
  };
}

export function evaluateKpiBenchmarks(inputs: KpiInputs): KpiEvaluation[] {
  const classify = (actual: number, target: number): 'On Target' | 'Needs Focus' | 'Below Target' => {
    if (actual >= target) return 'On Target';
    if (actual >= target * 0.8) return 'Needs Focus';
    return 'Below Target';
  };

  return [
    {
      id: 'watchTime',
      label: 'Watch Time Percentage',
      actual: inputs.watchTimePct,
      target: 65,
      unit: '%',
      status: classify(inputs.watchTimePct, 65),
      guidance:
        inputs.watchTimePct >= 65
          ? 'Strong retention across all four narrative movements.'
          : 'Audit retention curve for Movement One hook drag or mid-episode pacing lulls.',
    },
    {
      id: 'ctrRecommended',
      label: 'CTR (Recommended)',
      actual: inputs.ctrRecommendedPct,
      target: 5,
      unit: '%',
      status: classify(inputs.ctrRecommendedPct, 5),
      guidance:
        inputs.ctrRecommendedPct >= 5
          ? 'Title and thumbnail curiosity gap resonates on browse feeds.'
          : 'Refine mobile thumbnail readability and sharpen psychological curiosity angle.',
    },
    {
      id: 'ctrSearch',
      label: 'CTR (Search)',
      actual: inputs.ctrSearchPct,
      target: 10,
      unit: '%',
      status: classify(inputs.ctrSearchPct, 10),
      guidance:
        inputs.ctrSearchPct >= 10
          ? 'High search intent match for psychological case queries.'
          : 'Clarify the core behavioral mechanism directly in the title phrasing.',
    },
    {
      id: 'returningViewers',
      label: 'Returning Viewer Rate',
      actual: inputs.returningViewerPct,
      target: 20,
      unit: '%',
      status: classify(inputs.returningViewerPct, 20),
      guidance:
        inputs.returningViewerPct >= 20
          ? 'Loyal core audience forming; strong readiness for memberships.'
          : 'Strengthen Behind the Psychology posts and Crowd Solve series continuity.',
    },
    {
      id: 'commentRate',
      label: 'Comment Rate',
      actual: inputs.commentRatePct,
      target: 7,
      unit: '%',
      status: classify(inputs.commentRatePct, 7),
      guidance:
        inputs.commentRatePct >= 7
          ? 'Viewers are actively reflecting and sharing behavioral insights.'
          : 'Add mid-story pause questions and pin an open-ended ethical dilemma.',
    },
    {
      id: 'subConversion',
      label: 'Subscriber Conversion',
      actual: inputs.subConversionPct,
      target: 1,
      unit: '%',
      status: classify(inputs.subConversionPct, 1),
      guidance:
        inputs.subConversionPct >= 1
          ? 'Episodes deliver clear value justifying an ongoing relationship.'
          : 'Reinforce signature tagline and weekly Wednesday/Sunday cadence in outros.',
    },
  ];
}

export function calculateMonetizationForecast(inputs: MonetizationInputs): MonetizationBreakdown {
  const safeViews = Math.max(0, inputs.monthlyViews);
  const safeSubs = Math.max(0, inputs.subscribers);

  // Stage 1: AdSense (~$4.50 RPM for educational psychology true crime once >= 1,000 subs)
  const adSenseEligible = safeSubs >= 1000;
  const stageOneAdSense = adSenseEligible ? Math.round((safeViews / 1000) * 4.5) : 0;

  // Stage 2: Affiliate Collaborations
  const stageTwoAffiliates = Math.round(
    Math.max(0, inputs.affiliateConversions) * Math.max(0, inputs.avgAffiliateCommission)
  );

  // Stage 3: Membership Tiering (weighted avg $9.50 across Basic $4-5, Mid $9-10, Premium $19-25)
  const payingMembers = Math.floor(safeSubs * (Math.max(0, inputs.memberConversionPct) / 100));
  const stageThreeMemberships = Math.round(payingMembers * 9.5);

  // Stage 4: Sponsorships ($20-50 CPM based on views per sponsored episode, capped at monthly views)
  const avgViewsPerSlot = inputs.sponsorshipSlots > 0 ? Math.min(safeViews, Math.round(safeViews / Math.max(1, inputs.sponsorshipSlots * 2))) : 0;
  const stageFourSponsorships = Math.round(
    Math.max(0, inputs.sponsorshipSlots) * (avgViewsPerSlot / 1000) * Math.max(0, inputs.sponsorshipCpm)
  );

  const totalMonthly =
    stageOneAdSense + stageTwoAffiliates + stageThreeMemberships + stageFourSponsorships;

  let activeStageLabel = 'Pre-Partner Foundation';
  if (stageFourSponsorships > 0) {
    activeStageLabel = 'Stage 4: Multi-Stream + Sponsorships';
  } else if (stageThreeMemberships > 0) {
    activeStageLabel = 'Stage 3: Membership Tiering';
  } else if (stageTwoAffiliates > 0) {
    activeStageLabel = 'Stage 2: Affiliate Collaborations';
  } else if (stageOneAdSense > 0) {
    activeStageLabel = 'Stage 1: AdSense & Shorts Fund';
  }

  return {
    stageOneAdSense,
    stageTwoAffiliates,
    stageThreeMemberships,
    stageFourSponsorships,
    totalMonthly,
    totalAnnual: totalMonthly * 12,
    activeStageLabel,
  };
}

export function calculateRepurposingYield(monthlyDocumentaries: number): RepurposingYield {
  const docs = Math.max(0, Math.floor(monthlyDocumentaries));
  const psychologyMinutes = docs * 3;
  const caseHookTeasers = docs * 2;
  const linkedinReflections = docs * 1;
  const quoteGraphics = docs * 2;
  const twitterThreads = docs * 1;
  const emailExclusives = docs * 1;
  const totalDerivativeAssets =
    psychologyMinutes +
    caseHookTeasers +
    linkedinReflections +
    quoteGraphics +
    twitterThreads +
    emailExclusives;

  return {
    psychologyMinutes,
    caseHookTeasers,
    linkedinReflections,
    quoteGraphics,
    twitterThreads,
    emailExclusives,
    totalDerivativeAssets,
  };
}

export function estimateReadingMinutes(text: string): number {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return 0;
  // Faceless documentary narration pacing: ~135 words per minute
  return Number((words / 135).toFixed(1));
}
