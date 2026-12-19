import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimedCaptionCues } from './videoRenderer.ts';

test('buildTimedCaptionCues partitions spoken script and bridge cleanly across audio duration', () => {
  const cues = buildTimedCaptionCues(
    'Why do thoughtful people fall for shared warmth before verifying facts?',
    'In Part 2 we reveal the 24-hour rule.',
    45
  );

  assert.ok(cues.length >= 3);
  assert.equal(cues[0].startSec, 0);
  assert.ok(cues[cues.length - 1].endSec <= 45);
  assert.ok(cues[cues.length - 1].endSec >= 44.5);

  for (let i = 1; i < cues.length; i += 1) {
    assert.ok(cues[i].startSec >= cues[i - 1].endSec - 0.02);
  }
});
