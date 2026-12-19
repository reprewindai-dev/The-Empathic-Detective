import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Gamepad2,
  Loader2,
  Mic,
  Rss,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  AutonomousOutputPackage,
  CompanionGameConfig,
  SerializedShortPart,
  YouTubeChannelSummary,
  YouTubeUploadRecord,
} from '../types/engine';
import {
  buildPodcastRssXml,
  DEFAULT_PODCAST_SHOW_META,
  estimateDialogueDurationSec,
} from '../utils/podcastEngine';
import { ShortVideoStudio } from './ShortVideoStudio';

interface OutputQueueViewProps {
  packages: AutonomousOutputPackage[];
  onUpdateStatus: (id: string, status: AutonomousOutputPackage['queueStatus']) => void;
  onDeletePackage: (id: string) => void;
  onRunCycle: () => void;
  isRunningCycle: boolean;
  youtubeAccessToken: string | null;
  youtubeChannel: YouTubeChannelSummary | null;
  youtubeAuthLoading: boolean;
  youtubeAuthError: string;
  onConnectYouTube: () => void;
  onVideoUploaded: (packageId: string, record: YouTubeUploadRecord) => void;
  companionGame: CompanionGameConfig;
}

type QueueFilter = 'All' | 'Queued for Publish' | 'Published' | 'Needs Review';
type VoiceOption = 'Charon' | 'Kore' | 'Fenrir' | 'Puck' | 'Zephyr';

const VOICE_OPTIONS: Array<{ id: VoiceOption; note: string }> = [
  { id: 'Charon', note: 'Charon · Deep Documentary' },
  { id: 'Kore', note: 'Kore · Warm Analyst' },
  { id: 'Fenrir', note: 'Fenrir · Grounded Narrative' },
  { id: 'Zephyr', note: 'Zephyr · Clear Conversational' },
  { id: 'Puck', note: 'Puck · Brisk Short-Form' },
];

export function OutputQueueView({
  packages,
  onUpdateStatus,
  onDeletePackage,
  onRunCycle,
  isRunningCycle,
  youtubeAccessToken,
  youtubeChannel,
  youtubeAuthLoading,
  youtubeAuthError,
  onConnectYouTube,
  onVideoUploaded,
  companionGame,
}: OutputQueueViewProps) {
  const [filter, setFilter] = useState<QueueFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(packages[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCtaId, setCopiedCtaId] = useState<string | null>(null);
  const [hostVoice, setHostVoice] = useState<VoiceOption>('Charon');
  const [analystVoice, setAnalystVoice] = useState<VoiceOption>('Kore');
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [renderingKey, setRenderingKey] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string>('');
  const [showRssPreview, setShowRssPreview] = useState(false);
  const [copiedRss, setCopiedRss] = useState(false);
  const [openVideoPartKey, setOpenVideoPartKey] = useState<string | null>(null);

  const visiblePackages =
    filter === 'All' ? packages : packages.filter((p) => p.queueStatus === filter);

  const activePkg =
    visiblePackages.find((p) => p.id === selectedId) ??
    visiblePackages[0] ??
    packages[0] ??
    null;

  const rssXml = buildPodcastRssXml(packages, DEFAULT_PODCAST_SHOW_META, companionGame);

  const handleCopyPinnedGameCta = async (pkg: AutonomousOutputPackage) => {
    const text = [
      pkg.pinnedQuestion,
      '',
      companionGame.ctaLine,
      companionGame.playUrl ? `Play: ${companionGame.playUrl}` : '',
      companionGame.remixUrl ? `Remix: ${companionGame.remixUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCtaId(pkg.id);
      setTimeout(() => setCopiedCtaId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyJson = async (pkg: AutonomousOutputPackage) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(pkg, null, 2));
      setCopiedId(pkg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleCopyRss = async () => {
    try {
      await navigator.clipboard.writeText(rssXml);
      setCopiedRss(true);
      setTimeout(() => setCopiedRss(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadRss = () => {
    const blob = new Blob([rssXml], { type: 'application/rss+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'empathic-detective-podcast-feed.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadWav = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const handleRenderDualHostPodcast = async (pkg: AutonomousOutputPackage) => {
    const cacheKey = `dual-podcast-${pkg.id}`;
    setAudioError('');
    setRenderingKey(cacheKey);
    try {
      const dialogue =
        pkg.podcastDialogue.length >= 2
          ? pkg.podcastDialogue
          : [
              { speaker: 'Marcus' as const, line: pkg.movements.emotionalHook },
              { speaker: 'Elena' as const, line: pkg.movements.psychologicalDiscovery },
              { speaker: 'Marcus' as const, line: pkg.movements.ethicalReflection },
              { speaker: 'Elena' as const, line: pkg.movements.humanTruth },
            ];

      const response = await fetch('/api/engine/render-podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dialogue, hostVoice, analystVoice }),
      });
      const data = await response.json();
      if (!response.ok || !data.audioBase64) {
        throw new Error(data.error || 'Dual-host podcast synthesis failed.');
      }
      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setAudioUrls((prev) => ({ ...prev, [cacheKey]: dataUrl }));
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Unable to synthesize dual-host podcast.');
    } finally {
      setRenderingKey(null);
    }
  };

  const handleRenderShortAudio = async (
    pkg: AutonomousOutputPackage,
    part: SerializedShortPart
  ): Promise<string> => {
    const cacheKey = `short-${pkg.id}-${part.partNumber}`;
    if (audioUrls[cacheKey]) return audioUrls[cacheKey];
    setAudioError('');
    setRenderingKey(cacheKey);
    try {
      const text = `${part.spokenScript} ${part.cliffhangerBridge}`;
      const response = await fetch('/api/engine/render-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName: hostVoice,
          style: 'Crisp, engaging, empathetic psychological narrator paced cleanly for a 45 to 60 second vertical short',
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.audioBase64) {
        throw new Error(data.error || 'Short voiceover synthesis failed.');
      }
      const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setAudioUrls((prev) => ({ ...prev, [cacheKey]: dataUrl }));
      return dataUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to synthesize Short voiceover.';
      setAudioError(msg);
      throw new Error(msg);
    } finally {
      setRenderingKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#2A313C] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9AA5B1]">
            Autonomous Dual-Host Podcast Studio · 8–12m Audio Anchors → Serialized 45–60s Shorts
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-[#EDF2F7]">
            Output Queue &amp; Podcast Studio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9AA5B1]">
            Synthesize natural two-host autonomous podcasts (Marcus &amp; Elena via Gemini 3.8 multi-speaker TTS), export a Spotify/Apple/YouTube-ready Podcast RSS feed, and render voiceovers for every serialized 45–60s Short.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setShowRssPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] whitespace-nowrap shrink-0 hover:border-[#F59E0B]"
          >
            <Rss className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{showRssPreview ? 'Hide Podcast RSS' : 'Podcast RSS Feed (.xml)'}</span>
          </button>

          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-[#161B22] p-1 border border-[#2A313C]">
            {(['All', 'Queued for Publish', 'Published', 'Needs Review'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  filter === tab
                    ? 'bg-[#D97706] text-[#0D1117] font-semibold'
                    : 'text-[#9AA5B1] hover:text-[#EDF2F7]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Autonomous Podcast RSS 2.0 Distribution Feed */}
      {showRssPreview && (
        <section
          data-testid="podcast-rss-panel"
          className="mt-6 rounded-lg border border-[#2A313C] bg-[#161B22] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A313C] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#EDF2F7]">
                Autonomous Podcast RSS 2.0 Feed (Apple Podcasts · Spotify · YouTube Podcasts)
              </h2>
              <p className="mt-0.5 text-xs text-[#9AA5B1]">
                Automatically excludes any episode flagged by the 5-pillar victim-dignity ethics gate. Host this XML alongside your audio files for 100% hands-off syndication.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyRss}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] hover:border-[#8B949E]"
              >
                {copiedRss ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Copied XML</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy RSS XML</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadRss}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .xml</span>
              </button>
            </div>
          </div>
          <pre className="mt-3 max-h-[260px] overflow-auto rounded-md border border-[#2A313C] bg-[#0D1117] p-3.5 font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
            <code>{rssXml}</code>
          </pre>
        </section>
      )}

      {visiblePackages.length === 0 ? (
        <div className="mt-12 rounded-lg border border-[#2A313C] bg-[#161B22] p-10 text-center">
          <p className="text-base font-semibold text-[#EDF2F7]">No packages match this filter</p>
          <p className="mt-1 text-xs text-[#9AA5B1]">
            Switch filters or run a 24-hour autonomous cycle to generate a new Season episode and serialized Shorts.
          </p>
          <button
            type="button"
            onClick={onRunCycle}
            disabled={isRunningCycle}
            className="mt-5 rounded-md bg-[#D97706] px-4 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B] disabled:opacity-60"
          >
            {isRunningCycle ? 'Running Cycle...' : 'Run 24h Cycle'}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 4 cols: Season/Episode Queue List */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
            <ul className="space-y-3" data-testid="output-queue-list">
              {visiblePackages.map((pkg) => {
                const isSelected = activePkg?.id === pkg.id;
                const epCode = `S${String(pkg.seasonNumber).padStart(2, '0')}·E${String(
                  pkg.episodeNumber
                ).padStart(2, '0')}`;
                const partsCount = pkg.serializedShorts.length || pkg.shortFormDerivatives.length;
                return (
                  <li key={pkg.id}>
                    <div
                      className={`flex items-start justify-between gap-2 rounded-lg border p-4 transition-colors ${
                        isSelected
                          ? 'border-[#F59E0B]/60 bg-[#161B22]'
                          : 'border-[#2A313C] bg-[#161B22]/60 hover:border-[#3A4454]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(pkg.id)}
                        className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
                      >
                        <p className="font-mono text-[11px] text-[#F59E0B]">
                          {epCode} · {pkg.podcastDurationMin}m Dual-Host → {partsCount} ×{' '}
                          {pkg.targetShortDurationSec}s
                        </p>
                        <p className="mt-1 text-sm font-semibold leading-snug text-[#EDF2F7]">
                          {pkg.title}
                        </p>
                        <p className="mt-2 text-[11px] text-[#9AA5B1]">
                          Status:{' '}
                          <span
                            className={
                              pkg.queueStatus === 'Published'
                                ? 'text-[#34D399]'
                                : pkg.queueStatus === 'Needs Review'
                                  ? 'text-[#FDA4AF]'
                                  : 'text-[#F59E0B]'
                            }
                          >
                            {pkg.queueStatus}
                          </span>{' '}
                          · Ethics:{' '}
                          <span
                            className={
                              pkg.ethicsVerdict.passed ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                            }
                          >
                            {pkg.ethicsVerdict.passed ? 'Passed' : 'Flagged'}
                          </span>
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeletePackage(pkg.id)}
                        aria-label={`Delete package ${pkg.title}`}
                        className="rounded p-1.5 text-[#8B949E] hover:bg-[#2A313C] hover:text-[#FDA4AF]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right 8 cols: Dual-Host Podcast Studio + Serialized Shorts Inspector */}
          {activePkg && (
            <section className="space-y-6 lg:col-span-8">
              {/* Episode Header + Metadata */}
              <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A313C] pb-4">
                  <div className="font-mono text-xs text-[#9AA5B1]">
                    <span className="text-[#F59E0B]">
                      S{String(activePkg.seasonNumber).padStart(2, '0')}·E
                      {String(activePkg.episodeNumber).padStart(2, '0')}
                    </span>{' '}
                    · {activePkg.seriesArcTitle} · Genome {activePkg.genomeVersion}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyJson(activePkg)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] hover:border-[#8B949E]"
                    >
                      {copiedId === activePkg.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                          <span>Copied JSON</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy JSON Payload</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStatus(
                          activePkg.id,
                          activePkg.queueStatus === 'Published'
                            ? 'Queued for Publish'
                            : 'Published'
                        )
                      }
                      className="rounded-md bg-[#2A313C] px-3 py-1.5 text-xs font-semibold text-[#EDF2F7] hover:bg-[#3A4454]"
                    >
                      {activePkg.queueStatus === 'Published'
                        ? 'Move Back to Queue'
                        : 'Mark Published'}
                    </button>
                  </div>
                </div>

                <h2 className="mt-4 text-xl font-bold text-[#EDF2F7]">{activePkg.title}</h2>
                <p className="mt-1.5 text-xs text-[#9AA5B1]">
                  Dual-Host Podcast Anchor:{' '}
                  <span className="font-mono text-[#EDF2F7]">{activePkg.podcastDurationMin} min</span> ·
                  Serialized Video Cuts:{' '}
                  <span className="font-mono text-[#F59E0B]">
                    {activePkg.serializedShorts.length} parts × {activePkg.targetShortDurationSec}s
                  </span>{' '}
                  · Mechanism: <span className="text-[#EDF2F7]">{activePkg.psychologicalMechanism}</span>
                </p>

                {activePkg.altTitles.length > 0 && (
                  <div className="mt-4 border-t border-[#2A313C] pt-4 text-xs">
                    <p className="font-semibold text-[#9AA5B1]">A/B Title Variants</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#CBD5E1]">
                      {activePkg.altTitles.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-4 border-t border-[#2A313C] pt-4 text-xs">
                  <p className="font-semibold text-[#9AA5B1]">Thumbnail &amp; Vertical Frame Direction</p>
                  <p className="mt-1 leading-relaxed text-[#CBD5E1]">{activePkg.thumbnailBrief}</p>
                </div>

                {companionGame.enabled && (companionGame.playUrl || companionGame.remixUrl) && (
                  <div
                    data-testid="companion-game-funnel-bar"
                    className="mt-4 flex flex-col gap-3 rounded-md border border-[#2A313C] bg-[#0D1117] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5">
                      <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#EDF2F7]">
                          Interactive Companion Funnel · {companionGame.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9AA5B1]">
                          Auto-injected into YouTube descriptions, Podcast RSS show notes, and n8n uploads.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {companionGame.playUrl && (
                        <a
                          href={companionGame.playUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B]"
                        >
                          <span>Play Game</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                      {companionGame.remixUrl && (
                        <a
                          href={companionGame.remixUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] hover:border-[#F59E0B]"
                        >
                          <span>Remix / Title</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleCopyPinnedGameCta(activePkg)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#8B949E]"
                      >
                        {copiedCtaId === activePkg.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                            <span>Copied CTA</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy Pinned CTA</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Dual-Host Autonomous Podcast Studio (Gemini 3.8 Flash TTS Multi-Speaker) */}
              <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2A313C] pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#EDF2F7]">
                      Dual-Host Autonomous Podcast (Marcus × Elena)
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9AA5B1]">
                      Natural 2-speaker conversation with backchanneling &amp; breathing cues via{' '}
                      <code className="font-mono text-[#F59E0B]">gemini-3.8-flash-tts</code> · Preview cut ~
                      {estimateDialogueDurationSec(activePkg.podcastDialogue)}s spoken
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#34D399]">
                    {activePkg.podcastDialogue.length} Dialogue Turns
                  </span>
                </div>

                {/* Dual-Voice Cast Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#2A313C] bg-[#0D1117] px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label htmlFor="host-voice-select" className="font-mono text-[#F59E0B]">
                        Marcus:
                      </label>
                      <select
                        id="host-voice-select"
                        value={hostVoice}
                        onChange={(e) => setHostVoice(e.target.value as VoiceOption)}
                        className="rounded border border-[#2A313C] bg-[#161B22] px-2 py-1 text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                      >
                        {VOICE_OPTIONS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.note}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label htmlFor="analyst-voice-select" className="font-mono text-[#34D399]">
                        Elena:
                      </label>
                      <select
                        id="analyst-voice-select"
                        value={analystVoice}
                        onChange={(e) => setAnalystVoice(e.target.value as VoiceOption)}
                        className="rounded border border-[#2A313C] bg-[#161B22] px-2 py-1 text-xs text-[#EDF2F7] focus:border-[#F59E0B] focus:outline-none"
                      >
                        {VOICE_OPTIONS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.note}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRenderDualHostPodcast(activePkg)}
                    disabled={renderingKey !== null}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-[#0D1117] hover:bg-[#F59E0B] disabled:opacity-60"
                  >
                    {renderingKey === `dual-podcast-${activePkg.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {renderingKey === `dual-podcast-${activePkg.id}`
                        ? 'Synthesizing 2-Host Audio...'
                        : 'Synthesize Dual-Host Podcast (.wav)'}
                    </span>
                  </button>
                </div>

                {audioError && (
                  <p role="alert" className="mt-3 text-xs text-[#FDA4AF]">
                    {audioError}
                  </p>
                )}

                {audioUrls[`dual-podcast-${activePkg.id}`] && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-md border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5">
                    <audio
                      controls
                      src={audioUrls[`dual-podcast-${activePkg.id}`]}
                      className="h-8 flex-1 min-w-[220px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadWav(
                          audioUrls[`dual-podcast-${activePkg.id}`],
                          `S${String(activePkg.seasonNumber).padStart(2, '0')}E${String(
                            activePkg.episodeNumber
                          ).padStart(2, '0')}-dual-host-podcast.wav`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/50 px-3 py-1.5 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/20"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Podcast .wav</span>
                    </button>
                  </div>
                )}

                {/* Dual-Host Conversational Script */}
                <div
                  className="mt-4 space-y-2.5"
                  data-testid="dual-host-dialogue-list"
                >
                  {activePkg.podcastDialogue.map((turn, idx) => (
                    <div
                      key={`${turn.speaker}-${idx}`}
                      className="rounded-md border border-[#2A313C] bg-[#0D1117] px-4 py-3 text-xs"
                    >
                      <p
                        className={`font-mono text-[11px] font-semibold ${
                          turn.speaker === 'Marcus' ? 'text-[#F59E0B]' : 'text-[#34D399]'
                        }`}
                      >
                        {turn.speaker.toUpperCase()} ·{' '}
                        {turn.speaker === 'Marcus' ? `Host (${hostVoice})` : `Analyst (${analystVoice})`}
                      </p>
                      <p className="mt-1 leading-relaxed text-[#CBD5E1]">{turn.line}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Serialized 45-60s Short-Form Video Series */}
              <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#2A313C] pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#EDF2F7]">
                      Serialized Short-Form Series ({activePkg.serializedShorts.length} Parts ·{' '}
                      {activePkg.targetShortDurationSec}s Each)
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9AA5B1]">
                      Condensed from the {activePkg.podcastDurationMin}-minute dual-host podcast into sequential retention-tuned vertical video parts.
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#F59E0B]">
                    9:16 FFmpeg-Ready
                  </span>
                </div>

                <div
                  className="mt-4 space-y-4"
                  data-testid="serialized-shorts-list"
                >
                  {activePkg.serializedShorts.map((part) => {
                    const partKey = `short-${activePkg.id}-${part.partNumber}`;
                    const wordCount = part.spokenScript.trim().split(/\s+/).filter(Boolean).length;
                    const partAudioUrl = audioUrls[partKey];
                    const isPartRendering = renderingKey === partKey;

                    return (
                      <article
                        key={part.partCode}
                        className="rounded-md border border-[#2A313C] bg-[#0D1117] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A313C]/70 pb-2.5">
                          <div>
                            <p className="font-mono text-[11px] font-semibold text-[#F59E0B]">
                              {part.partCode} · Target {part.targetDurationSec}s · {wordCount} words ·
                              Headline: “{part.captionHeadline}”
                            </p>
                            <h4 className="mt-0.5 text-sm font-semibold text-[#EDF2F7]">
                              {part.title}
                            </h4>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenVideoPartKey((prev) => (prev === partKey ? null : partKey))
                              }
                              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                                openVideoPartKey === partKey
                                  ? 'border-[#F59E0B] bg-[#D97706]/15 text-[#F59E0B]'
                                  : 'border-[#2A313C] bg-[#161B22] text-[#EDF2F7] hover:border-[#F59E0B]'
                              }`}
                            >
                              <Film className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                              <span>
                                {openVideoPartKey === partKey ? 'Close Video Studio' : '9:16 Video Studio'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleRenderShortAudio(activePkg, part).catch(() => {})}
                              disabled={renderingKey !== null}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#2A313C] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#EDF2F7] hover:border-[#F59E0B] disabled:opacity-60"
                            >
                              {isPartRendering ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                              )}
                              <span>{isPartRendering ? 'Rendering...' : 'Render Part Voice'}</span>
                            </button>
                          </div>
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
                          {part.spokenScript}
                        </p>
                        <p className="mt-2.5 text-xs text-[#34D399]">
                          <strong>Cliffhanger Bridge:</strong> {part.cliffhangerBridge}
                        </p>

                        {partAudioUrl && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#2A313C]/70 pt-3">
                            <audio controls src={partAudioUrl} className="h-8 flex-1 min-w-[200px]" />
                            <button
                              type="button"
                              onClick={() =>
                                handleDownloadWav(
                                  partAudioUrl,
                                  `${part.partCode.replace(/[·/]/g, '-')}.wav`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#2A313C] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#34D399] hover:text-[#34D399]"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>.wav</span>
                            </button>
                          </div>
                        )}

                        {openVideoPartKey === partKey && (
                          <ShortVideoStudio
                            part={part}
                            seriesArcTitle={activePkg.seriesArcTitle}
                            mechanism={activePkg.psychologicalMechanism}
                            existingAudioUrl={partAudioUrl}
                            onEnsureAudio={() => handleRenderShortAudio(activePkg, part)}
                            youtubeAccessToken={youtubeAccessToken}
                            youtubeChannel={youtubeChannel}
                            youtubeAuthLoading={youtubeAuthLoading}
                            youtubeAuthError={youtubeAuthError}
                            onConnectYouTube={onConnectYouTube}
                            onUploaded={(record) => onVideoUploaded(activePkg.id, record)}
                            companionGame={companionGame}
                          />
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Four-Movement Narrative Blueprint */}
              <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
                <h3 className="text-base font-semibold text-[#EDF2F7]">
                  4-Movement Editorial Backbone ({activePkg.podcastDurationMin}m Arc)
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    { label: '01. Emotional Hook', text: activePkg.movements.emotionalHook },
                    { label: '02. Psychological Discovery', text: activePkg.movements.psychologicalDiscovery },
                    { label: '03. Ethical Reflection', text: activePkg.movements.ethicalReflection },
                    { label: '04. Human Truth', text: activePkg.movements.humanTruth },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-md border border-[#2A313C] bg-[#0D1117] p-4"
                    >
                      <p className="font-mono text-xs font-medium text-[#F59E0B]">{m.label}</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">{m.text}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#2A313C] pt-5 md:grid-cols-2 text-xs">
                  <div>
                    <p className="font-semibold text-[#EDF2F7]">Mid-Podcast Pause Prompt</p>
                    <p className="mt-1 text-[#CBD5E1]">{activePkg.midStoryQuestion}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#EDF2F7]">Pinned Comment Prompt</p>
                    <p className="mt-1 text-[#CBD5E1]">{activePkg.pinnedQuestion}</p>
                  </div>
                </div>
              </div>

              {/* Automated Victim-Dignity & Ethics Gate Audit */}
              <div className="rounded-lg border border-[#2A313C] bg-[#161B22] p-6">
                <div className="flex items-baseline justify-between border-b border-[#2A313C] pb-3">
                  <h3 className="text-base font-semibold text-[#EDF2F7]">
                    Automated 5-Pillar Ethics Gate Audit
                  </h3>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      activePkg.ethicsVerdict.passed ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                    }`}
                  >
                    {activePkg.ethicsVerdict.passed
                      ? 'PASSED — SAFE FOR AUTONOMOUS QUEUE'
                      : 'FLAGGED — HELD FOR REVIEW'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
                  {[
                    { label: 'Privacy', ok: activePkg.ethicsVerdict.privacyProtection },
                    { label: 'Factual', ok: activePkg.ethicsVerdict.factualResponsibility },
                    { label: 'Victim Dignity', ok: activePkg.ethicsVerdict.victimDignity },
                    { label: 'Emotional Care', ok: activePkg.ethicsVerdict.emotionalResponsibility },
                    { label: 'Transparency', ok: activePkg.ethicsVerdict.transparency },
                  ].map((g) => (
                    <div
                      key={g.label}
                      className="rounded-md border border-[#2A313C] bg-[#0D1117] px-3 py-2"
                    >
                      <p className="text-[#9AA5B1]">{g.label}</p>
                      <p
                        className={`mt-1 font-mono font-semibold ${
                          g.ok ? 'text-[#34D399]' : 'text-[#FDA4AF]'
                        }`}
                      >
                        {g.ok ? 'Pass' : 'Fail'}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs text-[#9AA5B1]">{activePkg.ethicsVerdict.notes}</p>

                {activePkg.sources.length > 0 && (
                  <div className="mt-4 border-t border-[#2A313C] pt-3 text-xs">
                    <p className="font-semibold text-[#9AA5B1]">Grounded Sources</p>
                    <ul className="mt-1.5 space-y-1">
                      {activePkg.sources.map((src) => (
                        <li key={src.uri}>
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#F59E0B] hover:underline"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
