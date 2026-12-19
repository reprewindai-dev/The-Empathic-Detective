import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Gamepad2, Loader2, Server } from 'lucide-react';
import type { EngineGenome, RuntimeConfig } from '../types/engine';
import {
  estimateRuntimeFootprint,
  generateStandaloneDaemonCode,
  OLLAMA_LOW_RAM_MODELS,
} from '../utils/rsiEngine';
import {
  generateN8nWorkflowJson,
  generateWslWindowsBootstrapScript,
} from '../utils/automationExports';

interface RuntimeExportViewProps {
  genome: EngineGenome;
  runtimeConfig: RuntimeConfig;
  onUpdateRuntime: (next: RuntimeConfig) => void;
}

type ExportArtifactTab = 'n8n' | 'wsl' | 'daemon';

export function RuntimeExportView({
  genome,
  runtimeConfig,
  onUpdateRuntime,
}: RuntimeExportViewProps) {
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeStatus, setProbeStatus] = useState<{
    ok: boolean;
    message: string;
    models?: string[];
  } | null>(null);
  const [activeExportTab, setActiveExportTab] = useState<ExportArtifactTab>('n8n');
  const [copiedScript, setCopiedScript] = useState(false);

  const footprint = estimateRuntimeFootprint(runtimeConfig);
  const daemonCode = generateStandaloneDaemonCode(genome, runtimeConfig);
  const n8nJson = generateN8nWorkflowJson(genome, runtimeConfig);
  const wslScript = generateWslWindowsBootstrapScript(genome, runtimeConfig);

  const activeArtifact =
    activeExportTab === 'n8n'
      ? {
          filename: 'rewind-engine-n8n-workflow.json',
          mimeType: 'application/json;charset=utf-8',
          subtitle:
            'Import directly into local n8n (Workflows → Import from File) for 24h scheduling, Ethics Gate, WSL2 FFmpeg MP4, YouTube upload & RSI tuning.',
          content: n8nJson,
        }
      : activeExportTab === 'wsl'
        ? {
            filename: 'setup-wsl-windows.sh',
            mimeType: 'text/x-shellscript;charset=utf-8',
            subtitle:
              'Run inside WSL2 Ubuntu (bash setup-wsl-windows.sh) to bridge Windows GPU Ollama + NVENC encoder with 24/7 Ubuntu n8n/pm2 automation.',
            content: wslScript,
          }
        : {
            filename: 'rewind-engine-daemon.mjs',
            mimeType: 'text/javascript;charset=utf-8',
            subtitle:
              'Drop into REWINDAI-DEV and run via node rewind-engine-daemon.mjs — includes FFmpeg 9:16 MP4 builder + auto Podcast RSS XML.',
            content: daemonCode,
          };

  const handleProbeOllama = async () => {
    setProbeLoading(true);
    setProbeStatus(null);
    try {
      const response = await fetch('/api/engine/ollama-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ollamaUrl: runtimeConfig.ollamaUrl }),
      });
      const data = await response.json();
      if (!response.ok || !data.reachable) {
        setProbeStatus({
          ok: false,
          message: data.error || 'Could not reach local Ollama server.',
        });
      } else {
        setProbeStatus({
          ok: true,
          message: `Connected to ${data.origin}. Found ${data.models.length} installed model(s).`,
          models: data.models,
        });
      }
    } catch (err) {
      setProbeStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Probe request failed.',
      });
    } finally {
      setProbeLoading(false);
    }
  };

  const handleCopyArtifact = async () => {
    try {
      await navigator.clipboard.writeText(activeArtifact.content);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadArtifact = () => {
    const blob = new Blob([activeArtifact.content], { type: activeArtifact.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeArtifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="border-b border-[#2A313C] pb-6">
        <p className="text-xs font-medium text-[#9AA5B1]">
          Local-First Compute &amp; Automation · n8n · WSL2 Ubuntu + Windows GPU · Cloud Gemini
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#EDF2F7]">
          Runtime &amp; Local Automation Export
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9AA5B1]">
          Choose zero-RAM Cloud Gemini or quantized local Ollama (1.6–2.4 GB), then export a one-click <strong>n8n workflow JSON</strong>, a unified <strong>WSL2/Ubuntu + Windows GPU runner</strong>, or the standalone Node daemon for REWINDAI-DEV.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 5 cols: Runtime Provider & Efficiency Controls */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <h2 className="text-base font-semibold text-[#EDF2F7]">Execution Backend</h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateRuntime({ ...runtimeConfig, provider: 'gemini-cloud' })
                }
                aria-pressed={runtimeConfig.provider === 'gemini-cloud'}
                className={`rounded-md border p-4 text-left transition-colors ${
                  runtimeConfig.provider === 'gemini-cloud'
                    ? 'border-[#F59E0B] bg-[#D97706]/10'
                    : 'border-[#2A313C] bg-[#0D1117] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-sm font-semibold text-[#EDF2F7]">Cloud Gemini API</p>
                <p className="mt-1 text-xs text-[#9AA5B1]">
                  0 MB local RAM · Search-grounded discovery · Runs live in browser &amp; n8n.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateRuntime({ ...runtimeConfig, provider: 'ollama-local' })
                }
                aria-pressed={runtimeConfig.provider === 'ollama-local'}
                className={`rounded-md border p-4 text-left transition-colors ${
                  runtimeConfig.provider === 'ollama-local'
                    ? 'border-[#F59E0B] bg-[#D97706]/10'
                    : 'border-[#2A313C] bg-[#0D1117] hover:border-[#8B949E]'
                }`}
              >
                <p className="text-sm font-semibold text-[#EDF2F7]">Local Ollama (Low-RAM)</p>
                <p className="mt-1 text-xs text-[#9AA5B1]">
                  100% free local inference on Windows GPU (1.6–2.4 GB RAM) bridged to WSL2.
                </p>
              </button>
            </div>

            {runtimeConfig.provider === 'gemini-cloud' ? (
              <div className="mt-5 space-y-4 border-t border-[#2A313C] pt-5">
                <div>
                  <label htmlFor="gemini-model-select" className="block text-xs font-medium text-[#9AA5B1]">
                    Cloud Model Tier
                  </label>
                  <select
                    id="gemini-model-select"
                    value={runtimeConfig.geminiModel}
                    onChange={(e) =>
                      onUpdateRuntime({
                        ...runtimeConfig,
                        geminiModel: e.target.value as RuntimeConfig['geminiModel'],
                      })
                    }
                    className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 text-sm text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                  >
                    <option value="gemini-3.1-flash-lite">
                      gemini-3.1-flash-lite (Fastest · Lowest Cost · High Volume)
                    </option>
                    <option value="gemini-4-hydrogen">
                      gemini-4-hydrogen (Deeper Narrative Nuance + Search Grounding)
                    </option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4 border-t border-[#2A313C] pt-5">
                <div>
                  <label htmlFor="ollama-url-input" className="block text-xs font-medium text-[#9AA5B1]">
                    Local Ollama Endpoint (localhost / 127.0.0.1 only)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="ollama-url-input"
                      type="text"
                      value={runtimeConfig.ollamaUrl}
                      onChange={(e) =>
                        onUpdateRuntime({ ...runtimeConfig, ollamaUrl: e.target.value })
                      }
                      className="flex-1 rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 font-mono text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleProbeOllama}
                      disabled={probeLoading}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#2A313C] px-3.5 py-2 text-xs font-semibold text-[#EDF2F7] whitespace-nowrap shrink-0 hover:bg-[#3A4454] disabled:opacity-60"
                    >
                      {probeLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Server className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Test Connection</span>
                    </button>
                  </div>
                </div>

                {probeStatus && (
                  <p
                    role="status"
                    className={`text-xs ${probeStatus.ok ? 'text-[#34D399]' : 'text-[#FDA4AF]'}`}
                  >
                    {probeStatus.message}
                  </p>
                )}

                <div>
                  <label htmlFor="ollama-model-select" className="block text-xs font-medium text-[#9AA5B1]">
                    Low-RAM Quantized Model Preset
                  </label>
                  <select
                    id="ollama-model-select"
                    value={runtimeConfig.ollamaModel}
                    onChange={(e) =>
                      onUpdateRuntime({ ...runtimeConfig, ollamaModel: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 font-mono text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                  >
                    {OLLAMA_LOW_RAM_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id} — {m.label} (~{m.ramGb.toFixed(1)} GB RAM)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Autonomous Schedule & Auto-RSI Policy */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#2A313C] pt-5 sm:grid-cols-2">
              <div>
                <label htmlFor="cycle-interval-select" className="block text-xs font-medium text-[#9AA5B1]">
                  Lifecycle Cadence
                </label>
                <select
                  id="cycle-interval-select"
                  value={runtimeConfig.cycleIntervalHours}
                  onChange={(e) =>
                    onUpdateRuntime({
                      ...runtimeConfig,
                      cycleIntervalHours: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 text-xs text-[#EDF2F7]"
                >
                  <option value={24}>Every 24 Hours (Standard Daily Cycle)</option>
                  <option value={12}>Every 12 Hours (Accelerated Test)</option>
                  <option value={6}>Every 6 Hours (Rapid Cohort Sprint)</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateRuntime({
                      ...runtimeConfig,
                      autoMutateOnDeficit: !runtimeConfig.autoMutateOnDeficit,
                    })
                  }
                  aria-pressed={runtimeConfig.autoMutateOnDeficit}
                  className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    runtimeConfig.autoMutateOnDeficit
                      ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]'
                      : 'border-[#2A313C] bg-[#0D1117] text-[#9AA5B1]'
                  }`}
                >
                  Auto-Mutate on Deficit: {runtimeConfig.autoMutateOnDeficit ? 'Enabled' : 'Off'}
                </button>
              </div>
            </div>
          </div>

          {/* Resource Footprint Summary */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <h2 className="text-base font-semibold text-[#EDF2F7]">
              Estimated Resource Footprint
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[#8B949E]">Local RAM</dt>
                <dd
                  data-testid="runtime-ram-estimate"
                  className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#EDF2F7]"
                >
                  {footprint.localRamGb < 0.1
                    ? '0 MB'
                    : `${footprint.localRamGb.toFixed(1)} GB`}
                </dd>
              </div>
              <div>
                <dt className="text-[#8B949E]">Cycle Time</dt>
                <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#EDF2F7]">
                  ~{footprint.estimatedCycleSeconds}s
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#8B949E]">Cost &amp; Efficiency Profile</dt>
                <dd className="mt-1 font-mono text-sm font-medium text-[#34D399]">
                  {footprint.estimatedMonthlyCostLabel}
                </dd>
                <dd className="mt-0.5 text-[11px] text-[#9AA5B1]">{footprint.efficiencyGrade}</dd>
              </div>
            </dl>
          </div>

          {/* Interactive Companion Game Funnel (Google Labs Pillowfort) */}
          <div
            data-testid="companion-game-config-card"
            className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A313C] pb-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#EDF2F7]">
                  Companion Game Funnel (Pillowfort)
                </h2>
              </div>
              <button
                type="button"
                aria-pressed={runtimeConfig.companionGame.enabled}
                onClick={() =>
                  onUpdateRuntime({
                    ...runtimeConfig,
                    companionGame: {
                      ...runtimeConfig.companionGame,
                      enabled: !runtimeConfig.companionGame.enabled,
                    },
                  })
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  runtimeConfig.companionGame.enabled
                    ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]'
                    : 'border-[#2A313C] bg-[#0D1117] text-[#9AA5B1]'
                }`}
              >
                {runtimeConfig.companionGame.enabled ? 'Auto-Inject On' : 'Auto-Inject Off'}
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#9AA5B1]">
              Links your playable Google Labs Pillowfort game into every YouTube Short description, Podcast RSS episode, 9:16 end-card, and exported n8n workflow.
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label htmlFor="companion-play-url" className="block font-medium text-[#9AA5B1]">
                  Pillowfort Play URL
                </label>
                <input
                  id="companion-play-url"
                  type="url"
                  value={runtimeConfig.companionGame.playUrl}
                  onChange={(e) =>
                    onUpdateRuntime({
                      ...runtimeConfig,
                      companionGame: {
                        ...runtimeConfig.companionGame,
                        playUrl: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 font-mono text-[11px] text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="companion-remix-url" className="block font-medium text-[#9AA5B1]">
                  Pillowfort Remix / Title URL
                </label>
                <input
                  id="companion-remix-url"
                  type="url"
                  value={runtimeConfig.companionGame.remixUrl}
                  onChange={(e) =>
                    onUpdateRuntime({
                      ...runtimeConfig,
                      companionGame: {
                        ...runtimeConfig.companionGame,
                        remixUrl: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 font-mono text-[11px] text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {runtimeConfig.companionGame.playUrl && (
                  <a
                    href={runtimeConfig.companionGame.playUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#F59E0B] hover:underline"
                  >
                    <span>Open Play Link</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {runtimeConfig.companionGame.remixUrl && (
                  <a
                    href={runtimeConfig.companionGame.remixUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#CBD5E1] hover:underline"
                  >
                    <span>Open Remix / Title Page</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Right 7 cols: 3-Way Local Automation Export Hub (n8n JSON / WSL2+Windows / Node Daemon) */}
        <section className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6 lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A313C] pb-4">
            <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#2A313C] bg-[#0D1117] p-1">
              {(
                [
                  { id: 'n8n', label: 'n8n Workflow (.json)' },
                  { id: 'wsl', label: 'WSL2 + Windows (.sh)' },
                  { id: 'daemon', label: 'Node Daemon (.mjs)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveExportTab(tab.id);
                    setCopiedScript(false);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeExportTab === tab.id
                      ? 'bg-[#D97706] text-[#0D1117] font-semibold'
                      : 'text-[#9AA5B1] hover:text-[#EDF2F7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyArtifact}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] hover:border-[#8B949E]"
              >
                {copiedScript ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadArtifact}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="mt-3">
            <p className="font-mono text-xs font-semibold text-[#F59E0B]">
              {activeArtifact.filename}
            </p>
            <p className="mt-1 text-xs text-[#9AA5B1]">{activeArtifact.subtitle}</p>
          </div>

          <pre
            data-testid="export-artifact-preview"
            className="mt-4 flex-1 overflow-auto rounded-md border border-[#2A313C] bg-[#0D1117] p-4 font-mono text-[11px] leading-relaxed text-[#CBD5E1] max-h-[520px]"
          >
            <code>{activeArtifact.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
