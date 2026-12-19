import type {
  EngineGenome,
  FormatWeights,
  HookWeights,
  RsiMutationRecord,
  RuntimeConfig,
  TelemetrySnapshot,
} from '../types/engine';

export const KPI_TARGETS = {
  watchTimePct: 65,
  ctrPct: 5,
  returningViewerPct: 20,
  commentRatePct: 7,
  subConversionPct: 1,
  shortRetentionRatioPct: 80, // Avg short retention should be >= 80% of target short duration
  seriesCompletionPct: 35, // % of Part 1 viewers continuing to Part 2+
} as const;

export const SHORT_DURATION_BOUNDS = {
  minSec: 45,
  maxSec: 60,
} as const;

export interface OllamaModelSpec {
  id: string;
  label: string;
  ramGb: number;
  speedNote: string;
  bestFor: string;
}

export const OLLAMA_LOW_RAM_MODELS: OllamaModelSpec[] = [
  {
    id: 'gemma2:2b',
    label: 'Gemma 2 (2B Q4)',
    ramGb: 1.6,
    speedNote: '~45 tok/s on CPU',
    bestFor: 'Ultra-low RAM continuous 24h loops, ethics checks, and Shorts hooks',
  },
  {
    id: 'llama3.2:3b',
    label: 'Llama 3.2 (3B Q4)',
    ramGb: 2.0,
    speedNote: '~35 tok/s on CPU',
    bestFor: 'Balanced local script drafting and structured JSON outputs',
  },
  {
    id: 'qwen2.5:3b',
    label: 'Qwen 2.5 (3B Q4)',
    ramGb: 2.2,
    speedNote: '~32 tok/s on CPU',
    bestFor: 'Strong structured JSON compliance & RSI policy mutation math',
  },
  {
    id: 'phi3:mini',
    label: 'Phi-3 Mini (3.8B Q4)',
    ramGb: 2.4,
    speedNote: '~28 tok/s on CPU',
    bestFor: 'Analytical reasoning for psychological mechanism breakdowns',
  },
];

export function normalizeWeightMap<T extends { [K in keyof T]: number }>(weights: T): T {
  const keys = Object.keys(weights) as Array<keyof T>;
  if (keys.length === 0) return { ...weights };

  const clamped = keys.map((k) => Math.max(5, Number(weights[k]) || 0));
  const total = clamped.reduce((acc, v) => acc + v, 0);

  if (total <= 0) {
    const even = Math.floor(100 / keys.length);
    const out = { ...weights };
    keys.forEach((k, idx) => {
      out[k] = (idx === 0 ? 100 - even * (keys.length - 1) : even) as T[keyof T];
    });
    return out;
  }

  const rawScaled = clamped.map((v) => (v / total) * 100);
  const floored = rawScaled.map((v) => Math.floor(v));
  const remainder = 100 - floored.reduce((acc, v) => acc + v, 0);

  const fractions = rawScaled
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i += 1) {
    floored[fractions[i % fractions.length].idx] += 1;
  }

  const normalized = { ...weights };
  keys.forEach((k, idx) => {
    normalized[k] = floored[idx] as T[keyof T];
  });
  return normalized;
}

/**
 * Dynamically tunes serialized Short duration between 45s and 60s based on
 * observed average retention seconds so viewers hit the payoff + cliffhanger before drop-off.
 */
export function calibrateShortDurationFromRetention(
  currentTargetSec: number,
  avgRetentionSec: number,
  watchTimePct: number
): {
  nextTargetSec: number;
  deltaSec: number;
  retentionRatioPct: number;
  action: 'tighten' | 'expand' | 'hold';
  reason: string;
} {
  const safeTarget = Math.min(
    SHORT_DURATION_BOUNDS.maxSec,
    Math.max(SHORT_DURATION_BOUNDS.minSec, Math.round(currentTargetSec || 55))
  );
  const safeRetention = Math.max(0, Number(avgRetentionSec) || 0);
  const retentionRatioPct = Math.round((safeRetention / safeTarget) * 100);

  // Drop-off happening before 80% of the short: tighten target duration toward 45s
  if (retentionRatioPct < KPI_TARGETS.shortRetentionRatioPct) {
    const step = retentionRatioPct < 68 ? 5 : 4;
    const nextTargetSec = Math.max(SHORT_DURATION_BOUNDS.minSec, safeTarget - step);
    const deltaSec = nextTargetSec - safeTarget;
    return {
      nextTargetSec,
      deltaSec,
      retentionRatioPct,
      action: deltaSec < 0 ? 'tighten' : 'hold',
      reason:
        deltaSec < 0
          ? `Avg Short retention (${safeRetention}s / ${safeTarget}s = ${retentionRatioPct}%) fell below 80%; tightened cut window to ${nextTargetSec}s so viewers hit the cliffhanger before drop-off.`
          : `Avg Short retention (${retentionRatioPct}%) is low, already at minimum 45s floor; tightening opening 3-second hook instead.`,
    };
  }

  // Strong retention (>= 90%) and healthy watch time: expand toward 60s for deeper narrative value
  if (retentionRatioPct >= 90 && watchTimePct >= KPI_TARGETS.watchTimePct) {
    const nextTargetSec = Math.min(SHORT_DURATION_BOUNDS.maxSec, safeTarget + 3);
    const deltaSec = nextTargetSec - safeTarget;
    return {
      nextTargetSec,
      deltaSec,
      retentionRatioPct,
      action: deltaSec > 0 ? 'expand' : 'hold',
      reason:
        deltaSec > 0
          ? `Strong Short retention (${retentionRatioPct}%) supported expanding serialized parts from ${safeTarget}s → ${nextTargetSec}s.`
          : `Short retention (${retentionRatioPct}%) is strong at the 60s cap; holding steady.`,
    };
  }

  return {
    nextTargetSec: safeTarget,
    deltaSec: 0,
    retentionRatioPct,
    action: 'hold',
    reason: `Short retention (${safeRetention}s / ${safeTarget}s = ${retentionRatioPct}%) is inside optimal 80–89% band; holding ${safeTarget}s cut.`,
  };
}

export function evaluateTelemetryDeficits(
  snapshot: TelemetrySnapshot,
  targetShortDurationSec = 55
): {
  growthScore: number;
  passingCount: number;
  totalTargets: number;
  shortRetentionRatioPct: number;
  deficits: Array<{
    metric:
      | 'watchTimePct'
      | 'ctrPct'
      | 'returningViewerPct'
      | 'commentRatePct'
      | 'subConversionPct'
      | 'shortRetentionRatioPct'
      | 'seriesCompletionPct';
    label: string;
    actual: number;
    target: number;
    gap: number;
  }>;
} {
  const safeTargetSec = Math.max(SHORT_DURATION_BOUNDS.minSec, targetShortDurationSec || 55);
  const shortRetentionRatioPct = Math.round(
    (Math.max(0, snapshot.shortRetentionSec ?? Math.round(safeTargetSec * 0.8)) / safeTargetSec) *
      100
  );
  const seriesCompletionPct = snapshot.seriesCompletionPct ?? KPI_TARGETS.seriesCompletionPct;

  const checks: Array<{
    metric:
      | 'watchTimePct'
      | 'ctrPct'
      | 'returningViewerPct'
      | 'commentRatePct'
      | 'subConversionPct'
      | 'shortRetentionRatioPct'
      | 'seriesCompletionPct';
    label: string;
    actual: number;
    target: number;
  }> = [
    {
      metric: 'watchTimePct',
      label: 'Podcast Watch Time',
      actual: snapshot.watchTimePct,
      target: KPI_TARGETS.watchTimePct,
    },
    {
      metric: 'ctrPct',
      label: 'Click-Through Rate',
      actual: snapshot.ctrPct,
      target: KPI_TARGETS.ctrPct,
    },
    {
      metric: 'returningViewerPct',
      label: 'Returning Viewers',
      actual: snapshot.returningViewerPct,
      target: KPI_TARGETS.returningViewerPct,
    },
    {
      metric: 'commentRatePct',
      label: 'Comment Rate',
      actual: snapshot.commentRatePct,
      target: KPI_TARGETS.commentRatePct,
    },
    {
      metric: 'subConversionPct',
      label: 'Subscriber Conversion',
      actual: snapshot.subConversionPct,
      target: KPI_TARGETS.subConversionPct,
    },
    {
      metric: 'shortRetentionRatioPct',
      label: 'Short Retention Ratio',
      actual: shortRetentionRatioPct,
      target: KPI_TARGETS.shortRetentionRatioPct,
    },
    {
      metric: 'seriesCompletionPct',
      label: 'Series Part-to-Part Return',
      actual: seriesCompletionPct,
      target: KPI_TARGETS.seriesCompletionPct,
    },
  ];

  const deficits = checks
    .filter((c) => c.actual < c.target)
    .map((c) => ({
      ...c,
      gap: Number((c.target - c.actual).toFixed(2)),
    }));

  const ratios = checks.map((c) => Math.min(1, Math.max(0, c.actual / c.target)));
  const growthScore = Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100);

  return {
    growthScore,
    passingCount: checks.length - deficits.length,
    totalTargets: checks.length,
    shortRetentionRatioPct,
    deficits,
  };
}

export function mutateGenomeFromTelemetry(
  current: EngineGenome,
  snapshot: TelemetrySnapshot
): {
  mutated: boolean;
  nextGenome: EngineGenome;
  record: RsiMutationRecord | null;
} {
  const currentShortSec = current.targetShortDurationSec ?? 55;
  const evaluation = evaluateTelemetryDeficits(snapshot, currentShortSec);
  const durationTuning = calibrateShortDurationFromRetention(
    currentShortSec,
    snapshot.shortRetentionSec ?? Math.round(currentShortSec * 0.82),
    snapshot.watchTimePct
  );

  if (evaluation.deficits.length === 0 && durationTuning.deltaSec === 0) {
    return { mutated: false, nextGenome: current, record: null };
  }

  const nextFormat: FormatWeights = { ...current.formatWeights };
  const nextHook: HookWeights = { ...current.hookWeights };
  const nextDirectives = [...current.promptDirectives];
  let nextShortsPerEpisode = current.shortsPerEpisode ?? 4;
  const changesSummary: string[] = [];
  const triggerDeficits: string[] = [];

  if (durationTuning.deltaSec !== 0) {
    changesSummary.push(durationTuning.reason);
    const wordCap = Math.round(durationTuning.nextTargetSec * 2.2);
    const directive = `Condense each serialized video part to ${durationTuning.nextTargetSec}s (~${wordCap} spoken words) with the cliffhanger arriving in the final 6 seconds.`;
    if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
  }

  for (const def of evaluation.deficits) {
    triggerDeficits.push(`${def.label}: ${def.actual}% vs ${def.target}% target`);

    if (def.metric === 'watchTimePct') {
      nextHook.psychologicalQuestion += 8;
      nextFormat.miniDocumentary = Math.max(10, nextFormat.miniDocumentary - 4);
      nextFormat.psychologyMinute += 4;
      changesSummary.push(
        'Tightened podcast Movement One hook window to <= 20s and shifted +8 weight toward Psychological Question openings.'
      );
      const directive =
        'Open Movement One within 15 seconds using a concrete psychological paradox before giving background timeline.';
      if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
    }

    if (def.metric === 'ctrPct') {
      nextHook.moralContrast += 10;
      nextFormat.psychologyMinute += 6;
      changesSummary.push(
        'Boosted Moral Contrast title framing (+10 weight) and expanded serialized Shorts discovery funnel (+6 weight).'
      );
      const directive =
        'Generate 3 high-curiosity, zero-gore titles contrasting ordinary social warmth against hidden behavioral mechanisms.';
      if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
    }

    if (def.metric === 'commentRatePct') {
      nextFormat.youDecide += 10;
      changesSummary.push(
        'Increased Interactive You Decide allocation (+10 weight) and enforced binary mid-story pause questions.'
      );
      const directive =
        'Insert a direct second-person moral pause at the 45% mark ("What boundary would you set here?") to drive comment debate.';
      if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
    }

    if (def.metric === 'returningViewerPct' || def.metric === 'seriesCompletionPct') {
      nextFormat.crowdSolve += 6;
      nextShortsPerEpisode = Math.min(6, Math.max(3, nextShortsPerEpisode + (def.metric === 'seriesCompletionPct' ? 0 : 0)));
      changesSummary.push(
        'Strengthened serialized Part-to-Part open loops and season continuity to lift returning viewers across episodes.'
      );
      const directive =
        'Close every serialized Short with an explicit Season/Part bridge naming the exact psychological reveal coming in the next part.';
      if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
    }

    if (def.metric === 'subConversionPct') {
      nextHook.caseMystery += 5;
      changesSummary.push(
        'Reinforced Human Truth podcast outro value loop and Season episode cadence callout.'
      );
      const directive =
        'Close Movement Four with a practical takeaway viewers can apply in everyday relationships plus next episode tease.';
      if (!nextDirectives.includes(directive)) nextDirectives.push(directive);
    }
  }

  const normalizedFormat = normalizeWeightMap(nextFormat);
  const normalizedHook = normalizeWeightMap(nextHook);
  const nextGeneration = current.generation + 1;
  const nextVersion = `v1.${nextGeneration}`;
  const nowIso = new Date().toISOString();

  const nextGenome: EngineGenome = {
    ...current,
    version: nextVersion,
    generation: nextGeneration,
    updatedAt: nowIso,
    formatWeights: normalizedFormat,
    hookWeights: normalizedHook,
    targetShortDurationSec: durationTuning.nextTargetSec,
    shortsPerEpisode: nextShortsPerEpisode,
    promptDirectives: nextDirectives.slice(-6),
  };

  const primaryDeficit = evaluation.deficits[0];
  const hypothesis = primaryDeficit
    ? `Targeting ${primaryDeficit.label} gap (-${primaryDeficit.gap}%) with ${durationTuning.nextTargetSec}s serialized cuts and rebalanced hooks for Cycle ${snapshot.cycleNumber + 1}.`
    : `Expanding serialized Short target to ${durationTuning.nextTargetSec}s based on strong ${durationTuning.retentionRatioPct}% retention.`;

  const record: RsiMutationRecord = {
    id: `mut-${Date.now()}-${nextGeneration}`,
    fromVersion: current.version,
    toVersion: nextVersion,
    timestamp: nowIso,
    triggerDeficits:
      triggerDeficits.length > 0
        ? triggerDeficits
        : [`Short Retention Ratio: ${durationTuning.retentionRatioPct}% (expansion window)`],
    changesSummary: Array.from(new Set(changesSummary)),
    hypothesis,
    previousGenome: current,
    nextGenome,
  };

  return { mutated: true, nextGenome, record };
}

export function selectWeightedFormat(
  weights: FormatWeights,
  seedIndex: number
): 'Mini-Documentary' | 'The Psychology Minute' | 'Interactive You Decide' | 'Cold Case Crowd Solve' {
  const entries: Array<{
    name: 'Mini-Documentary' | 'The Psychology Minute' | 'Interactive You Decide' | 'Cold Case Crowd Solve';
    weight: number;
  }> = [
    { name: 'Mini-Documentary', weight: weights.miniDocumentary },
    { name: 'The Psychology Minute', weight: weights.psychologyMinute },
    { name: 'Interactive You Decide', weight: weights.youDecide },
    { name: 'Cold Case Crowd Solve', weight: weights.crowdSolve },
  ];
  const total = entries.reduce((sum, e) => sum + e.weight, 0) || 100;
  const bucket = (seedIndex * 37 + 13) % total;
  let cumulative = 0;
  for (const entry of entries) {
    cumulative += entry.weight;
    if (bucket < cumulative) return entry.name;
  }
  return entries[0].name;
}

export function estimateRuntimeFootprint(config: RuntimeConfig): {
  localRamGb: number;
  estimatedCycleSeconds: number;
  estimatedMonthlyCostLabel: string;
  efficiencyGrade: string;
} {
  if (config.provider === 'gemini-cloud') {
    const isLite = config.geminiModel === 'gemini-3.1-flash-lite';
    return {
      localRamGb: 0.05,
      estimatedCycleSeconds: isLite ? 11 : 20,
      estimatedMonthlyCostLabel: isLite
        ? '~$0.03–$0.08 / ep (Audio + Shorts)'
        : '~$0.10 / ep (Audio + Shorts)',
      efficiencyGrade: 'Zero Local RAM · Hybrid Podcast + FFmpeg Shorts',
    };
  }

  const matched =
    OLLAMA_LOW_RAM_MODELS.find((m) => m.id === config.ollamaModel) ?? OLLAMA_LOW_RAM_MODELS[1];
  return {
    localRamGb: matched.ramGb,
    estimatedCycleSeconds: Math.round(matched.ramGb * 14),
    estimatedMonthlyCostLabel: '$0.00 / mo (100% Local Ollama + FFmpeg)',
    efficiencyGrade: matched.ramGb <= 2.2 ? 'Low-RAM Quantized Local' : 'Standard Local',
  };
}

export function generateStandaloneDaemonCode(
  genome: EngineGenome,
  config: RuntimeConfig
): string {
  const useOllama = config.provider === 'ollama-local';
  const intervalMs = Math.max(1, config.cycleIntervalHours) * 60 * 60 * 1000;

  return `#!/usr/bin/env node
/**
 * REWINDAI-DEV — The Empathic Detective Hybrid Autonomous 24h RSI Engine
 * Architecture: 8-12m Audio-First Podcast Anchor -> Serialized ${genome.targetShortDurationSec}s Short-Form Video Series
 * Generated from Genome ${genome.version} (${config.provider})
 * Run locally with minimal RAM: node rewind-engine-daemon.mjs
 * Optional MP4 assembly: requires ffmpeg in PATH for 9:16 short-form video rendering.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const RUNTIME = ${JSON.stringify(
    {
      provider: config.provider,
      ollamaUrl: config.ollamaUrl,
      ollamaModel: config.ollamaModel,
      geminiModel: config.geminiModel,
      cycleIntervalMs: intervalMs,
      autoMutateOnDeficit: config.autoMutateOnDeficit,
    },
    null,
    2
  )};

let genome = ${JSON.stringify(genome, null, 2)};

async function callModel(prompt) {
${
  useOllama
    ? `  const res = await fetch(\`\${RUNTIME.ollamaUrl}/api/generate\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: RUNTIME.ollamaModel,
      prompt,
      format: 'json',
      stream: false,
      options: { num_ctx: 4096 }, // Keeps RAM footprint under 2.4 GB
    }),
  });
  if (!res.ok) throw new Error(\`Ollama error: \${res.status}\`);
  const data = await res.json();
  return JSON.parse(data.response);`
    : `  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Set GEMINI_API_KEY in environment');
  const res = await fetch(
    \`https://generativelanguage.googleapis.com/v1beta/models/\${RUNTIME.geminiModel}:generateContent?key=\${apiKey}\`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) throw new Error(\`Gemini API error: \${res.status}\`);
  const data = await res.json();
  return JSON.parse(data.candidates[0].content.parts[0].text);`
}
}

/**
 * Low-cost MP4 Short Assembler (CPU-only FFmpeg):
 * Combines a rendered narration .wav + atmospheric slate backdrop into a 1080x1920 vertical MP4.
 */
async function renderShortToMp4(audioWavPath, headlineText, outputMp4Path) {
  const safeText = headlineText.replace(/[':]/g, '');
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi', '-i', 'color=c=#0D1117:s=1080x1920:r=30',
    '-i', audioWavPath,
    '-vf', \`drawtext=text='\${safeText}':fontcolor=#EDF2F7:fontsize=54:x=(w-text_w)/2:y=(h-text_h)/2\`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage',
    '-c:a', 'aac', '-b:a', '128k', '-shortest',
    outputMp4Path,
  ]);
}

/**
 * Writes an Apple Podcasts / Spotify / YouTube Podcasts compatible RSS 2.0 feed
 * automatically after every 24h autonomous episode cycle.
 */
async function writePodcastRssFeed(outDir, episodes) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const items = episodes
    .map(
      (ep) => \`    <item>
      <title>\${esc(\`S\${String(ep.seasonNumber).padStart(2, '0')}E\${String(ep.episodeNumber).padStart(2, '0')}: \${ep.title}\`)}</title>
      <description>\${esc(ep.description)}</description>
      <guid isPermaLink="false">rewind-ep-\${ep.cycleNum}</guid>
      <pubDate>\${new Date(ep.createdAt).toUTCString()}</pubDate>
      <itunes:season>\${ep.seasonNumber}</itunes:season>
      <itunes:episode>\${ep.episodeNumber}</itunes:episode>
      <itunes:explicit>false</itunes:explicit>
    </item>\`
    )
    .join('\\n');

  const xml = \`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>The Empathic Detective</title>
    <language>en-us</language>
    <description>Autonomous dual-host psychological podcast backed by serialized 45-60s video parts.</description>
    <itunes:explicit>false</itunes:explicit>
\${items}
  </channel>
</rss>\`;
  await fs.writeFile(path.join(outDir, 'podcast-feed.xml'), xml);
}

const publishedEpisodes = [];

async function run24HourCycle(cycleNum) {
  const seasonNumber = Math.floor((cycleNum - 1) / 8) + 1;
  const episodeNumber = ((cycleNum - 1) % 8) + 1;
  console.log(\`[Cycle #\${cycleNum}] Building S\${String(seasonNumber).padStart(2, '0')}·E\${String(episodeNumber).padStart(2, '0')} under Genome \${genome.version} (Short cut: \${genome.targetShortDurationSec}s)\`);

  const prompt = \`You are the autonomous editorial engine for The Empathic Detective.
Hybrid Architecture:
1. Anchor Asset: \${genome.podcastTargetMin}-minute dual-host autonomous podcast (Marcus & Elena) structured in 4 movements.
2. Video Distribution: Condense the podcast into \${genome.shortsPerEpisode} serialized vertical Shorts, each strictly \${genome.targetShortDurationSec} seconds (~\${Math.round(genome.targetShortDurationSec * 2.2)} spoken words) with a cliffhanger bridge to the next part.
Ethics rule: Protect victim dignity, zero gore, explain psychology without excusing harm.
Active Directives: \${genome.promptDirectives.join(' | ')}
Return JSON with: title, seriesArcTitle, psychologicalMechanism, emotionalHook, psychologicalDiscovery, ethicalReflection, humanTruth, podcastDialogue (array of { speaker: "Marcus"|"Elena", line }), serializedShorts (array of { partNumber, title, captionHeadline, spokenScript, cliffhangerBridge }), ethicsPassed (boolean).\`;

  const output = await callModel(prompt);
  const outDir = path.resolve('./output_queue');
  await fs.mkdir(outDir, { recursive: true });
  const file = path.join(outDir, \`S\${String(seasonNumber).padStart(2, '0')}E\${String(episodeNumber).padStart(2, '0')}-cycle-\${cycleNum}.json\`);
  await fs.writeFile(
    file,
    JSON.stringify({ cycleNum, seasonNumber, episodeNumber, targetShortDurationSec: genome.targetShortDurationSec, genomeVersion: genome.version, output }, null, 2)
  );
  if (output.ethicsPassed !== false) {
    publishedEpisodes.unshift({
      cycleNum,
      seasonNumber,
      episodeNumber,
      title: output.title || \`Episode \${episodeNumber}\`,
      description: output.emotionalHook || '',
      createdAt: new Date().toISOString(),
    });
    await writePodcastRssFeed(outDir, publishedEpisodes);
  }
  console.log(\`[Cycle #\${cycleNum}] Saved Hybrid Podcast + RSS Feed + Serialized Shorts -> \${file}\`);
}

let cycle = 1;
async function loop() {
  try {
    await run24HourCycle(cycle++);
  } catch (err) {
    console.error('[Engine Error]', err.message);
  }
}

console.log(\`REWINDAI-DEV Hybrid Engine initialized (\${RUNTIME.provider}). Short target: \${genome.targetShortDurationSec}s | Interval: \${RUNTIME.cycleIntervalMs / 3600000}h\`);
loop();
setInterval(loop, RUNTIME.cycleIntervalMs);
`;
}
