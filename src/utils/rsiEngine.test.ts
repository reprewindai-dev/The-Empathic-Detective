import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calibrateShortDurationFromRetention,
  estimateRuntimeFootprint,
  evaluateTelemetryDeficits,
  generateStandaloneDaemonCode,
  mutateGenomeFromTelemetry,
  normalizeWeightMap,
  selectWeightedFormat,
} from './rsiEngine.ts';
import { INITIAL_GENOME, INITIAL_RUNTIME_CONFIG } from '../data/engineSeedData.ts';

test('normalizeWeightMap always sums exactly to 100', () => {
  const res = normalizeWeightMap({
    miniDocumentary: 55,
    psychologyMinute: 40,
    youDecide: 30,
    crowdSolve: 15,
  });
  const sum = res.miniDocumentary + res.psychologyMinute + res.youDecide + res.crowdSolve;
  assert.equal(sum, 100);
  assert.ok(res.miniDocumentary > res.crowdSolve);
});

test('calibrateShortDurationFromRetention tightens on low retention, expands on high retention, and stays clamped to 45-60s', () => {
  // 41s avg retention on 55s short = 75% (< 80%) -> tighten to 51s
  const tightened = calibrateShortDurationFromRetention(55, 41, 63);
  assert.equal(tightened.action, 'tighten');
  assert.equal(tightened.nextTargetSec, 51);
  assert.equal(tightened.deltaSec, -4);

  // Floor clamp at 45s
  const floored = calibrateShortDurationFromRetention(45, 28, 55);
  assert.equal(floored.nextTargetSec, 45);
  assert.equal(floored.deltaSec, 0);

  // Strong retention (51s / 55s = 93%) + good watch time -> expand to 58s
  const expanded = calibrateShortDurationFromRetention(55, 51, 70);
  assert.equal(expanded.action, 'expand');
  assert.equal(expanded.nextTargetSec, 58);

  // Ceiling clamp at 60s
  const capped = calibrateShortDurationFromRetention(60, 58, 72);
  assert.equal(capped.nextTargetSec, 60);
  assert.equal(capped.deltaSec, 0);
});

test('evaluateTelemetryDeficits detects podcast, CTR, short retention, and series return deficits accurately', () => {
  const result = evaluateTelemetryDeficits(
    {
      cycleNumber: 2,
      recordedAt: '2026-12-08T00:00:00.000Z',
      watchTimePct: 60,
      ctrPct: 4.2,
      returningViewerPct: 22,
      commentRatePct: 8.1,
      subConversionPct: 1.4,
      views24h: 3200,
      shortRetentionSec: 40,
      seriesCompletionPct: 29,
      source: 'operator-input',
    },
    55
  );
  assert.equal(result.totalTargets, 7);
  assert.equal(result.passingCount, 3);
  assert.equal(result.deficits.length, 4);
  assert.ok(result.deficits.some((d) => d.metric === 'shortRetentionRatioPct'));
  assert.ok(result.deficits.some((d) => d.metric === 'seriesCompletionPct'));
});

test('mutateGenomeFromTelemetry evolves version, tightens short duration on retention drop, and skips when all targets pass', () => {
  const lowTelemetry = {
    cycleNumber: 3,
    recordedAt: '2026-12-08T00:00:00.000Z',
    watchTimePct: 58,
    ctrPct: 4.1,
    returningViewerPct: 15,
    commentRatePct: 4.8,
    subConversionPct: 0.7,
    views24h: 2100,
    shortRetentionSec: 38,
    seriesCompletionPct: 25,
    source: 'operator-input' as const,
  };

  const evolved = mutateGenomeFromTelemetry(INITIAL_GENOME, lowTelemetry);
  assert.equal(evolved.mutated, true);
  assert.equal(evolved.nextGenome.version, 'v1.1');
  assert.equal(evolved.nextGenome.targetShortDurationSec, 51);
  assert.ok(evolved.record);
  const fw = evolved.nextGenome.formatWeights;
  assert.equal(fw.miniDocumentary + fw.psychologyMinute + fw.youDecide + fw.crowdSolve, 100);

  const healthyTelemetry = {
    cycleNumber: 4,
    recordedAt: '2026-12-08T00:00:00.000Z',
    watchTimePct: 72,
    ctrPct: 6.2,
    returningViewerPct: 26,
    commentRatePct: 8.5,
    subConversionPct: 1.6,
    views24h: 9500,
    shortRetentionSec: 46, // 46 / 55 = 84% -> hold band (80-89%)
    seriesCompletionPct: 42,
    source: 'operator-input' as const,
  };
  const noop = mutateGenomeFromTelemetry(INITIAL_GENOME, healthyTelemetry);
  assert.equal(noop.mutated, false);
  assert.equal(noop.record, null);
});

test('selectWeightedFormat returns valid format names deterministically', () => {
  const allowed = new Set([
    'Mini-Documentary',
    'The Psychology Minute',
    'Interactive You Decide',
    'Cold Case Crowd Solve',
  ]);
  for (let i = 1; i <= 12; i += 1) {
    const pick = selectWeightedFormat(INITIAL_GENOME.formatWeights, i);
    assert.ok(allowed.has(pick));
  }
});

test('estimateRuntimeFootprint distinguishes zero-RAM cloud vs low-RAM Ollama models', () => {
  const cloud = estimateRuntimeFootprint(INITIAL_RUNTIME_CONFIG);
  assert.ok(cloud.localRamGb < 0.1);

  const local = estimateRuntimeFootprint({
    ...INITIAL_RUNTIME_CONFIG,
    provider: 'ollama-local',
    ollamaModel: 'gemma2:2b',
  });
  assert.equal(local.localRamGb, 1.6);
  assert.ok(local.estimatedMonthlyCostLabel.includes('$0.00'));
});

test('generateStandaloneDaemonCode outputs hybrid podcast + serialized FFmpeg MP4 runner script', () => {
  const ollamaScript = generateStandaloneDaemonCode(INITIAL_GENOME, {
    ...INITIAL_RUNTIME_CONFIG,
    provider: 'ollama-local',
    ollamaModel: 'qwen2.5:3b',
  });
  assert.ok(ollamaScript.includes('/api/generate'));
  assert.ok(ollamaScript.includes('qwen2.5:3b'));
  assert.ok(ollamaScript.includes('renderShortToMp4'));
  assert.ok(ollamaScript.includes('serializedShorts'));

  const geminiScript = generateStandaloneDaemonCode(INITIAL_GENOME, INITIAL_RUNTIME_CONFIG);
  assert.ok(geminiScript.includes('generativelanguage.googleapis.com'));
  assert.ok(geminiScript.includes('gemini-3.1-flash-lite'));
});
