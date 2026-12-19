import { useState } from 'react';
import { Loader2, LogOut, Plus, RefreshCw, RotateCcw, Sliders, Trash2 } from 'lucide-react';
import type {
  EngineGenome,
  RsiMutationRecord,
  TelemetrySnapshot,
  YouTubeChannelSummary,
} from '../types/engine';
import {
  calibrateShortDurationFromRetention,
  evaluateTelemetryDeficits,
  KPI_TARGETS,
  normalizeWeightMap,
  SHORT_DURATION_BOUNDS,
} from '../utils/rsiEngine';
import { fetchYouTubeAnalyticsSnapshot } from '../utils/youtubeApi';
import { GoogleSignInButton } from './GoogleSignInButton';

interface RsiLabViewProps {
  genome: EngineGenome;
  latestTelemetry: TelemetrySnapshot;
  mutations: RsiMutationRecord[];
  onApplyDeterministicMutation: (snapshot: TelemetrySnapshot) => void;
  onUpdateGenome: (next: EngineGenome) => void;
  onRollbackMutation: (record: RsiMutationRecord) => void;
  youtubeAccessToken: string | null;
  youtubeUserEmail: string | null;
  youtubeChannel: YouTubeChannelSummary | null;
  youtubeAuthLoading: boolean;
  youtubeAuthError: string;
  onConnectYouTube: () => void;
  onDisconnectYouTube: () => void;
  onYouTubeTelemetrySynced: (snapshot: TelemetrySnapshot) => void;
}

interface AiDiagnosisResult {
  diagnosis: string;
  recommendedDirectives: string[];
  experimentHypothesis: string;
}

export function RsiLabView({
  genome,
  latestTelemetry,
  mutations,
  onApplyDeterministicMutation,
  onUpdateGenome,
  onRollbackMutation,
  youtubeAccessToken,
  youtubeUserEmail,
  youtubeChannel,
  youtubeAuthLoading,
  youtubeAuthError,
  onConnectYouTube,
  onDisconnectYouTube,
  onYouTubeTelemetrySynced,
}: RsiLabViewProps) {
  const [watchTimePct, setWatchTimePct] = useState(latestTelemetry.watchTimePct);
  const [ctrPct, setCtrPct] = useState(latestTelemetry.ctrPct);
  const [returningViewerPct, setReturningViewerPct] = useState(latestTelemetry.returningViewerPct);
  const [commentRatePct, setCommentRatePct] = useState(latestTelemetry.commentRatePct);
  const [subConversionPct, setSubConversionPct] = useState(latestTelemetry.subConversionPct);
  const [shortRetentionSec, setShortRetentionSec] = useState(latestTelemetry.shortRetentionSec);
  const [seriesCompletionPct, setSeriesCompletionPct] = useState(latestTelemetry.seriesCompletionPct);
  const [views24h, setViews24h] = useState(latestTelemetry.views24h);
  const [telemetrySource, setTelemetrySource] = useState<TelemetrySnapshot['source']>(
    latestTelemetry.source
  );

  const [newDirective, setNewDirective] = useState('');
  const [mutationNotice, setMutationNotice] = useState('');
  const [syncingYouTube, setSyncingYouTube] = useState(false);
  const [syncNotice, setSyncNotice] = useState('');
  const [syncError, setSyncError] = useState('');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<AiDiagnosisResult | null>(null);

  const draftSnapshot: TelemetrySnapshot = {
    cycleNumber: latestTelemetry.cycleNumber,
    recordedAt: new Date().toISOString(),
    watchTimePct,
    ctrPct,
    returningViewerPct,
    commentRatePct,
    subConversionPct,
    shortRetentionSec,
    seriesCompletionPct,
    views24h,
    source: telemetrySource,
  };

  const evalSummary = evaluateTelemetryDeficits(draftSnapshot, genome.targetShortDurationSec);
  const durationPreview = calibrateShortDurationFromRetention(
    genome.targetShortDurationSec,
    shortRetentionSec,
    watchTimePct
  );

  const handleSyncLiveYouTube = async () => {
    if (!youtubeAccessToken) return;
    setSyncError('');
    setSyncNotice('');
    setSyncingYouTube(true);
    try {
      const synced = await fetchYouTubeAnalyticsSnapshot(youtubeAccessToken, {
        cycleNumber: latestTelemetry.cycleNumber,
        baseline: draftSnapshot,
        periodDays: 7,
      });
      setWatchTimePct(synced.snapshot.watchTimePct);
      setCommentRatePct(synced.snapshot.commentRatePct);
      setSubConversionPct(synced.snapshot.subConversionPct);
      setShortRetentionSec(synced.snapshot.shortRetentionSec);
      setViews24h(synced.snapshot.views24h);
      setTelemetrySource('youtube-live');
      onYouTubeTelemetrySynced(synced.snapshot);

      if (synced.hasLiveRows) {
        setSyncNotice(
          `Synced last ${synced.periodDays}d YouTube Analytics: ${synced.rawViews.toLocaleString()} total views (~${synced.snapshot.views24h.toLocaleString()}/day), ${synced.avgViewDurationSec}s avg duration, ${synced.avgViewPct}% avg viewed. Review fields below and click Apply Deterministic RSI Mutation to evolve.`
        );
      } else {
        setSyncNotice(
          `Connected to ${youtubeChannel?.title ?? 'your channel'}, but YouTube Analytics reported 0 views in the last ${synced.periodDays} days. Baseline values were kept until your channel logs fresh watch time.`
        );
      }
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Unable to sync YouTube Analytics report.'
      );
    } finally {
      setSyncingYouTube(false);
    }
  };

  const handleRunDeterministicRsi = () => {
    if (evalSummary.deficits.length === 0 && durationPreview.deltaSec === 0) {
      setMutationNotice(
        'All 7 KPI targets are passing and short retention is in the optimal 80–89% band — no mutation needed.'
      );
      return;
    }
    setMutationNotice('');
    onApplyDeterministicMutation(draftSnapshot);
  };

  const handleRunAiDiagnosis = async () => {
    setAiError('');
    setAiLoading(true);
    try {
      const response = await fetch('/api/engine/rsi-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ genome, latestTelemetry: draftSnapshot }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'RSI diagnosis failed.');
      }
      setAiResult(data.result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to run AI RSI diagnosis.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleFormatWeightChange = (
    key: keyof EngineGenome['formatWeights'],
    val: number
  ) => {
    const updated = normalizeWeightMap({
      ...genome.formatWeights,
      [key]: val,
    });
    onUpdateGenome({
      ...genome,
      updatedAt: new Date().toISOString(),
      formatWeights: updated,
    });
  };

  const handleHookWeightChange = (
    key: keyof EngineGenome['hookWeights'],
    val: number
  ) => {
    const updated = normalizeWeightMap({
      ...genome.hookWeights,
      [key]: val,
    });
    onUpdateGenome({
      ...genome,
      updatedAt: new Date().toISOString(),
      hookWeights: updated,
    });
  };

  const handleAddDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDirective.trim().length < 6) return;
    onUpdateGenome({
      ...genome,
      updatedAt: new Date().toISOString(),
      promptDirectives: [...genome.promptDirectives, newDirective.trim()],
    });
    setNewDirective('');
  };

  const handleRemoveDirective = (idx: number) => {
    onUpdateGenome({
      ...genome,
      updatedAt: new Date().toISOString(),
      promptDirectives: genome.promptDirectives.filter((_, i) => i !== idx),
    });
  };

  const handleCommitAiDirectives = () => {
    if (!aiResult) return;
    const merged = Array.from(
      new Set([...genome.promptDirectives, ...aiResult.recommendedDirectives])
    ).slice(-7);
    onUpdateGenome({
      ...genome,
      version: `v1.${genome.generation + 1}`,
      generation: genome.generation + 1,
      updatedAt: new Date().toISOString(),
      promptDirectives: merged,
    });
    setAiResult(null);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="border-b border-[#2A313C] pb-6">
        <p className="text-xs font-medium text-[#9AA5B1]">
          Recursive Self-Improvement Policy Engine · Active Genome {genome.version} · Short Target{' '}
          {genome.targetShortDurationSec}s
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#EDF2F7]">
          RSI Feedback &amp; Retention Condensation Lab
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9AA5B1]">
          Feed 24-hour podcast and serialized Shorts retention numbers here. When viewers drop off early, RSI automatically tightens serialized cut length toward 45s (or expands toward 60s on strong completion) and rebalances hooks.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 6 cols: Live YouTube Analytics Connection + Telemetry Feedback Trigger */}
        <section className="space-y-6 lg:col-span-6">
          {/* Live YouTube & YouTube Analytics Connection Card */}
          <div
            data-testid="youtube-rsi-connection-card"
            className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">
                Live YouTube Analytics Sync
              </h2>
              <span
                className={`font-mono text-xs ${
                  youtubeAccessToken ? 'text-[#34D399]' : 'text-[#8B949E]'
                }`}
              >
                {youtubeAccessToken ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            {!youtubeAccessToken ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-sm text-xs leading-relaxed text-[#9AA5B1]">
                  Sign in with your Google account to pull real 7-day watch time, average view duration, comment rate, and subscriber conversion straight into the RSI evaluator.
                </p>
                <div className="shrink-0">
                  <GoogleSignInButton
                    onClick={onConnectYouTube}
                    loading={youtubeAuthLoading}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2A313C] bg-[#0D1117] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#EDF2F7]">
                      {youtubeChannel?.title ?? 'Connected YouTube Account'}
                      {youtubeChannel?.customUrl ? (
                        <span className="ml-2 font-mono text-xs font-normal text-[#9AA5B1]">
                          {youtubeChannel.customUrl}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#9AA5B1]">
                      {youtubeChannel
                        ? `${youtubeChannel.subscriberCount.toLocaleString()} subs · ${youtubeChannel.viewCount.toLocaleString()} lifetime views · ${youtubeChannel.videoCount.toLocaleString()} videos`
                        : youtubeUserEmail ?? 'Session active'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onDisconnectYouTube}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] px-2.5 py-1.5 text-xs font-medium text-[#9AA5B1] hover:border-[#8B949E] hover:text-[#EDF2F7]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleSyncLiveYouTube()}
                    disabled={syncingYouTube}
                    className="inline-flex items-center gap-2 rounded-md bg-[#10B981] px-4 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#34D399] disabled:opacity-60"
                  >
                    {syncingYouTube ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {syncingYouTube
                        ? 'Pulling YouTube Analytics...'
                        : 'Sync Live YouTube Analytics (7d)'}
                    </span>
                  </button>
                  <span className="text-[11px] text-[#8B949E]">
                    Pulls views, avg view duration, % viewed, comments &amp; subs gained.
                  </span>
                </div>
              </div>
            )}

            {youtubeAuthError && (
              <p role="alert" className="mt-3 text-xs text-[#FDA4AF]">
                {youtubeAuthError}
              </p>
            )}
            {syncError && (
              <p role="alert" className="mt-3 text-xs text-[#FDA4AF]">
                {syncError}
              </p>
            )}
            {syncNotice && (
              <p className="mt-3 text-xs leading-relaxed text-[#34D399]">{syncNotice}</p>
            )}
          </div>

          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">
                24h Telemetry Input &amp; Retention Evaluator
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#F59E0B]">
                {evalSummary.deficits.length} / {evalSummary.totalTargets} Deficits
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  id: 'rsi-short-ret',
                  label: `Avg Short Retention sec (vs ${genome.targetShortDurationSec}s cut)`,
                  value: shortRetentionSec,
                  setter: setShortRetentionSec,
                  step: 1,
                },
                {
                  id: 'rsi-series-comp',
                  label: `Part 1→2 Series Return % (Target ${KPI_TARGETS.seriesCompletionPct}%)`,
                  value: seriesCompletionPct,
                  setter: setSeriesCompletionPct,
                  step: 1,
                },
                {
                  id: 'rsi-watch',
                  label: `Podcast Watch Time % (Target ${KPI_TARGETS.watchTimePct}%)`,
                  value: watchTimePct,
                  setter: setWatchTimePct,
                  step: 1,
                },
                {
                  id: 'rsi-ctr',
                  label: `CTR % (Target ${KPI_TARGETS.ctrPct}%)`,
                  value: ctrPct,
                  setter: setCtrPct,
                  step: 0.1,
                },
                {
                  id: 'rsi-ret',
                  label: `Returning Viewers % (Target ${KPI_TARGETS.returningViewerPct}%)`,
                  value: returningViewerPct,
                  setter: setReturningViewerPct,
                  step: 1,
                },
                {
                  id: 'rsi-comm',
                  label: `Comment Rate % (Target ${KPI_TARGETS.commentRatePct}%)`,
                  value: commentRatePct,
                  setter: setCommentRatePct,
                  step: 0.1,
                },
                {
                  id: 'rsi-sub',
                  label: `Sub Conversion % (Target ${KPI_TARGETS.subConversionPct}%)`,
                  value: subConversionPct,
                  setter: setSubConversionPct,
                  step: 0.1,
                },
                {
                  id: 'rsi-views',
                  label: '24h Views',
                  value: views24h,
                  setter: setViews24h,
                  step: 100,
                },
              ].map((field) => (
                <div key={field.id}>
                  <label htmlFor={field.id} className="block text-xs font-medium text-[#9AA5B1]">
                    {field.label}
                  </label>
                  <input
                    id={field.id}
                    type="number"
                    step={field.step}
                    value={field.value}
                    onChange={(e) => {
                      field.setter(Number(e.target.value) || 0);
                      if (mutationNotice) setMutationNotice('');
                    }}
                    className="mt-1.5 w-full rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 font-mono text-sm tabular-nums text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Live Short-Duration Condensation Preview */}
            <div className="mt-5 rounded-md border border-[#2A313C] bg-[#0D1117] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#EDF2F7]">
                  Next Short Condensation Forecast (45–60s Band)
                </span>
                <span
                  data-testid="rsi-duration-forecast"
                  className="font-mono font-semibold tabular-nums text-[#F59E0B]"
                >
                  {genome.targetShortDurationSec}s → {durationPreview.nextTargetSec}s (
                  {durationPreview.retentionRatioPct}% retained)
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#9AA5B1]">{durationPreview.reason}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRunDeterministicRsi}
                className="inline-flex items-center gap-2 rounded-md bg-[#D97706] px-4 py-2.5 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B]"
              >
                <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Apply Deterministic RSI Mutation</span>
              </button>

              <button
                type="button"
                onClick={handleRunAiDiagnosis}
                disabled={aiLoading}
                className="inline-flex items-center gap-2 rounded-md border border-[#2A313C] bg-[#0D1117] px-4 py-2.5 text-xs font-semibold text-[#EDF2F7] hover:border-[#8B949E] disabled:opacity-60"
              >
                {aiLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{aiLoading ? 'Diagnosing...' : 'Run Deep AI RSI Diagnosis'}</span>
              </button>
            </div>

            {mutationNotice && (
              <p className="mt-3 text-xs text-[#F59E0B]">{mutationNotice}</p>
            )}
            {aiError && (
              <p role="alert" className="mt-3 text-xs text-[#FDA4AF]">
                {aiError}
              </p>
            )}

            {aiResult && (
              <div className="mt-5 space-y-3 border-t border-[#2A313C] pt-4 text-xs">
                <p className="font-semibold text-[#EDF2F7]">Deep RSI Root-Cause Diagnosis</p>
                <p className="leading-relaxed text-[#CBD5E1]">{aiResult.diagnosis}</p>
                <div>
                  <p className="font-semibold text-[#F59E0B]">Proposed Generator Directives</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#CBD5E1]">
                    {aiResult.recommendedDirectives.map((dir, i) => (
                      <li key={i}>{dir}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-[#9AA5B1]">
                  <strong>Hypothesis:</strong> {aiResult.experimentHypothesis}
                </p>
                <button
                  type="button"
                  onClick={handleCommitAiDirectives}
                  className="rounded-md bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#34D399]"
                >
                  Commit Directives to Next Genome Version
                </button>
              </div>
            )}
          </div>

          {/* Mutation Evolution Ledger */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">
                RSI Mutation Ledger
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#8B949E]">
                {mutations.length} recorded
              </span>
            </div>

            {mutations.length === 0 ? (
              <p className="mt-4 text-xs leading-relaxed text-[#8B949E]">
                No mutations committed yet. Click “Apply Deterministic RSI Mutation” above (or enable Auto-Mutate during a 24h cycle) to evolve short pacing and policy weights with full rollback.
              </p>
            ) : (
              <ul className="mt-4 space-y-4" data-testid="mutation-ledger-list">
                {mutations.map((mut) => (
                  <li
                    key={mut.id}
                    className="rounded-md border border-[#2A313C] bg-[#0D1117] p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#F59E0B]">
                        {mut.fromVersion} → {mut.toVersion} ({mut.previousGenome.targetShortDurationSec}s →{' '}
                        {mut.nextGenome.targetShortDurationSec}s)
                      </span>
                      <button
                        type="button"
                        onClick={() => onRollbackMutation(mut)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9AA5B1] hover:text-[#EDF2F7]"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Rollback to {mut.fromVersion}</span>
                      </button>
                    </div>
                    <p className="mt-1.5 text-[#9AA5B1]">
                      Triggers: {mut.triggerDeficits.join(' · ')}
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-[#CBD5E1]">
                      {mut.changesSummary.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[#34D399]">Hypothesis: {mut.hypothesis}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right 6 cols: Hybrid Condensation Controls + Live Genome Parameters & Directives */}
        <section className="space-y-6 lg:col-span-6">
          {/* Hybrid Podcast -> Serialized Shorts Condensation Policy */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
              <h2 className="text-base font-semibold text-[#EDF2F7]">
                Hybrid Podcast → Serialized Shorts Policy
              </h2>
              <span
                data-testid="rsi-genome-version"
                className="font-mono text-xs text-[#F59E0B]"
              >
                {genome.version}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="hybrid-short-sec" className="text-[#CBD5E1]">
                    Target Serialized Short Duration (RSI Auto-Tuned 45–60s)
                  </label>
                  <span
                    data-testid="rsi-target-short-sec"
                    className="font-mono font-semibold tabular-nums text-[#F59E0B]"
                  >
                    {genome.targetShortDurationSec}s (~{Math.round(genome.targetShortDurationSec * 2.2)} words)
                  </span>
                </div>
                <input
                  id="hybrid-short-sec"
                  type="range"
                  min={SHORT_DURATION_BOUNDS.minSec}
                  max={SHORT_DURATION_BOUNDS.maxSec}
                  value={genome.targetShortDurationSec}
                  onChange={(e) =>
                    onUpdateGenome({
                      ...genome,
                      updatedAt: new Date().toISOString(),
                      targetShortDurationSec: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#D97706]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="hybrid-podcast-min" className="text-[#CBD5E1]">
                      Audio Podcast Anchor
                    </label>
                    <span className="font-mono tabular-nums text-[#EDF2F7]">
                      {genome.podcastTargetMin} min
                    </span>
                  </div>
                  <input
                    id="hybrid-podcast-min"
                    type="range"
                    min={8}
                    max={12}
                    value={genome.podcastTargetMin}
                    onChange={(e) =>
                      onUpdateGenome({
                        ...genome,
                        updatedAt: new Date().toISOString(),
                        podcastTargetMin: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#D97706]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="hybrid-parts-count" className="text-[#CBD5E1]">
                      Serialized Parts / Episode
                    </label>
                    <span className="font-mono tabular-nums text-[#EDF2F7]">
                      {genome.shortsPerEpisode} parts
                    </span>
                  </div>
                  <input
                    id="hybrid-parts-count"
                    type="range"
                    min={3}
                    max={6}
                    value={genome.shortsPerEpisode}
                    onChange={(e) =>
                      onUpdateGenome({
                        ...genome,
                        updatedAt: new Date().toISOString(),
                        shortsPerEpisode: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#D97706]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Format & Hook Allocation */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <h2 className="border-b border-[#2A313C] pb-3 text-base font-semibold text-[#EDF2F7]">
              Format &amp; Hook Allocation Policy (Normalized 100%)
            </h2>

            <div className="mt-5 space-y-4">
              {(
                [
                  { key: 'miniDocumentary', label: 'Audio Podcast Anchor (8–12m Deep Dive)' },
                  { key: 'psychologyMinute', label: 'Serialized Short Series (45–60s Cuts)' },
                  { key: 'youDecide', label: 'Interactive You Decide (Comment Engine)' },
                  { key: 'crowdSolve', label: 'Cold Case Crowd Solve (Season Arc)' },
                ] as const
              ).map((item) => (
                <div key={item.key}>
                  <div className="flex justify-between text-xs">
                    <label htmlFor={`fw-${item.key}`} className="text-[#CBD5E1]">
                      {item.label}
                    </label>
                    <span className="font-mono tabular-nums text-[#EDF2F7]">
                      {genome.formatWeights[item.key]}%
                    </span>
                  </div>
                  <input
                    id={`fw-${item.key}`}
                    type="range"
                    min={5}
                    max={70}
                    value={genome.formatWeights[item.key]}
                    onChange={(e) => handleFormatWeightChange(item.key, Number(e.target.value))}
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#D97706]"
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-[#2A313C] pt-5">
              <h3 className="text-sm font-semibold text-[#EDF2F7]">
                Hook Archetype Weights (Normalized 100%)
              </h3>
              <div className="mt-4 space-y-4">
                {(
                  [
                    { key: 'psychologicalQuestion', label: 'Psychological Question Hook' },
                    { key: 'moralContrast', label: 'Moral Contrast Hook' },
                    { key: 'caseMystery', label: 'Case Mystery Hook' },
                  ] as const
                ).map((item) => (
                  <div key={item.key}>
                    <div className="flex justify-between text-xs">
                      <label htmlFor={`hw-${item.key}`} className="text-[#CBD5E1]">
                        {item.label}
                      </label>
                      <span className="font-mono tabular-nums text-[#EDF2F7]">
                        {genome.hookWeights[item.key]}%
                      </span>
                    </div>
                    <input
                      id={`hw-${item.key}`}
                      type="range"
                      min={10}
                      max={75}
                      value={genome.hookWeights[item.key]}
                      onChange={(e) => handleHookWeightChange(item.key, Number(e.target.value))}
                      className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#D97706]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Evolved System Prompt Directives */}
          <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
            <h2 className="text-base font-semibold text-[#EDF2F7]">
              Active Generator Directives ({genome.promptDirectives.length})
            </h2>
            <p className="mt-1 text-xs text-[#9AA5B1]">
              Injected automatically into every 24-hour cycle prompt. RSI appends pacing and retention rules here when metrics lag.
            </p>

            <ul className="mt-4 space-y-2.5">
              {genome.promptDirectives.map((dir, idx) => (
                <li
                  key={`${idx}-${dir.slice(0, 12)}`}
                  className="flex items-start justify-between gap-3 rounded-md border border-[#2A313C] bg-[#0D1117] px-3.5 py-2.5 text-xs text-[#CBD5E1]"
                >
                  <span className="leading-relaxed">{dir}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDirective(idx)}
                    aria-label={`Remove directive ${idx + 1}`}
                    className="shrink-0 rounded p-1 text-[#8B949E] hover:text-[#FDA4AF]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddDirective} className="mt-4 flex gap-2">
              <label htmlFor="new-directive-input" className="sr-only">
                Add custom autonomous directive
              </label>
              <input
                id="new-directive-input"
                type="text"
                value={newDirective}
                onChange={(e) => setNewDirective(e.target.value)}
                placeholder="Add custom machine directive for next 24h cycle..."
                className="flex-1 rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2 text-xs text-[#EDF2F7] placeholder:text-[#6E7781] focus:border-[#F59E0B] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md bg-[#2A313C] px-3.5 py-2 text-xs font-semibold text-[#EDF2F7] hover:bg-[#3A4454]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
