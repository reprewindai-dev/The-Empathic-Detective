import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMonetizationForecast,
  calculateRepurposingYield,
  cosineSimilarity,
  estimateReadingMinutes,
  evaluateEthicalClearance,
  evaluateKpiBenchmarks,
} from './strategyMath';

test('cosineSimilarity computes exact similarity for identical, orthogonal, and opposite vectors', () => {
  assert.equal(cosineSimilarity([1, 0, 0], [1, 0, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([2, 0], [-2, 0]), -1);
  assert.equal(cosineSimilarity([], []), 0);
});

test('evaluateEthicalClearance tracks completion and requires all 5 pillars for clearance', () => {
  const partial = evaluateEthicalClearance({
    privacyProtection: true,
    factualResponsibility: true,
    victimDignity: true,
    emotionalResponsibility: false,
    transparency: true,
  });
  assert.equal(partial.completed, 4);
  assert.equal(partial.total, 5);
  assert.equal(partial.percentage, 80);
  assert.equal(partial.isCleared, false);

  const cleared = evaluateEthicalClearance({
    privacyProtection: true,
    factualResponsibility: true,
    victimDignity: true,
    emotionalResponsibility: true,
    transparency: true,
  });
  assert.equal(cleared.isCleared, true);
  assert.equal(cleared.percentage, 100);
});

test('evaluateKpiBenchmarks classifies targets from the 2025 Master Plan accurately', () => {
  const results = evaluateKpiBenchmarks({
    watchTimePct: 68,
    ctrRecommendedPct: 4.2,
    ctrSearchPct: 6.5,
    returningViewerPct: 24,
    commentRatePct: 7.5,
    subConversionPct: 1.2,
  });

  const byId = Object.fromEntries(results.map((r) => [r.id, r]));
  assert.equal(byId.watchTime.status, 'On Target');
  assert.equal(byId.ctrRecommended.status, 'Needs Focus');
  assert.equal(byId.ctrSearch.status, 'Below Target');
  assert.equal(byId.returningViewers.status, 'On Target');
  assert.equal(byId.commentRate.status, 'On Target');
  assert.equal(byId.subConversion.status, 'On Target');
});

test('calculateMonetizationForecast models pre-partner vs multi-stream revenue accurately', () => {
  const early = calculateMonetizationForecast({
    monthlyViews: 12000,
    subscribers: 650,
    affiliateConversions: 0,
    avgAffiliateCommission: 18,
    memberConversionPct: 0,
    sponsorshipSlots: 0,
    sponsorshipCpm: 30,
  });
  assert.equal(early.stageOneAdSense, 0);
  assert.equal(early.activeStageLabel, 'Pre-Partner Foundation');

  const mature = calculateMonetizationForecast({
    monthlyViews: 100000,
    subscribers: 10000,
    affiliateConversions: 20,
    avgAffiliateCommission: 25,
    memberConversionPct: 2,
    sponsorshipSlots: 2,
    sponsorshipCpm: 35,
  });
  assert.equal(mature.stageOneAdSense, 450);
  assert.equal(mature.stageTwoAffiliates, 500);
  assert.equal(mature.stageThreeMemberships, 1900);
  assert.equal(mature.stageFourSponsorships, 1750);
  assert.equal(mature.totalMonthly, 4600);
  assert.equal(mature.totalAnnual, 55200);
  assert.equal(mature.activeStageLabel, 'Stage 4: Multi-Stream + Sponsorships');
});

test('calculateRepurposingYield scales cross-platform output from monthly documentaries', () => {
  const yieldData = calculateRepurposingYield(4);
  assert.equal(yieldData.psychologyMinutes, 12);
  assert.equal(yieldData.caseHookTeasers, 8);
  assert.equal(yieldData.linkedinReflections, 4);
  assert.equal(yieldData.totalDerivativeAssets, 40);
});

test('estimateReadingMinutes uses 135 WPM documentary pacing', () => {
  const words135 = Array(135).fill('word').join(' ');
  assert.equal(estimateReadingMinutes(words135), 1);
  assert.equal(estimateReadingMinutes(''), 0);
});
