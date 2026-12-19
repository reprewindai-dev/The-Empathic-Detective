import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPodcastRssXml,
  escapeXml,
  estimateDialogueDurationSec,
  formatDialogueTranscript,
} from './podcastEngine.ts';
import { INITIAL_OUTPUT_QUEUE } from '../data/engineSeedData.ts';

test('escapeXml safely escapes reserved XML characters', () => {
  assert.equal(
    escapeXml('Trust & "Boundaries" <S01> \'E01\''),
    'Trust &amp; &quot;Boundaries&quot; &lt;S01&gt; &apos;E01&apos;'
  );
});

test('estimateDialogueDurationSec strips vocal tags and computes realistic spoken duration', () => {
  const sec = estimateDialogueDurationSec([
    {
      speaker: 'Marcus',
      line: '<breath> Today we are exploring why thoughtful people are targeted by affinity schemes across tight-knit communities.',
    },
    {
      speaker: 'Elena',
      line: '|mhm| And the clinical research makes it crystal clear that intelligence is never the missing variable here.',
    },
  ]);
  assert.ok(sec >= 15 && sec <= 45);
  assert.equal(estimateDialogueDurationSec([]), 0);
});

test('buildPodcastRssXml outputs valid Spotify/Apple RSS 2.0 XML and excludes ethics-flagged items', () => {
  const flaggedPkg = {
    ...INITIAL_OUTPUT_QUEUE[0],
    id: 'pkg-flagged',
    title: 'Should Not Publish',
    ethicsVerdict: { ...INITIAL_OUTPUT_QUEUE[0].ethicsVerdict, passed: false },
  };
  const xml = buildPodcastRssXml([...INITIAL_OUTPUT_QUEUE, flaggedPkg]);

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"'));
  assert.ok(xml.includes('<itunes:season>1</itunes:season>'));
  assert.ok(xml.includes('<itunes:episode>2</itunes:episode>'));
  assert.ok(xml.includes('S01E02: Why Sharp People Fall for Warmth'));
  assert.equal(xml.includes('Should Not Publish'), false);
});

test('formatDialogueTranscript labels speakers cleanly', () => {
  const text = formatDialogueTranscript([
    { speaker: 'Marcus', line: 'Welcome back.' },
    { speaker: 'Elena', line: 'Glad to be here.' },
  ]);
  assert.equal(text, 'MARCUS: Welcome back.\n\nELENA: Glad to be here.');
});
