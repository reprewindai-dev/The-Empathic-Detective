import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildYouTubeUploadMetadata,
  mapYouTubeAnalyticsToTelemetry,
} from './youtubeApi';
import type { SerializedShortPart, TelemetrySnapshot } from '../types/engine';

const BASELINE: TelemetrySnapshot = {
  cycleNumber: 2,
  recordedAt: '2026-12-01T00:00:00.000Z',
  watchTimePct: 50,
  ctrPct: 6.2,
  returningViewerPct: 24,
  commentRatePct: 2.1,
  subConversionPct: 1.4,
  views24h: 1200,
  shortRetentionSec: 42,
  seriesCompletionPct: 30,
  source: 'operator-input',
};

const SAMPLE_PART: SerializedShortPart = {
  partNumber: 1,
  totalParts: 4,
  partCode: 'S01·E02·P1/4',
  title: 'Why Polite Signals Override Gut Warnings',
  targetDurationSec: 52,
  captionHeadline: 'POLITE COMPLIANCE TRAP',
  spokenScript: 'Most people think they would walk away immediately.',
  cliffhangerBridge: 'Part 2 reveals the exact phrase that disarms skepticism.',
};

test('mapYouTubeAnalyticsToTelemetry maps live YouTube Analytics metrics accurately', () => {
  const result = mapYouTubeAnalyticsToTelemetry({
    report: {
      columnHeaders: [
        { name: 'views' },
        { name: 'averageViewDuration' },
        { name: 'averageViewPercentage' },
        { name: 'comments' },
        { name: 'subscribersGained' },
      ],
      rows: [[7000, 44, 62.4, 210, 140]],
    },
    cycleNumber: 5,
    periodDays: 7,
    baseline: BASELINE,
  });

  assert.equal(result.hasLiveRows, true);
  assert.equal(result.rawViews, 7000);
  assert.equal(result.snapshot.source, 'youtube-live');
  assert.equal(result.snapshot.views24h, 1000);
  assert.equal(result.snapshot.shortRetentionSec, 44);
  assert.equal(result.snapshot.watchTimePct, 62);
  assert.equal(result.snapshot.commentRatePct, 3);
  assert.equal(result.snapshot.subConversionPct, 2);
  assert.equal(result.snapshot.ctrPct, BASELINE.ctrPct);
});

test('mapYouTubeAnalyticsToTelemetry preserves baseline metrics when channel has zero recent views', () => {
  const result = mapYouTubeAnalyticsToTelemetry({
    report: {
      columnHeaders: [{ name: 'views' }, { name: 'averageViewDuration' }],
      rows: [],
    },
    cycleNumber: 3,
    periodDays: 7,
    baseline: BASELINE,
  });

  assert.equal(result.hasLiveRows, false);
  assert.equal(result.snapshot.source, 'youtube-live');
  assert.equal(result.snapshot.views24h, BASELINE.views24h);
  assert.equal(result.snapshot.shortRetentionSec, BASELINE.shortRetentionSec);
  assert.equal(result.snapshot.watchTimePct, BASELINE.watchTimePct);
});

test('buildYouTubeUploadMetadata enforces private default, #Shorts tag, and 100-char title limit', () => {
  const longCustomTitle =
    'S01·E02·P1/4 · An Extraordinarily Detailed Psychological Breakdown That Definitely Exceeds One Hundred Characters Easily #Shorts';
  const meta = buildYouTubeUploadMetadata({
    part: SAMPLE_PART,
    seriesArcTitle: 'Season 1 · Architecture of Trust',
    mechanism: 'Social Compliance Framing',
    customTitle: longCustomTitle,
  });

  assert.equal(meta.status.privacyStatus, 'private');
  assert.equal(meta.status.selfDeclaredMadeForKids, false);
  assert.ok(meta.snippet.title.length <= 100);
  assert.ok(meta.snippet.description.includes('#Shorts'));
  assert.ok(meta.snippet.description.includes('Victim-Dignity'));
});

test('buildYouTubeUploadMetadata injects Pillowfort Play & Remix URLs only when companionGame is enabled', () => {
  const companionGame = {
    enabled: true,
    title: 'The Empathic Detective (Google Labs Pillowfort)',
    playUrl: 'https://labs.google.com/pillowfort/g/0ccd3e29-23ec-4918-bb86-e52182a1d53a',
    remixUrl: 'https://labs.google.com/pillowfort/title/0ccd3e29-23ec-4918-bb86-e52182a1d53a',
    ctaLine: 'Play or remix The Empathic Detective:',
  };

  const enabledMeta = buildYouTubeUploadMetadata({
    part: SAMPLE_PART,
    seriesArcTitle: 'Season 1',
    mechanism: 'Social Compliance',
    companionGame,
  });
  assert.ok(enabledMeta.snippet.description.includes(companionGame.playUrl));
  assert.ok(enabledMeta.snippet.description.includes(companionGame.remixUrl));

  const disabledMeta = buildYouTubeUploadMetadata({
    part: SAMPLE_PART,
    seriesArcTitle: 'Season 1',
    mechanism: 'Social Compliance',
    companionGame: { ...companionGame, enabled: false },
  });
  assert.equal(disabledMeta.snippet.description.includes(companionGame.playUrl), false);
});
