import { useCallback, useEffect, useRef, useState } from 'react';
import { EngineNav } from './components/EngineNav';
import { CommandView } from './components/CommandView';
import { RsiLabView } from './components/RsiLabView';
import { OutputQueueView } from './components/OutputQueueView';
import { RuntimeExportView } from './components/RuntimeExportView';
import {
  INITIAL_CYCLE_LOGS,
  INITIAL_GENOME,
  INITIAL_MUTATION_LEDGER,
  INITIAL_OUTPUT_QUEUE,
  INITIAL_RUNTIME_CONFIG,
  INITIAL_TELEMETRY,
} from './data/engineSeedData';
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
  YouTubeChannelSummary,
  YouTubeUploadRecord,
} from './types/engine';
import { mutateGenomeFromTelemetry } from './utils/rsiEngine';
import {
  initYouTubeAuth,
  signInWithGoogleYouTube,
  signOutYouTube,
} from './utils/youtubeAuth';
import { fetchMyYouTubeChannel } from './utils/youtubeApi';

const KEYS = {
  genome: 'rewind_engine_genome_v1',
  runtime: 'rewind_engine_runtime_v1',
  queue: 'rewind_engine_queue_v1',
  telemetry: 'rewind_engine_telemetry_v1',
  mutations: 'rewind_engine_mutations_v1',
  logs: 'rewind_engine_logs_v1',
  cycles: 'rewind_engine_cycles_v1',
};

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function hydrateGenome(stored: Partial<EngineGenome> | null): EngineGenome {
  if (!stored) return INITIAL_GENOME;
  return {
    ...INITIAL_GENOME,
    ...stored,
    formatWeights: { ...INITIAL_GENOME.formatWeights, ...(stored.formatWeights ?? {}) },
    hookWeights: { ...INITIAL_GENOME.hookWeights, ...(stored.hookWeights ?? {}) },
    podcastTargetMin: stored.podcastTargetMin ?? INITIAL_GENOME.podcastTargetMin,
    targetShortDurationSec: stored.targetShortDurationSec ?? INITIAL_GENOME.targetShortDurationSec,
    shortsPerEpisode: stored.shortsPerEpisode ?? INITIAL_GENOME.shortsPerEpisode,
  };
}

function hydrateRuntimeConfig(stored: Partial<RuntimeConfig> | null): RuntimeConfig {
  if (!stored) return INITIAL_RUNTIME_CONFIG;
  return {
    ...INITIAL_RUNTIME_CONFIG,
    ...stored,
    companionGame: {
      ...INITIAL_RUNTIME_CONFIG.companionGame,
      ...(stored.companionGame ?? {}),
    },
  };
}

function hydrateTelemetry(stored: TelemetrySnapshot[] | null): TelemetrySnapshot[] {
  if (!Array.isArray(stored) || stored.length === 0) return INITIAL_TELEMETRY;
  return stored.map((t) => ({
    ...t,
    shortRetentionSec: t.shortRetentionSec ?? 41,
    seriesCompletionPct: t.seriesCompletionPct ?? 31,
  }));
}

function hydratePackages(stored: AutonomousOutputPackage[] | null): AutonomousOutputPackage[] {
  if (!Array.isArray(stored) || stored.length === 0) return INITIAL_OUTPUT_QUEUE;
  return stored.map((pkg, idx) => {
    const seedMatch = INITIAL_OUTPUT_QUEUE.find((s) => s.id === pkg.id);
    return {
      ...pkg,
      seasonNumber: pkg.seasonNumber ?? seedMatch?.seasonNumber ?? 1,
      episodeNumber: pkg.episodeNumber ?? seedMatch?.episodeNumber ?? Math.max(1, stored.length - idx),
      seriesArcTitle: pkg.seriesArcTitle ?? seedMatch?.seriesArcTitle ?? 'Season 1 · The Architecture of Trust',
      podcastDurationMin: pkg.podcastDurationMin ?? seedMatch?.podcastDurationMin ?? 10,
      targetShortDurationSec: pkg.targetShortDurationSec ?? seedMatch?.targetShortDurationSec ?? 55,
      serializedShorts:
        Array.isArray(pkg.serializedShorts) && pkg.serializedShorts.length > 0
          ? pkg.serializedShorts
          : seedMatch?.serializedShorts ?? [],
      podcastDialogue:
        Array.isArray(pkg.podcastDialogue) && pkg.podcastDialogue.length > 0
          ? pkg.podcastDialogue
          : seedMatch?.podcastDialogue ?? [],
    };
  });
}

const IDLE_STAGES: Record<CycleStageId, CycleStageStatus> = {
  discover: 'idle',
  synthesize: 'idle',
  'ethics-gate': 'idle',
  package: 'idle',
  telemetry: 'idle',
  'rsi-mutate': 'idle',
};

export default function App() {
  const [activeView, setActiveView] = useState<EngineView>('command');
  const [genome, setGenome] = useState<EngineGenome>(() =>
    hydrateGenome(readStore<Partial<EngineGenome> | null>(KEYS.genome, null))
  );
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig>(() =>
    hydrateRuntimeConfig(readStore<Partial<RuntimeConfig> | null>(KEYS.runtime, null))
  );
  const [outputQueue, setOutputQueue] = useState<AutonomousOutputPackage[]>(() =>
    hydratePackages(readStore<AutonomousOutputPackage[] | null>(KEYS.queue, null))
  );
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetrySnapshot[]>(() =>
    hydrateTelemetry(readStore<TelemetrySnapshot[] | null>(KEYS.telemetry, null))
  );
  const [mutations, setMutations] = useState<RsiMutationRecord[]>(() =>
    readStore(KEYS.mutations, INITIAL_MUTATION_LEDGER)
  );
  const [logs, setLogs] = useState<CycleLogEntry[]>(() =>
    readStore(KEYS.logs, INITIAL_CYCLE_LOGS)
  );
  const [cycleCount, setCycleCount] = useState<number>(() =>
    readStore(KEYS.cycles, INITIAL_OUTPUT_QUEUE.length)
  );

  const [stageStatuses, setStageStatuses] =
    useState<Record<CycleStageId, CycleStageStatus>>(IDLE_STAGES);
  const [isRunningCycle, setIsRunningCycle] = useState(false);
  const [cycleError, setCycleError] = useState('');
  const [nextAutoLoopSeconds, setNextAutoLoopSeconds] = useState<number | null>(null);

  // In-memory YouTube session state only (never persisted to localStorage)
  const [youtubeAccessToken, setYoutubeAccessToken] = useState<string | null>(null);
  const [youtubeUserEmail, setYoutubeUserEmail] = useState<string | null>(null);
  const [youtubeChannel, setYoutubeChannel] = useState<YouTubeChannelSummary | null>(null);
  const [youtubeAuthLoading, setYoutubeAuthLoading] = useState(false);
  const [youtubeAuthError, setYoutubeAuthError] = useState('');

  const runningRef = useRef(false);

  // Listen for Firebase Auth state changes to clear cached in-memory YouTube token on sign-out
  useEffect(() => {
    const unsubscribe = initYouTubeAuth(
      (user, token) => {
        setYoutubeAccessToken(token);
        setYoutubeUserEmail(user.email);
      },
      () => {
        setYoutubeAccessToken(null);
        setYoutubeUserEmail(null);
        setYoutubeChannel(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Persist engine state locally
  useEffect(() => {
    try {
      window.localStorage.setItem(KEYS.genome, JSON.stringify(genome));
      window.localStorage.setItem(KEYS.runtime, JSON.stringify(runtimeConfig));
      window.localStorage.setItem(KEYS.queue, JSON.stringify(outputQueue));
      window.localStorage.setItem(KEYS.telemetry, JSON.stringify(telemetryHistory));
      window.localStorage.setItem(KEYS.mutations, JSON.stringify(mutations));
      window.localStorage.setItem(KEYS.logs, JSON.stringify(logs));
      window.localStorage.setItem(KEYS.cycles, JSON.stringify(cycleCount));
    } catch {
      // Ignore storage limits
    }
  }, [genome, runtimeConfig, outputQueue, telemetryHistory, mutations, logs, cycleCount]);

  const appendLog = useCallback(
    (cycleNumber: number, stage: CycleStageId, level: CycleLogEntry['level'], message: string) => {
      const entry: CycleLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        cycleNumber,
        stage,
        level,
        message,
      };
      setLogs((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  const latestTelemetry =
    telemetryHistory[telemetryHistory.length - 1] ?? INITIAL_TELEMETRY[INITIAL_TELEMETRY.length - 1];

  const handleApplyDeterministicMutation = useCallback(
    (snapshot: TelemetrySnapshot) => {
      setTelemetryHistory((prev) => [...prev.slice(-19), snapshot]);
      const result = mutateGenomeFromTelemetry(genome, snapshot);
      if (result.mutated && result.record) {
        setGenome(result.nextGenome);
        setMutations((prev) => [result.record!, ...prev]);
        appendLog(
          snapshot.cycleNumber,
          'rsi-mutate',
          'success',
          `RSI evolved ${result.record.fromVersion} → ${result.record.toVersion}: ${result.record.changesSummary[0]}`
        );
      } else {
        appendLog(
          snapshot.cycleNumber,
          'rsi-mutate',
          'info',
          'All KPI targets passing — genome weights retained.'
        );
      }
    },
    [genome, appendLog]
  );

  const handleRunCycle = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setIsRunningCycle(true);
    setCycleError('');
    setActiveView('command');

    const nextCycle = cycleCount + 1;
    setStageStatuses({
      discover: 'running',
      synthesize: 'idle',
      'ethics-gate': 'idle',
      package: 'idle',
      telemetry: 'idle',
      'rsi-mutate': 'idle',
    });
    appendLog(
      nextCycle,
      'discover',
      'info',
      `Cycle #${nextCycle} started via ${
        runtimeConfig.provider === 'gemini-cloud'
          ? runtimeConfig.geminiModel
          : `ollama/${runtimeConfig.ollamaModel}`
      } under Genome ${genome.version}.`
    );

    try {
      const response = await fetch('/api/engine/run-cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cycleNumber: nextCycle,
          genome,
          runtimeConfig,
          existingTitles: outputQueue.map((p) => p.title),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Autonomous cycle execution failed.');
      }

      setStageStatuses((prev) => ({
        ...prev,
        discover: 'completed',
        synthesize: 'completed',
        'ethics-gate': 'running',
      }));

      const payload = data.payload ?? {};
      const audit = payload.ethicsAudit ?? {};
      const allFivePassed =
        Boolean(audit.privacyProtection) &&
        Boolean(audit.factualResponsibility) &&
        Boolean(audit.victimDignity) &&
        Boolean(audit.emotionalResponsibility) &&
        Boolean(audit.transparency);

      const seasonNum = Number(data.seasonNumber) || Math.floor((nextCycle - 1) / 8) + 1;
      const episodeNum = Number(data.episodeNumber) || ((nextCycle - 1) % 8) + 1;
      const shortSec = Number(data.targetShortDurationSec) || genome.targetShortDurationSec;
      const podcastMin = Number(data.podcastDurationMin) || genome.podcastTargetMin;
      const rawShorts: Array<{
        partNumber?: number;
        title?: string;
        captionHeadline?: string;
        spokenScript?: string;
        cliffhangerBridge?: string;
      }> = Array.isArray(payload.serializedShorts) ? payload.serializedShorts : [];
      const totalParts = rawShorts.length || genome.shortsPerEpisode;
      const epPrefix = `S${String(seasonNum).padStart(2, '0')}·E${String(episodeNum).padStart(2, '0')}`;

      const serializedShorts = rawShorts.map((item, idx) => {
        const partNumber = Number(item.partNumber) || idx + 1;
        return {
          partNumber,
          totalParts,
          partCode: `${epPrefix}·P${partNumber}/${totalParts}`,
          title: item.title || `Part ${partNumber} Breakdown`,
          targetDurationSec: shortSec,
          captionHeadline: item.captionHeadline || `PART ${partNumber}`,
          spokenScript: item.spokenScript || '',
          cliffhangerBridge:
            item.cliffhangerBridge ||
            (partNumber < totalParts
              ? `Continue to Part ${partNumber + 1} or hear the full ${podcastMin}-minute podcast.`
              : `Listen to the full ${podcastMin}-minute episode on The Empathic Detective.`),
        };
      });

      const rawDialogue: Array<{ speaker?: string; line?: string }> = Array.isArray(
        payload.podcastDialogue
      )
        ? payload.podcastDialogue
        : [];
      const podcastDialogue: AutonomousOutputPackage['podcastDialogue'] = rawDialogue
        .filter((d) => typeof d?.line === 'string' && d.line.trim().length > 0)
        .map((d, idx) => ({
          speaker: d.speaker === 'Elena' || (d.speaker !== 'Marcus' && idx % 2 === 1) ? 'Elena' : 'Marcus',
          line: String(d.line).trim(),
        }));

      const newPackage: AutonomousOutputPackage = {
        id: `pkg-${Date.now()}`,
        cycleNumber: nextCycle,
        genomeVersion: genome.version,
        createdAt: new Date().toISOString(),
        seasonNumber: seasonNum,
        episodeNumber: episodeNum,
        seriesArcTitle:
          payload.seriesArcTitle || `Season ${seasonNum} · Behavioral Psychology Series`,
        podcastDurationMin: podcastMin,
        targetShortDurationSec: shortSec,
        format: data.format || 'Mini-Documentary',
        title: payload.title || `Autonomous Psychological Analysis #${nextCycle}`,
        altTitles: Array.isArray(payload.altTitles) ? payload.altTitles : [],
        psychologicalMechanism:
          payload.psychologicalMechanism || 'Behavioral Conditioning & Decision Framing',
        hookArchetype: data.hookArchetype || 'Psychological Question',
        thumbnailBrief:
          payload.thumbnailBrief || 'Minimalist warm tungsten desk study, zero graphic imagery.',
        movements: {
          emotionalHook: payload.emotionalHook || '',
          psychologicalDiscovery: payload.psychologicalDiscovery || '',
          ethicalReflection: payload.ethicalReflection || '',
          humanTruth: payload.humanTruth || '',
        },
        podcastDialogue,
        shortFormDerivatives: Array.isArray(payload.shortFormDerivatives)
          ? payload.shortFormDerivatives
          : serializedShorts.map((s) => `${s.partCode}: ${s.title}`),
        serializedShorts,
        midStoryQuestion: payload.midStoryQuestion || '',
        pinnedQuestion: payload.pinnedQuestion || '',
        sources: Array.isArray(data.sources) ? data.sources : [],
        ethicsVerdict: {
          privacyProtection: Boolean(audit.privacyProtection),
          factualResponsibility: Boolean(audit.factualResponsibility),
          victimDignity: Boolean(audit.victimDignity),
          emotionalResponsibility: Boolean(audit.emotionalResponsibility),
          transparency: Boolean(audit.transparency),
          passed: allFivePassed,
          notes: audit.notes || 'Automated 5-pillar ethics review complete.',
        },
        queueStatus: allFivePassed ? 'Queued for Publish' : 'Needs Review',
        runtimeUsed: data.runtimeUsed || runtimeConfig.geminiModel,
      };

      setOutputQueue((prev) => [newPackage, ...prev]);
      setCycleCount(nextCycle);

      setStageStatuses((prev) => ({
        ...prev,
        'ethics-gate': 'completed',
        package: 'completed',
        telemetry: 'completed',
        'rsi-mutate': 'running',
      }));

      appendLog(
        nextCycle,
        'package',
        allFivePassed ? 'success' : 'warn',
        `Queued "${newPackage.title}" (${newPackage.format}) · Ethics Gate: ${
          allFivePassed ? 'Passed 5/5' : 'Flagged for Review'
        }.`
      );

      // Step 6: Automatic RSI Mutation check if enabled & latest telemetry has deficits
      if (runtimeConfig.autoMutateOnDeficit) {
        const rsiResult = mutateGenomeFromTelemetry(genome, {
          ...latestTelemetry,
          cycleNumber: nextCycle,
        });
        if (rsiResult.mutated && rsiResult.record) {
          setGenome(rsiResult.nextGenome);
          setMutations((prev) => [rsiResult.record!, ...prev]);
          appendLog(
            nextCycle,
            'rsi-mutate',
            'success',
            `Auto-RSI committed ${rsiResult.record.fromVersion} → ${rsiResult.record.toVersion} based on active KPI deficits.`
          );
        } else {
          appendLog(
            nextCycle,
            'rsi-mutate',
            'info',
            'Auto-RSI check: all KPI targets satisfied; no mutation needed.'
          );
        }
      }

      setStageStatuses({
        discover: 'completed',
        synthesize: 'completed',
        'ethics-gate': 'completed',
        package: 'completed',
        telemetry: 'completed',
        'rsi-mutate': 'completed',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Cycle execution error.';
      setCycleError(message);
      setStageStatuses((prev) => ({ ...prev, discover: 'failed' }));
      appendLog(nextCycle, 'discover', 'error', message);
    } finally {
      runningRef.current = false;
      setIsRunningCycle(false);
    }
  }, [cycleCount, genome, runtimeConfig, outputQueue, latestTelemetry, appendLog]);

  // Timed Auto-Loop scheduler (runs every 120s in live preview when toggled on so user can observe autonomous cycles)
  useEffect(() => {
    if (!runtimeConfig.autoLoopActive) {
      setNextAutoLoopSeconds(null);
      return;
    }

    const loopIntervalSec = 120;
    setNextAutoLoopSeconds(loopIntervalSec);

    const tick = window.setInterval(() => {
      setNextAutoLoopSeconds((prev) => {
        if (prev === null) return loopIntervalSec;
        if (prev <= 1) {
          void handleRunCycle();
          return loopIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [runtimeConfig.autoLoopActive, handleRunCycle]);

  const handleToggleAutoLoop = () => {
    setRuntimeConfig((prev) => ({ ...prev, autoLoopActive: !prev.autoLoopActive }));
  };

  const handleRollbackMutation = (record: RsiMutationRecord) => {
    setGenome(record.previousGenome);
    appendLog(
      cycleCount,
      'rsi-mutate',
      'warn',
      `Operator rolled back Genome ${record.toVersion} → ${record.fromVersion}.`
    );
  };

  const handleConnectYouTube = useCallback(async () => {
    setYoutubeAuthError('');
    setYoutubeAuthLoading(true);
    try {
      const { user, accessToken } = await signInWithGoogleYouTube();
      setYoutubeAccessToken(accessToken);
      setYoutubeUserEmail(user.email);
      const channel = await fetchMyYouTubeChannel(accessToken);
      setYoutubeChannel(channel);
      appendLog(
        cycleCount,
        'telemetry',
        'success',
        `Connected YouTube channel "${channel.title}" (${channel.subscriberCount.toLocaleString()} subs).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect YouTube account.';
      setYoutubeAuthError(msg);
      appendLog(cycleCount, 'telemetry', 'warn', `YouTube connection error: ${msg}`);
    } finally {
      setYoutubeAuthLoading(false);
    }
  }, [cycleCount, appendLog]);

  const handleDisconnectYouTube = useCallback(async () => {
    setYoutubeAuthError('');
    await signOutYouTube();
    setYoutubeAccessToken(null);
    setYoutubeUserEmail(null);
    setYoutubeChannel(null);
    appendLog(cycleCount, 'telemetry', 'info', 'Disconnected YouTube session.');
  }, [cycleCount, appendLog]);

  const handleYouTubeTelemetrySynced = useCallback(
    (snapshot: TelemetrySnapshot) => {
      setTelemetryHistory((prev) => [...prev.slice(-19), snapshot]);
      appendLog(
        snapshot.cycleNumber,
        'telemetry',
        'success',
        `Synced live YouTube Analytics: ${snapshot.views24h.toLocaleString()} avg daily views, ${snapshot.shortRetentionSec}s avg duration, ${snapshot.watchTimePct}% watch-time.`
      );
    },
    [appendLog]
  );

  const handleYouTubeVideoUploaded = useCallback(
    (packageId: string, record: YouTubeUploadRecord) => {
      appendLog(
        cycleCount,
        'package',
        'success',
        `Uploaded "${record.title}" to YouTube (${record.privacyStatus}) · ID ${record.videoId}.`
      );
      setOutputQueue((prev) =>
        prev.map((p) => (p.id === packageId ? { ...p, queueStatus: 'Published' } : p))
      );
    },
    [cycleCount, appendLog]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#EDF2F7]">
      <EngineNav
        activeView={activeView}
        onSelectView={setActiveView}
        onRunCycle={() => void handleRunCycle()}
        isRunningCycle={isRunningCycle}
      />

      <main className="flex-1">
        {activeView === 'command' && (
          <CommandView
            genome={genome}
            runtimeConfig={runtimeConfig}
            cycleCount={cycleCount}
            stageStatuses={stageStatuses}
            isRunningCycle={isRunningCycle}
            cycleError={cycleError}
            logs={logs}
            outputQueue={outputQueue}
            latestTelemetry={latestTelemetry}
            mutations={mutations}
            nextAutoLoopSeconds={nextAutoLoopSeconds}
            onRunCycle={() => void handleRunCycle()}
            onToggleAutoLoop={handleToggleAutoLoop}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'rsi' && (
          <RsiLabView
            genome={genome}
            latestTelemetry={latestTelemetry}
            mutations={mutations}
            onApplyDeterministicMutation={handleApplyDeterministicMutation}
            onUpdateGenome={setGenome}
            onRollbackMutation={handleRollbackMutation}
            youtubeAccessToken={youtubeAccessToken}
            youtubeUserEmail={youtubeUserEmail}
            youtubeChannel={youtubeChannel}
            youtubeAuthLoading={youtubeAuthLoading}
            youtubeAuthError={youtubeAuthError}
            onConnectYouTube={() => void handleConnectYouTube()}
            onDisconnectYouTube={() => void handleDisconnectYouTube()}
            onYouTubeTelemetrySynced={handleYouTubeTelemetrySynced}
          />
        )}

        {activeView === 'queue' && (
          <OutputQueueView
            packages={outputQueue}
            onUpdateStatus={(id, status) =>
              setOutputQueue((prev) =>
                prev.map((p) => (p.id === id ? { ...p, queueStatus: status } : p))
              )
            }
            onDeletePackage={(id) =>
              setOutputQueue((prev) => prev.filter((p) => p.id !== id))
            }
            onRunCycle={() => void handleRunCycle()}
            isRunningCycle={isRunningCycle}
            youtubeAccessToken={youtubeAccessToken}
            youtubeChannel={youtubeChannel}
            youtubeAuthLoading={youtubeAuthLoading}
            youtubeAuthError={youtubeAuthError}
            onConnectYouTube={() => void handleConnectYouTube()}
            onVideoUploaded={handleYouTubeVideoUploaded}
            companionGame={runtimeConfig.companionGame}
          />
        )}

        {activeView === 'runtime' && (
          <RuntimeExportView
            genome={genome}
            runtimeConfig={runtimeConfig}
            onUpdateRuntime={setRuntimeConfig}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#2A313C] py-6">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 text-xs text-[#8B949E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Rewind Engine · Autonomous 24h RSI Architecture</p>
          <p>Active Use Case: The Empathic Detective (Victim-Dignity Ethics Enforced)</p>
        </div>
      </footer>
    </div>
  );
}
