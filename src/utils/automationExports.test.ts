import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateN8nWorkflowJson,
  generateWslWindowsBootstrapScript,
} from './automationExports.ts';
import { INITIAL_GENOME, INITIAL_RUNTIME_CONFIG } from '../data/engineSeedData.ts';

test('generateN8nWorkflowJson produces valid importable n8n JSON with all 7 connected nodes', () => {
  const raw = generateN8nWorkflowJson(INITIAL_GENOME, {
    ...INITIAL_RUNTIME_CONFIG,
    provider: 'ollama-local',
    ollamaModel: 'qwen2.5:3b',
  });
  const parsed = JSON.parse(raw);

  assert.equal(parsed.nodes.length, 7);
  assert.ok(parsed.name.includes(INITIAL_GENOME.version));
  assert.ok(parsed.nodes.some((n: { type: string }) => n.type === 'n8n-nodes-base.scheduleTrigger'));
  assert.ok(parsed.nodes.some((n: { type: string }) => n.type === 'n8n-nodes-base.youTube'));
  assert.ok(raw.includes('qwen2.5:3b'));
  assert.ok(raw.includes('labs.google.com/pillowfort/g/0ccd3e29-23ec-4918-bb86-e52182a1d53a'));
  assert.ok(raw.includes('labs.google.com/pillowfort/title/0ccd3e29-23ec-4918-bb86-e52182a1d53a'));
  assert.ok(parsed.connections['Every 24h Autonomous Cycle']);
  assert.ok(parsed.connections['Ethics Gate Passed?']);
});

test('generateWslWindowsBootstrapScript configures Windows Ollama bridge, FFmpeg NVENC check, and n8n/pm2 launch', () => {
  const script = generateWslWindowsBootstrapScript(INITIAL_GENOME, {
    ...INITIAL_RUNTIME_CONFIG,
    provider: 'ollama-local',
    ollamaModel: 'gemma2:2b',
  });

  assert.ok(script.startsWith('#!/usr/bin/env bash'));
  assert.ok(script.includes('h264_nvenc'));
  assert.ok(script.includes('gemma2:2b'));
  assert.ok(script.includes('npx n8n start'));
  assert.ok(script.includes('rewind-engine-daemon.mjs'));
});
