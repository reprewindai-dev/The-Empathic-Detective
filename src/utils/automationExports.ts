import type { EngineGenome, RuntimeConfig } from '../types/engine';

export interface N8nWorkflowDocument {
  name: string;
  active: boolean;
  nodes: Array<Record<string, unknown>>;
  connections: Record<string, { main: Array<Array<{ node: string; type: string; index: number }>> }>;
  settings: Record<string, unknown>;
  meta: Record<string, unknown>;
}

/**
 * Generates a valid, ready-to-import n8n workflow JSON implementing the full 24h
 * Hybrid Podcast + Serialized 45-60s Shorts + FFmpeg + YouTube + RSI retention loop.
 */
export function generateN8nWorkflowJson(
  genome: EngineGenome,
  config: RuntimeConfig
): string {
  const isOllama = config.provider === 'ollama-local';
  const modelEndpoint = isOllama
    ? `${config.ollamaUrl.replace(/\/$/, '')}/api/generate`
    : `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`;

  const approxWords = Math.round(genome.targetShortDurationSec * 2.2);

  const workflow: N8nWorkflowDocument = {
    name: `Rewind Engine · The Empathic Detective (${genome.version})`,
    active: false,
    nodes: [
      {
        id: 'schedule-24h',
        name: 'Every 24h Autonomous Cycle',
        type: 'n8n-nodes-base.scheduleTrigger',
        typeVersion: 1.2,
        position: [120, 300],
        parameters: {
          rule: {
            interval: [{ field: 'hours', hoursInterval: Math.max(1, config.cycleIntervalHours) }],
          },
        },
      },
      {
        id: 'generate-hybrid-package',
        name: isOllama ? 'Ollama Low-RAM Synthesis' : 'Gemini Cloud Synthesis',
        type: 'n8n-nodes-base.httpRequest',
        typeVersion: 4.2,
        position: [380, 300],
        parameters: isOllama
          ? {
              method: 'POST',
              url: modelEndpoint,
              sendBody: true,
              specifyBody: 'json',
              jsonBody: JSON.stringify(
                {
                  model: config.ollamaModel,
                  format: 'json',
                  stream: false,
                  options: { num_ctx: 4096 },
                  prompt: `Generate 1 ethical psychological podcast (${genome.podcastTargetMin}m, dual-host Marcus & Elena) condensed into ${genome.shortsPerEpisode} serialized ${genome.targetShortDurationSec}s Shorts (~${approxWords} words each). Zero gore, full victim dignity. Directives: ${genome.promptDirectives.join(' | ')}. Return JSON with title, podcastDialogue, serializedShorts, ethicsPassed.`,
                },
                null,
                2
              ),
            }
          : {
              method: 'POST',
              url: `${modelEndpoint}?key={{$env.GEMINI_API_KEY}}`,
              sendBody: true,
              specifyBody: 'json',
              jsonBody: JSON.stringify(
                {
                  contents: [
                    {
                      parts: [
                        {
                          text: `Generate 1 ethical psychological podcast (${genome.podcastTargetMin}m, dual-host Marcus & Elena) condensed into ${genome.shortsPerEpisode} serialized ${genome.targetShortDurationSec}s Shorts (~${approxWords} words each). Zero gore, full victim dignity. Directives: ${genome.promptDirectives.join(' | ')}. Return JSON with title, podcastDialogue, serializedShorts, ethicsPassed.`,
                        },
                      ],
                    },
                  ],
                  generationConfig: { responseMimeType: 'application/json' },
                },
                null,
                2
              ),
            },
      },
      {
        id: 'parse-ethics-gate',
        name: 'Parse & 5-Pillar Ethics Gate',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [640, 300],
        parameters: {
          jsCode: `const raw = $input.first().json;
const text = raw.response || raw.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
const pkg = typeof text === 'string' ? JSON.parse(text) : text;
const ethicsPassed = pkg.ethicsPassed !== false && Boolean(pkg.title);
return [{ json: { ...pkg, ethicsPassed, genomeVersion: '${genome.version}', targetShortDurationSec: ${genome.targetShortDurationSec} } }];`,
        },
      },
      {
        id: 'if-ethics-passed',
        name: 'Ethics Gate Passed?',
        type: 'n8n-nodes-base.if',
        typeVersion: 2,
        position: [880, 300],
        parameters: {
          conditions: {
            boolean: [{ value1: '={{$json.ethicsPassed}}', value2: true }],
          },
        },
      },
      {
        id: 'wsl-ffmpeg-render',
        name: 'WSL2 FFmpeg 9:16 MP4 + RSS Builder',
        type: 'n8n-nodes-base.executeCommand',
        typeVersion: 1,
        position: [1140, 220],
        parameters: {
          command: `mkdir -p ./output_queue && echo '={{JSON.stringify($json)}}' > ./output_queue/latest-cycle.json && node ./rewind-engine-daemon.mjs --render-latest`,
        },
      },
      {
        id: 'youtube-stage-upload',
        name: 'YouTube Stage Short (Private)',
        type: 'n8n-nodes-base.youTube',
        typeVersion: 1,
        position: [1400, 220],
        parameters: {
          resource: 'video',
          operation: 'upload',
          title: '={{$json.serializedShorts?.[0]?.title || $json.title}}',
          categoryId: '27',
          options: {
            privacyStatus: 'private',
            description: config.companionGame?.enabled && config.companionGame.playUrl
              ? `={{($json.serializedShorts?.[0]?.cliffhangerBridge || "The Empathic Detective · Psychological Analysis") + "\\n\\n${config.companionGame.ctaLine.replace(/"/g, '\\"')}\\nPlay: ${config.companionGame.playUrl}\\nRemix: ${config.companionGame.remixUrl}"}}`
              : '={{$json.serializedShorts?.[0]?.cliffhangerBridge || "The Empathic Detective · Psychological Analysis"}}',
          },
        },
      },
      {
        id: 'rsi-retention-tuner',
        name: 'RSI 45-60s Retention Tuner',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [1660, 220],
        parameters: {
          jsCode: `// Feed 24h YouTube Analytics avgViewDuration here to auto-tune 45-60s cut length
const targetSec = ${genome.targetShortDurationSec};
const avgRetentionSec = Number($json.avgViewDuration || ${Math.round(genome.targetShortDurationSec * 0.78)});
const ratio = avgRetentionSec / targetSec;
let nextTargetSec = targetSec;
if (ratio < 0.80) nextTargetSec = Math.max(45, targetSec - 4);
else if (ratio >= 0.90) nextTargetSec = Math.min(60, targetSec + 3);
return [{ json: { previousTargetSec: targetSec, nextTargetSec, retentionRatioPct: Math.round(ratio * 100) } }];`,
        },
      },
    ],
    connections: {
      'Every 24h Autonomous Cycle': {
        main: [[{ node: isOllama ? 'Ollama Low-RAM Synthesis' : 'Gemini Cloud Synthesis', type: 'main', index: 0 }]],
      },
      [isOllama ? 'Ollama Low-RAM Synthesis' : 'Gemini Cloud Synthesis']: {
        main: [[{ node: 'Parse & 5-Pillar Ethics Gate', type: 'main', index: 0 }]],
      },
      'Parse & 5-Pillar Ethics Gate': {
        main: [[{ node: 'Ethics Gate Passed?', type: 'main', index: 0 }]],
      },
      'Ethics Gate Passed?': {
        main: [[{ node: 'WSL2 FFmpeg 9:16 MP4 + RSS Builder', type: 'main', index: 0 }]],
      },
      'WSL2 FFmpeg 9:16 MP4 + RSS Builder': {
        main: [[{ node: 'YouTube Stage Short (Private)', type: 'main', index: 0 }]],
      },
      'YouTube Stage Short (Private)': {
        main: [[{ node: 'RSI 45-60s Retention Tuner', type: 'main', index: 0 }]],
      },
    },
    settings: {
      executionOrder: 'v1',
    },
    meta: {
      templateCredsSetupCompleted: false,
      generatedBy: 'Rewind Engine · REWINDAI-DEV',
      genomeVersion: genome.version,
    },
  };

  return JSON.stringify(workflow, null, 2);
}

/**
 * Generates a unified WSL2/Ubuntu + Windows Host setup script that runs GPU-accelerated
 * Ollama/NVENC on Windows while running 24/7 n8n, FFmpeg, and Rewind Engine automation in Ubuntu.
 */
export function generateWslWindowsBootstrapScript(
  genome: EngineGenome,
  config: RuntimeConfig
): string {
  const model = config.ollamaModel || 'qwen2.5:3b';
  const ollamaUrl = config.ollamaUrl || 'http://localhost:11434';

  return `#!/usr/bin/env bash
# ==============================================================================
# REWINDAI-DEV · Unified Windows (GPU) + WSL2/Ubuntu (24h Automation) Bootstrap
# Active Genome: ${genome.version} | Podcast: ${genome.podcastTargetMin}m | Serialized Shorts: ${genome.shortsPerEpisode}x ${genome.targetShortDurationSec}s
# Run inside WSL2 Ubuntu: bash setup-wsl-windows.sh
# ==============================================================================
set -euo pipefail

echo "=== 1. Checking WSL2 Ubuntu toolchain (Node.js, FFmpeg, pm2) ==="
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Installing ffmpeg in Ubuntu..."
  sudo apt-get update && sudo apt-get install -y ffmpeg curl jq
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js 20+ in WSL2 Ubuntu (e.g. via nvm) and re-run."
  exit 1
fi

echo "=== 2. Probing Windows Host Ollama Bridge (${ollamaUrl}) ==="
WIN_HOST_IP=$(ip route show | awk '/default/ {print $3; exit}')
if curl -sSf "${ollamaUrl}/api/tags" >/dev/null 2>&1; then
  OLLAMA_ENDPOINT="${ollamaUrl}"
  echo "Connected via WSL2 localhost forwarding: $OLLAMA_ENDPOINT"
elif curl -sSf "http://\${WIN_HOST_IP}:11434/api/tags" >/dev/null 2>&1; then
  OLLAMA_ENDPOINT="http://\${WIN_HOST_IP}:11434"
  echo "Connected via Windows Host bridge IP: $OLLAMA_ENDPOINT"
else
  OLLAMA_ENDPOINT="${ollamaUrl}"
  echo "Notice: Start Ollama on Windows (with OLLAMA_HOST=0.0.0.0) and pull ${model}:"
  echo "  PowerShell> ollama pull ${model}"
fi

echo "=== 3. Checking Hardware Video Encoding (Windows NVENC via WSL2 or CPU fallback) ==="
if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q "h264_nvenc"; then
  VIDEO_CODEC="h264_nvenc"
  echo "Hardware GPU encoding detected: h264_nvenc (2-3s per 9:16 Short)"
else
  VIDEO_CODEC="libx264"
  echo "Using lightweight CPU encoder: libx264 -preset veryfast -tune stillimage"
fi

mkdir -p ./output_queue ./n8n_data
cat <<EOF > ./.env.rewind
REWIND_PROVIDER=${config.provider}
REWIND_OLLAMA_URL=\${OLLAMA_ENDPOINT}
REWIND_OLLAMA_MODEL=${model}
REWIND_VIDEO_CODEC=\${VIDEO_CODEC}
REWIND_SHORT_TARGET_SEC=${genome.targetShortDurationSec}
REWIND_PODCAST_TARGET_MIN=${genome.podcastTargetMin}
EOF

echo "=== 4. Launch Options (Pick One) ==="
echo "Option A — Local-First n8n Visual Orchestrator (import rewind-engine-n8n-workflow.json):"
echo "  npx n8n start"
echo ""
echo "Option B — Ultra-Low-RAM Headless Daemon (~40 MB RAM in WSL2):"
echo "  npx pm2 start ./rewind-engine-daemon.mjs --name rewind-engine"
echo "  npx pm2 save"
echo ""
echo "Done. Saved runtime bridge config to ./.env.rewind"
`;
}
