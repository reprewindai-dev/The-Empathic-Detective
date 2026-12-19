import { ArrowRight, Pause, Play, RefreshCw } from 'lucide-react';
import type {
  AutonomousOutputPackage,
  CycleLogEntry,
  CycleStageId,
  CycleStageStatus,
  EngineGenome,
  EngineView,
  RsiMutationRecord,
  RuntimeConfig,
  TelemetrySnapshot,
} from '../types/engine';
import {
  estimateRuntimeFootprint,
  evaluateTelemetryDeficits,
  KPI_TARGETS,
} from '../utils/rsiEngine';

interface CommandViewProps {
  genome: EngineGenome;
  runtimeConfig: RuntimeConfig;
  cycleCount: number;
  stageStatuses: Record<CycleStageId, CycleStageStatus>;
  isRunningCycle: boolean;
  cycleError: string;
  logs: CycleLogEntry[];
  outputQueue: AutonomousOutputPackage[];
  latestTelemetry: TelemetrySnapshot;
  mutations: RsiMutationRecord[];
  nextAutoLoopSeconds: number | null;
  onRunCycle: () => void;
  onToggleAutoLoop: () => void;
  onNavigate: (view: EngineView) => void;
}

const PIPELINE_STAGES: Array<{
  id: CycleStageId;
  window: string;
  name: string;
  responsibility: string;
}> = [
  {
    id: 'discover',
    window: '00:00 – 04:00',
    name: 'Signal & Topic Discovery',
    responsibility: 'Pulls grounded behavioral psychology angles aligned to active format weights.',
  },
  {
    id: 'synthesize',
    window: '04:00 – 08:00',
    name: 'Podcast Anchor & Serialized Shorts',
    responsibility: 'Drafts an 8–12m audio-first podcast anchor and condenses it into serialized 45–60s video parts.',
  },
  {
    id: 'ethics-gate',
    window: '08:00 – 12:00',
    name: 'Automated 5-Pillar Ethics Gate',
    responsibility: 'Verifies privacy, factual grounding, victim dignity, and zero-gore rules autonomously.',
  },
  {
    id: 'package',
    window: '12:00 – 16:00',
    name: 'Season Packaging & Audio Queue',
    responsibility: 'Assigns Season/Episode/Part codes, cliffhanger bridges, A/B titles, and TTS-ready scripts.',
  },
  {
    id: 'telemetry',
    window: '16:00 – 20:00',
    name: 'Retention & Series Return Check',
    responsibility: 'Compares podcast watch time, Short retention seconds, and Part 1→2 return against targets.',
  },
  {
    id: 'rsi-mutate',
    window: '20:00 – 24:00',
    name: 'RSI Pacing & Policy Mutation',
    responsibility: 'Auto-tunes Short cut length (45–60s), format weights, and prompts whenever retention lags.',
  },
];

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CommandView({
  genome,
  runtimeConfig,
  cycleCount,
  stageStatuses,
  isRunningCycle,
  cycleError,
  logs,
  outputQueue,
  latestTelemetry,
  mutations,
  nextAutoLoopSeconds,
  onRunCycle,
  onToggleAutoLoop,
  onNavigate,
}: CommandViewProps) {
  const telemetryEval = evaluateTelemetryDeficits(
    latestTelemetry,
    genome.targetShortDurationSec
  );
  const footprint = estimateRuntimeFootprint(runtimeConfig);
  const latestPackage = outputQueue[0] ?? null;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      {/* Control Plane Header */}
      <section className="flex flex-col gap-6 border-b border-[#2A313C] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9AA5B1]">
            Autonomous Channel Experiment · The Empathic Detective × REWINDAI-DEV
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#EDF2F7] sm:text-4xl">
            24-Hour Autonomous RSI Engine
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#9AA5B1]">
            Hybrid autonomous loop: synthesize one {genome.podcastTargetMin}-minute audio-first podcast anchor per episode, condense it into {genome.shortsPerEpisode} serialized {genome.targetShortDurationSec}s video parts (Seasons &amp; Series), and let RSI fine-tune cut duration (45–60s) from retention data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoLoop}
            aria-pressed={runtimeConfig.autoLoopActive}
            className={`inline-flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              runtimeConfig.autoLoopActive
                ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]'
                : 'border-[#2A313C] bg-[#161B22] text-[#EDF2F7] hover:border-[#8B949E]'
            }`}
          >
            {runtimeConfig.autoLoopActive ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Auto-Loop Active
                  {nextAutoLoopSeconds !== null ? ` (${formatCountdown(nextAutoLoopSeconds)})` : ''}
                </span>
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enable Auto-Loop</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRunCycle}
            disabled={isRunningCycle}
            className="inline-flex items-center gap-2 rounded-md bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-[#0D1117] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F59E0B] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isRunningCycle ? 'Executing Cycle...' : 'Execute Cycle Now'}</span>
          </button>
        </div>
      </section>

      {cycleError && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-xs text-[#FDA4AF]"
        >
          <strong>Cycle Execution Error:</strong> {cycleError}
        </div>
      )}

      {/* Key Operational Metrics Strip */}
      <section
        aria-label="Engine operational telemetry"
        className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-5"
      >
        <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-4">
          <p className="text-xs text-[#8B949E]">Active Genome</p>
          <p
            data-testid="active-genome-version"
            className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#EDF2F7]"
          >
            {genome.version}
          </p>
          <p className="mt-1 text-xs text-[#9AA5B1]">
            {mutations.length} RSI mutation{mutations.length === 1 ? '' : 's'} logged
          </p>
        </div>

        <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-4">
          <p className="text-xs text-[#8B949E]">Cycles Completed</p>
          <p
            data-testid="cycles-completed-count"
            className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#EDF2F7]"
          >
            {cycleCount}
          </p>
          <p className="mt-1 text-xs text-[#9AA5B1]">
            {outputQueue.length} autonomous packages queued
          </p>
        </div>

        <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-4">
          <p className="text-xs text-[#8B949E]">KPI Target Attainment</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#EDF2F7]">
            {telemetryEval.passingCount} / {telemetryEval.totalTargets}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              telemetryEval.deficits.length === 0 ? 'text-[#34D399]' : 'text-[#F59E0B]'
            }`}
          >
            {telemetryEval.deficits.length === 0
              ? 'All targets met'
              : `${telemetryEval.deficits.length} deficit${telemetryEval.deficits.length === 1 ? '' : 's'} triggering RSI`}
          </p>
        </div>

        <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-4">
          <p className="text-xs text-[#8B949E]">Compute Runtime</p>
          <p className="mt-1.5 truncate font-mono text-base font-semibold text-[#EDF2F7]">
            {runtimeConfig.provider === 'gemini-cloud'
              ? runtimeConfig.geminiModel
              : `ollama/${runtimeConfig.ollamaModel}`}
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-[#9AA5B1]">
            {footprint.localRamGb < 0.1
              ? '0 MB local RAM'
              : `~${footprint.localRamGb.toFixed(1)} GB local RAM`}
          </p>
        </div>

        <div className="col-span-2 rounded-lg border border-[#2A313C] bg-[#161B22] p-4 lg:col-span-1">
          <p className="text-xs text-[#8B949E]">Hybrid Short Cut</p>
          <p
            data-testid="command-short-duration"
            className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F59E0B]"
          >
            {genome.targetShortDurationSec}s
          </p>
          <p className="mt-1 text-xs text-[#9AA5B1]">
            {genome.podcastTargetMin}m podcast → {genome.shortsPerEpisode} parts
          </p>
        </div>
      </section>

      {/* Main Split: 6-Stage 24-Hour Lifecycle + Live Log / Latest Output */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 7 cols: 24-Hour Autonomous Pipeline */}
        <section aria-labelledby="lifecycle-heading" className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
            <h2 id="lifecycle-heading" className="text-lg font-semibold text-[#EDF2F7]">
              24-Hour Autonomous Lifecycle Pipeline
            </h2>
            <span className="font-mono text-xs text-[#8B949E]">6 Sequential Stages</span>
          </div>

          <div className="mt-4 divide-y divide-[#2A313C] rounded-lg border border-[#2A313C] bg-[#161B22]">
            {PIPELINE_STAGES.map((stage, idx) => {
              const status = stageStatuses[stage.id];
              const statusLabel =
                status === 'running'
                  ? 'Executing'
                  : status === 'completed'
                    ? 'Completed'
                    : status === 'failed'
                      ? 'Failed'
                      : 'Standby';
              const statusClass =
                status === 'running'
                  ? 'text-[#F59E0B]'
                  : status === 'completed'
                    ? 'text-[#34D399]'
                    : status === 'failed'
                      ? 'text-[#FDA4AF]'
                      : 'text-[#8B949E]';

              return (
                <div
                  key={stage.id}
                  className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-3">
                    <p className="font-mono text-xs tabular-nums text-[#8B949E]">
                      0{idx + 1} · {stage.window}
                    </p>
                  </div>
                  <div className="sm:col-span-7">
                    <p className="text-sm font-semibold text-[#EDF2F7]">{stage.name}</p>
                    <p className="mt-0.5 text-xs text-[#9AA5B1]">{stage.responsibility}</p>
                  </div>
                  <div className="sm:col-span-2 sm:text-right">
                    <span className={`font-mono text-xs font-medium ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Latest Generated Package Preview */}
          {latestPackage && (
            <div className="mt-6 rounded-lg border border-[#2A313C] bg-[#161B22] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A313C] pb-3">
                <p className="font-mono text-xs text-[#9AA5B1]">
                  Latest Output · S{String(latestPackage.seasonNumber).padStart(2, '0')}·E
                  {String(latestPackage.episodeNumber).padStart(2, '0')} ·{' '}
                  {latestPackage.podcastDurationMin}m Podcast →{' '}
                  {latestPackage.serializedShorts.length || latestPackage.shortFormDerivatives.length}{' '}
                  Parts ({latestPackage.targetShortDurationSec}s) · {latestPackage.genomeVersion}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('queue')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F59E0B] hover:underline"
                >
                  <span>Inspect Series &amp; Audio</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <h3 className="mt-3 text-base font-semibold text-[#EDF2F7]">
                {latestPackage.title}
              </h3>
              <p className="mt-1 text-xs text-[#9AA5B1]">
                {latestPackage.seriesArcTitle} · Mechanism: {latestPackage.psychologicalMechanism} · Ethics:{' '}
                <span
                  className={
                    latestPackage.ethicsVerdict.passed ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                  }
                >
                  {latestPackage.ethicsVerdict.passed ? 'Passed (5/5)' : 'Flagged'}
                </span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                {latestPackage.movements.emotionalHook}
              </p>
            </div>
          )}
        </section>

        {/* Right 5 cols: Active Policy Genome & Execution Log */}
        <aside className="space-y-6 lg:col-span-5">
          {/* Active Genome Allocation */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-5">
            <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">
                Active Genome Policy ({genome.version})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('rsi')}
                className="text-xs font-semibold text-[#F59E0B] hover:underline"
              >
                Tune in RSI Lab →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {[
                { label: 'Mini-Documentaries', pct: genome.formatWeights.miniDocumentary },
                { label: 'The Psychology Minute', pct: genome.formatWeights.psychologyMinute },
                { label: 'Interactive You Decide', pct: genome.formatWeights.youDecide },
                { label: 'Cold Case Crowd Solve', pct: genome.formatWeights.crowdSolve },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#CBD5E1]">{row.label}</span>
                    <span className="font-mono tabular-nums text-[#EDF2F7]">{row.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#2A313C]">
                    <div
                      className="h-full rounded-full bg-[#D97706] transition-all duration-200"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Latest KPI Snapshot mini-table */}
            <div className="mt-5 border-t border-[#2A313C] pt-4">
              <p className="text-xs font-semibold text-[#9AA5B1]">
                Latest 24h Telemetry vs. Targets
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {[
                  { label: 'Podcast Watch', actual: `${latestTelemetry.watchTimePct}%`, target: `${KPI_TARGETS.watchTimePct}%`, ok: latestTelemetry.watchTimePct >= KPI_TARGETS.watchTimePct },
                  { label: 'Short Retention', actual: `${latestTelemetry.shortRetentionSec}s`, target: `${Math.round(genome.targetShortDurationSec * 0.8)}s`, ok: telemetryEval.shortRetentionRatioPct >= KPI_TARGETS.shortRetentionRatioPct },
                  { label: 'Part 1→2 Return', actual: `${latestTelemetry.seriesCompletionPct}%`, target: `${KPI_TARGETS.seriesCompletionPct}%`, ok: latestTelemetry.seriesCompletionPct >= KPI_TARGETS.seriesCompletionPct },
                  { label: 'CTR', actual: `${latestTelemetry.ctrPct}%`, target: `${KPI_TARGETS.ctrPct}%`, ok: latestTelemetry.ctrPct >= KPI_TARGETS.ctrPct },
                ].map((m) => (
                  <div key={m.label} className="flex items-center justify-between border-b border-[#2A313C]/70 py-1">
                    <dt className="text-[#8B949E]">{m.label}</dt>
                    <dd className={`font-mono tabular-nums ${m.ok ? 'text-[#34D399]' : 'text-[#FDA4AF]'}`}>
                      {m.actual} / {m.target}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Real Cycle Execution Log */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-5">
            <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">Cycle Execution Log</h2>
              <span className="font-mono text-xs tabular-nums text-[#8B949E]">
                {logs.length} events
              </span>
            </div>
            <ul className="mt-3 max-h-[280px] space-y-2.5 overflow-y-auto pr-1 text-xs">
              {logs.map((entry) => {
                const levelColor =
                  entry.level === 'success'
                    ? 'text-[#34D399]'
                    : entry.level === 'warn'
                      ? 'text-[#F59E0B]'
                      : entry.level === 'error'
                        ? 'text-[#FDA4AF]'
                        : 'text-[#9AA5B1]';
                return (
                  <li
                    key={entry.id}
                    className="border-b border-[#2A313C]/60 pb-2 last:border-b-0"
                  >
                    <p className="font-mono text-[11px] text-[#8B949E]">
                      Cycle #{entry.cycleNumber} · {entry.stage} ·{' '}
                      <span className={levelColor}>{entry.level.toUpperCase()}</span>
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[#CBD5E1]">{entry.message}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
