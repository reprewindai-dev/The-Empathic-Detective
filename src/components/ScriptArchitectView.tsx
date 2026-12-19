import { useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileAudio,
  Loader2,
  Mic,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { CONTENT_FORMATS, ETHICAL_PILLARS } from '../data/masterPlanData';
import type {
  ContentFormatId,
  EpisodeDossier,
  EpisodeStatus,
  EthicalChecks,
  FourMovements,
  GroundedCitation,
} from '../types/studio';
import { estimateReadingMinutes, evaluateEthicalClearance } from '../utils/strategyMath';

interface ScriptArchitectViewProps {
  episodes: EpisodeDossier[];
  selectedEpisodeId: string;
  onSelectEpisode: (id: string) => void;
  onUpdateEpisode: (updated: EpisodeDossier) => void;
  onDeleteEpisode: (id: string) => void;
  onOpenNewEpisode: () => void;
}

interface FastHookResult {
  midStoryQuestion: string;
  pinnedQuestion: string;
  shortHooks: string[];
  ethicsReminder: string;
}

interface VerificationResult {
  summary: string;
  citations: GroundedCitation[];
}

const MOVEMENT_SPECS: Array<{
  key: keyof FourMovements;
  number: string;
  title: string;
  window: string;
  hint: string;
}> = [
  {
    key: 'emotionalHook',
    number: '01',
    title: 'Emotional Hook',
    window: '15–30 seconds',
    hint: 'Open with a psychological question, quiet contrast, or empathetic tension—never shock or gore.',
  },
  {
    key: 'psychologicalDiscovery',
    number: '02',
    title: 'Psychological Discovery',
    window: 'Core Analysis',
    hint: 'Apply clinical frameworks and verified evidence; explain behavior without excusing harmful acts.',
  },
  {
    key: 'ethicalReflection',
    number: '03',
    title: 'Ethical Reflection',
    window: 'Latter Third',
    hint: 'Examine media responsibility, societal prevention, accountability balance, and personal safety.',
  },
  {
    key: 'humanTruth',
    number: '04',
    title: 'Human Truth',
    window: 'Closing Resolution',
    hint: 'Close with grounded meaning centered on survivor resilience, community care, or ongoing justice.',
  },
];

export function ScriptArchitectView({
  episodes,
  selectedEpisodeId,
  onSelectEpisode,
  onUpdateEpisode,
  onDeleteEpisode,
  onOpenNewEpisode,
}: ScriptArchitectViewProps) {
  const [formatFilter, setFormatFilter] = useState<'all' | ContentFormatId>('all');
  const [assistantTab, setAssistantTab] = useState<'draft' | 'verify' | 'audio'>('draft');

  // Deep thinking 4-movement drafting state
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState('');
  const [draftPreview, setDraftPreview] = useState<FourMovements | null>(null);

  // Low-latency hooks state
  const [hooksLoading, setHooksLoading] = useState(false);
  const [hooksError, setHooksError] = useState('');
  const [fastHooks, setFastHooks] = useState<FastHookResult | null>(null);

  // Search-grounded fact verifier state
  const [verifyQuery, setVerifyQuery] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifyResult, setVerifyResult] = useState<VerificationResult | null>(null);

  // Audio transcription state
  const [transcribeLoading, setTranscribeLoading] = useState(false);
  const [transcribeError, setTranscribeError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const filteredEpisodes =
    formatFilter === 'all'
      ? episodes
      : episodes.filter((ep) => ep.formatId === formatFilter);

  const activeEpisode =
    episodes.find((ep) => ep.id === selectedEpisodeId) ?? episodes[0] ?? null;

  if (!activeEpisode) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">No Episode Dossiers Yet</h1>
        <p className="mt-3 text-sm text-[#57534E]">
          Start a new episode brief to compose the Four-Movement Narrative Formula, run ethical checks, and verify sources.
        </p>
        <button
          type="button"
          onClick={onOpenNewEpisode}
          className="mt-6 rounded-md bg-[#8C3B2B] px-5 py-2.5 text-sm font-medium text-[#FBF9F5] hover:bg-[#732F22]"
        >
          Create First Episode
        </button>
      </div>
    );
  }

  const activeFormat =
    CONTENT_FORMATS.find((f) => f.id === activeEpisode.formatId) ?? CONTENT_FORMATS[0];
  const ethicalStatus = evaluateEthicalClearance(activeEpisode.ethics);
  const combinedScriptText = Object.values(activeEpisode.movements).join(' ');
  const estimatedMinutes = estimateReadingMinutes(combinedScriptText);

  const patchEpisode = (patch: Partial<EpisodeDossier>) => {
    onUpdateEpisode({
      ...activeEpisode,
      ...patch,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleMovementChange = (key: keyof FourMovements, value: string) => {
    patchEpisode({
      movements: {
        ...activeEpisode.movements,
        [key]: value,
      },
    });
  };

  const handleToggleEthics = (key: keyof EthicalChecks) => {
    patchEpisode({
      ethics: {
        ...activeEpisode.ethics,
        [key]: !activeEpisode.ethics[key],
      },
    });
  };

  const handleGenerateFourMovements = async () => {
    setDraftError('');
    setDraftLoading(true);
    try {
      const response = await fetch('/api/script/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'deep-movements',
          title: activeEpisode.title,
          thesis: activeEpisode.psychologicalThesis,
          formatName: `${activeFormat.name} (${activeFormat.duration})`,
          currentMovements: activeEpisode.movements,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate 4-movement draft.');
      }
      setDraftPreview(data.result);
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'Failed to reach editorial assistant.');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleGenerateFastHooks = async () => {
    setHooksError('');
    setHooksLoading(true);
    try {
      const response = await fetch('/api/script/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fast-hooks',
          title: activeEpisode.title,
          thesis: activeEpisode.psychologicalThesis,
          formatName: activeFormat.name,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate engagement prompts.');
      }
      setFastHooks(data.result);
    } catch (err) {
      setHooksError(err instanceof Error ? err.message : 'Failed to generate fast prompts.');
    } finally {
      setHooksLoading(false);
    }
  };

  const handleVerifyClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyQuery.trim().length < 5) {
      setVerifyError('Enter a specific psychological claim or case question (at least 5 characters) to verify.');
      return;
    }
    setVerifyError('');
    setVerifyLoading(true);
    try {
      const response = await fetch('/api/research/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: verifyQuery.trim() }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Search verification failed.');
      }
      setVerifyResult({
        summary: data.summary || '',
        citations: Array.isArray(data.citations) ? data.citations : [],
      });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Failed to run search verification.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleAttachCitations = (citations: GroundedCitation[]) => {
    if (citations.length === 0) return;
    const merged = Array.from(
      new Map([...activeEpisode.sources, ...citations].map((c) => [c.uri, c])).values()
    );
    patchEpisode({
      sources: merged,
      ethics: { ...activeEpisode.ethics, factualResponsibility: true },
    });
  };

  const sendAudioForTranscription = async (blob: Blob, mimeType: string) => {
    setTranscribeError('');
    setTranscribeLoading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = typeof reader.result === 'string' ? reader.result : '';
          const commaIdx = res.indexOf(',');
          resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = () => reject(new Error('Could not read audio file.'));
        reader.readAsDataURL(blob);
      });

      const response = await fetch('/api/audio/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: base64, mimeType }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Audio transcription failed.');
      }
      patchEpisode({ audioTranscript: data.transcript || '' });
    } catch (err) {
      setTranscribeError(err instanceof Error ? err.message : 'Failed to transcribe audio.');
    } finally {
      setTranscribeLoading(false);
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void sendAudioForTranscription(file, file.type || 'audio/mp3');
    e.target.value = '';
  };

  const handleToggleRecording = async () => {
    setTranscribeError('');
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone recording is not available in this browser; upload an audio file instead.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (evt) => {
        if (evt.data.size > 0) chunksRef.current.push(evt.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        stream.getTracks().forEach((t) => t.stop());
        void sendAudioForTranscription(blob, mime);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setTranscribeError(
        err instanceof Error
          ? err.message
          : 'Could not access microphone. You can still upload an audio file.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-[1380px] px-6 py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT RAIL: Sticky Episode Slate */}
        <aside
          aria-label="Episode slate"
          className="lg:col-span-3 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-112px)] lg:overflow-y-auto lg:pr-2"
        >
          <div className="border-b border-[#1C1917]/12 pb-4">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-xl font-semibold text-[#1C1917]">Episode Slate</h1>
              <span className="font-mono text-xs tabular-nums text-[#78716C]">
                {filteredEpisodes.length} files
              </span>
            </div>

            <div className="mt-3">
              <label htmlFor="slate-format-filter" className="sr-only">
                Filter episodes by content format
              </label>
              <select
                id="slate-format-filter"
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as 'all' | ContentFormatId)}
                className="w-full rounded-md border border-[#1C1917]/15 bg-[#FBF9F5] px-3 py-2 text-xs text-[#292524] focus:border-[#8C3B2B] focus:outline-none"
              >
                <option value="all">All Formats ({episodes.length})</option>
                {CONTENT_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <ul className="mt-3 divide-y divide-[#1C1917]/10" data-testid="episode-slate-list">
            {filteredEpisodes.map((ep) => {
              const isSelected = ep.id === activeEpisode.id;
              const clearance = evaluateEthicalClearance(ep.ethics);
              const fmt = CONTENT_FORMATS.find((f) => f.id === ep.formatId);
              return (
                <li key={ep.id} className="py-2">
                  <div
                    className={`flex items-start justify-between gap-2 rounded-md p-3 transition-colors ${
                      isSelected ? 'bg-[#EBE6DF]' : 'hover:bg-[#EBE6DF]/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEpisode(ep.id);
                        setDraftPreview(null);
                        setFastHooks(null);
                      }}
                      className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
                    >
                      <p className="font-mono text-[11px] text-[#78716C]">
                        {ep.code} · {ep.publishDay} · {ep.status}
                      </p>
                      <p className="mt-1 font-serif text-sm font-semibold leading-snug text-[#1C1917]">
                        {ep.title}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#57534E]">
                        {fmt?.name} ·{' '}
                        <span className={clearance.isCleared ? 'text-[#14532D]' : 'text-[#8C3B2B]'}>
                          {clearance.completed}/{clearance.total} Ethical Gates
                        </span>
                      </p>
                    </button>

                    {episodes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteEpisode(ep.id)}
                        aria-label={`Delete episode ${ep.title}`}
                        className="mt-0.5 rounded p-1.5 text-[#78716C] hover:bg-[#1C1917]/10 hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* CENTER + RIGHT: 4-Movement Editorial Desk & Research Studio */}
        <div className="space-y-8 lg:col-span-9">
          {/* Dossier Header Metadata */}
          <section className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1C1917]/10 pb-4">
              <div className="text-xs text-[#78716C]">
                <span className="font-mono">{activeEpisode.code}</span>
                <span aria-hidden="true"> · </span>
                <span>{activeFormat.name}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">
                  Est. Narration {estimatedMinutes} min
                </span>
                <span aria-hidden="true"> · </span>
                <span
                  data-testid="ethical-clearance-status"
                  className={`font-semibold ${
                    ethicalStatus.isCleared ? 'text-[#14532D]' : 'text-[#8C3B2B]'
                  }`}
                >
                  {ethicalStatus.isCleared
                    ? 'Ethical Gate Cleared (5/5)'
                    : `Ethical Review Pending (${ethicalStatus.completed}/5)`}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="ep-status-select" className="text-xs text-[#78716C]">
                  Status
                </label>
                <select
                  id="ep-status-select"
                  value={activeEpisode.status}
                  onChange={(e) => patchEpisode({ status: e.target.value as EpisodeStatus })}
                  className="rounded-md border border-[#1C1917]/15 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917]"
                >
                  {(['Concept', 'Research', 'Drafting', 'Ethics Review', 'Ready'] as const).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-8">
                <label htmlFor="ep-title-input" className="block text-xs font-semibold text-[#57534E]">
                  Episode Title
                </label>
                <input
                  id="ep-title-input"
                  type="text"
                  value={activeEpisode.title}
                  onChange={(e) => patchEpisode({ title: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#1C1917]/15 bg-white px-3.5 py-2 font-serif text-lg font-semibold text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <label htmlFor="ep-day-select" className="block text-xs font-semibold text-[#57534E]">
                  Weekly Cadence Slot
                </label>
                <select
                  id="ep-day-select"
                  value={activeEpisode.publishDay}
                  onChange={(e) =>
                    patchEpisode({
                      publishDay: e.target.value as 'Sunday' | 'Wednesday' | 'Thursday',
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#1C1917]/15 bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
                >
                  <option value="Wednesday">Wednesday (Long-Form Anchor)</option>
                  <option value="Sunday">Sunday (Discovery Driver)</option>
                  <option value="Thursday">Thursday (Micro / Interactive)</option>
                </select>
              </div>

              <div className="md:col-span-12">
                <label htmlFor="ep-thesis-input" className="block text-xs font-semibold text-[#57534E]">
                  Core Psychological Thesis
                </label>
                <textarea
                  id="ep-thesis-input"
                  rows={2}
                  value={activeEpisode.psychologicalThesis}
                  onChange={(e) => patchEpisode({ psychologicalThesis: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#1C1917]/15 bg-white px-3.5 py-2 text-sm leading-relaxed text-[#292524] focus:border-[#8C3B2B] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Four-Movement Narrative Arc Editor */}
          <section aria-labelledby="movements-heading">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="movements-heading" className="font-serif text-2xl font-semibold text-[#1C1917]">
                  Four-Movement Narrative Formula
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Guide viewers through curiosity, psychological insight, ethical reflection, and grounded human closure.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {MOVEMENT_SPECS.map((spec) => (
                <div
                  key={spec.key}
                  className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor={`movement-${spec.key}`}
                      className="font-serif text-base font-semibold text-[#1C1917]"
                    >
                      {spec.number}. {spec.title}
                    </label>
                    <span className="font-mono text-[11px] text-[#78716C]">{spec.window}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#78716C]">{spec.hint}</p>
                  <textarea
                    id={`movement-${spec.key}`}
                    rows={5}
                    value={activeEpisode.movements[spec.key]}
                    onChange={(e) => handleMovementChange(spec.key, e.target.value)}
                    placeholder={`Draft ${spec.title.toLowerCase()} narration...`}
                    className="mt-3 w-full rounded-md border border-[#1C1917]/15 bg-white p-3 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C3B2B] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Mid-Story Pause & Pinned Question */}
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-5">
                <label
                  htmlFor="ep-mid-question"
                  className="block font-serif text-base font-semibold text-[#1C1917]"
                >
                  Mid-Story Engagement Pause
                </label>
                <p className="mt-1 text-xs text-[#78716C]">
                  Prompt active viewer reflection mid-episode (e.g., “Would you have trusted them?”).
                </p>
                <textarea
                  id="ep-mid-question"
                  rows={2}
                  value={activeEpisode.midStoryQuestion}
                  onChange={(e) => patchEpisode({ midStoryQuestion: e.target.value })}
                  className="mt-3 w-full rounded-md border border-[#1C1917]/15 bg-white p-3 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
                />
              </div>

              <div className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-5">
                <label
                  htmlFor="ep-pinned-question"
                  className="block font-serif text-base font-semibold text-[#1C1917]"
                >
                  Pinned Discussion Prompt
                </label>
                <p className="mt-1 text-xs text-[#78716C]">
                  Drive substantive comment dialogue targeting a 7%+ comment rate.
                </p>
                <textarea
                  id="ep-pinned-question"
                  rows={2}
                  value={activeEpisode.pinnedQuestion}
                  onChange={(e) => patchEpisode({ pinnedQuestion: e.target.value })}
                  className="mt-3 w-full rounded-md border border-[#1C1917]/15 bg-white p-3 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Ethical Framework Pre-Publish Gate */}
          <section
            aria-labelledby="ethics-gate-heading"
            className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1C1917]/10 pb-3">
              <div>
                <h2 id="ethics-gate-heading" className="font-serif text-xl font-semibold text-[#1C1917]">
                  Ethical Framework Gatekeeper
                </h2>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  All five protocols must be verified before voice synthesis or publishing.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#1C1917]">
                {ethicalStatus.completed} / {ethicalStatus.total} Verified ({ethicalStatus.percentage}%)
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {ETHICAL_PILLARS.map((pillar) => {
                const isChecked = activeEpisode.ethics[pillar.key];
                return (
                  <button
                    key={pillar.key}
                    type="button"
                    onClick={() => handleToggleEthics(pillar.key)}
                    aria-pressed={isChecked}
                    className={`flex items-start gap-3 rounded-md border p-3.5 text-left transition-colors ${
                      isChecked
                        ? 'border-[#14532D]/30 bg-[#14532D]/[0.04]'
                        : 'border-[#1C1917]/12 bg-white hover:border-[#8C3B2B]/40'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isChecked
                          ? 'border-[#14532D] bg-[#14532D] text-white'
                          : 'border-[#1C1917]/25 bg-white'
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#1C1917]">{pillar.title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#57534E]">
                        {pillar.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Editorial Intelligence Workbench (Gemini High Thinking, Fast Hooks, Search Grounding, Audio Transcription) */}
          <section
            aria-labelledby="workbench-heading"
            className="rounded-lg border border-[#1C1917]/15 bg-[#FBF9F5] p-6"
          >
            <div className="flex flex-col gap-4 border-b border-[#1C1917]/10 pb-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 id="workbench-heading" className="font-serif text-xl font-semibold text-[#1C1917]">
                  Research & Editorial Studio Tools
                </h2>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  Draft four-movement outlines, verify clinical claims with cited web sources, or transcribe narrator field notes.
                </p>
              </div>

              <div role="tablist" aria-label="Editorial studio tools" className="inline-flex gap-1 rounded-lg bg-[#EBE6DF] p-1">
                {(
                  [
                    { id: 'draft', label: 'Script & Hooks' },
                    { id: 'verify', label: 'Fact & Source Verify' },
                    { id: 'audio', label: 'Audio Field Notes' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={assistantTab === tab.id}
                    onClick={() => setAssistantTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      assistantTab === tab.id
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tool 1: High-Thinking 4-Movement Drafter + Low-Latency Hooks */}
            {assistantTab === 'draft' && (
              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="border-r-0 border-[#1C1917]/10 lg:border-r lg:pr-6">
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Deep Four-Movement Arc Drafter
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                    Uses extended reasoning to draft a dignified, ethics-aligned four-movement narration outline from your episode title and thesis.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateFourMovements}
                    disabled={draftLoading}
                    className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#352F2B] disabled:opacity-50"
                  >
                    {draftLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{draftLoading ? 'Drafting Movements...' : 'Draft Four Movements'}</span>
                  </button>

                  {draftError && (
                    <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                      {draftError}
                    </p>
                  )}

                  {draftPreview && (
                    <div className="mt-4 space-y-3 border-t border-[#1C1917]/10 pt-4 text-xs">
                      <p className="font-semibold text-[#1C1917]">Generated Draft Preview</p>
                      <p className="text-[#44403C]">
                        <strong>01 Hook:</strong> {draftPreview.emotionalHook}
                      </p>
                      <p className="text-[#44403C]">
                        <strong>02 Discovery:</strong> {draftPreview.psychologicalDiscovery}
                      </p>
                      <p className="text-[#44403C]">
                        <strong>03 Reflection:</strong> {draftPreview.ethicalReflection}
                      </p>
                      <p className="text-[#44403C]">
                        <strong>04 Truth:</strong> {draftPreview.humanTruth}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          patchEpisode({ movements: draftPreview });
                          setDraftPreview(null);
                        }}
                        className="rounded-md bg-[#8C3B2B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#732F22]"
                      >
                        Apply Draft to Editor
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Fast Engagement & Repurposing Prompts
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                    Low-latency generation for mid-story pause questions, pinned comment prompts, and three 60-second Psychology Minute hooks.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateFastHooks}
                    disabled={hooksLoading}
                    className="mt-4 inline-flex items-center gap-2 rounded-md border border-[#1C1917]/20 bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EBE6DF] disabled:opacity-50"
                  >
                    {hooksLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{hooksLoading ? 'Generating Prompts...' : 'Generate Prompts & Hooks'}</span>
                  </button>

                  {hooksError && (
                    <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                      {hooksError}
                    </p>
                  )}

                  {fastHooks && (
                    <div className="mt-4 space-y-3 border-t border-[#1C1917]/10 pt-4 text-xs">
                      <div>
                        <p className="font-semibold text-[#1C1917]">Mid-Story Question</p>
                        <p className="mt-0.5 text-[#44403C]">{fastHooks.midStoryQuestion}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#1C1917]">Pinned Comment Prompt</p>
                        <p className="mt-0.5 text-[#44403C]">{fastHooks.pinnedQuestion}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#1C1917]">3 Psychology Minute Short Hooks</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-[#44403C]">
                          {fastHooks.shortHooks.map((hook, i) => (
                            <li key={i}>{hook}</li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-[#8C3B2B]">
                        <strong>Ethical Note:</strong> {fastHooks.ethicsReminder}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          patchEpisode({
                            midStoryQuestion: fastHooks.midStoryQuestion,
                            pinnedQuestion: fastHooks.pinnedQuestion,
                          })
                        }
                        className="rounded-md bg-[#8C3B2B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#732F22]"
                      >
                        Apply Questions to Episode
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tool 2: Search-Grounded Fact & Clinical Verifier */}
            {assistantTab === 'verify' && (
              <div className="mt-5">
                <form onSubmit={handleVerifyClaim} className="flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="verify-claim-input" className="sr-only">
                    Enter claim or psychological research question to verify
                  </label>
                  <input
                    id="verify-claim-input"
                    type="text"
                    value={verifyQuery}
                    onChange={(e) => {
                      setVerifyQuery(e.target.value);
                      if (verifyError) setVerifyError('');
                    }}
                    placeholder="e.g., Peer-reviewed research on bystander pluralistic ignorance vs. Kitty Genovese account"
                    className="flex-1 rounded-md border border-[#1C1917]/20 bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C3B2B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={verifyLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1C1917] px-4 py-2 text-xs font-medium text-[#FBF9F5] whitespace-nowrap shrink-0 hover:bg-[#352F2B] disabled:opacity-50"
                  >
                    {verifyLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    <span>{verifyLoading ? 'Verifying...' : 'Verify with Web Sources'}</span>
                  </button>
                </form>

                {verifyError && (
                  <p role="alert" className="mt-2.5 text-xs font-medium text-[#B91C1C]">
                    {verifyError}
                  </p>
                )}

                {verifyResult && (
                  <div className="mt-5 space-y-4 border-t border-[#1C1917]/10 pt-4">
                    <div className="whitespace-pre-line text-sm leading-relaxed text-[#292524]">
                      {verifyResult.summary}
                    </div>
                    {verifyResult.citations.length > 0 && (
                      <div className="border-t border-[#1C1917]/10 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1C1917]">
                            Grounded Web Citations ({verifyResult.citations.length})
                          </p>
                          <button
                            type="button"
                            onClick={() => handleAttachCitations(verifyResult.citations)}
                            className="text-xs font-semibold text-[#8C3B2B] hover:underline"
                          >
                            Attach All to Episode Ledger
                          </button>
                        </div>
                        <ul className="mt-2 space-y-1.5">
                          {verifyResult.citations.map((c) => (
                            <li key={c.uri} className="text-xs">
                              <a
                                href={c.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-[#263B59] hover:underline"
                              >
                                <span>{c.title}</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Saved Episode Sources Ledger */}
                <div className="mt-6 border-t border-[#1C1917]/10 pt-4">
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Saved Episode Citations ({activeEpisode.sources.length})
                  </p>
                  {activeEpisode.sources.length === 0 ? (
                    <p className="mt-1 text-xs text-[#78716C]">
                      No citations attached yet. Run a verification query above to cite sources in your video description.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {activeEpisode.sources.map((src) => (
                        <li key={src.uri} className="text-xs">
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-[#263B59] hover:underline"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Tool 3: Audio Field Note & Narrator Voice-Test Transcriber */}
            {assistantTab === 'audio' && (
              <div className="mt-5">
                <p className="text-xs leading-relaxed text-[#57534E]">
                  Record a quick research voice memo or upload a narrator voice test (`.mp3`, `.wav`, `.webm`) to transcribe directly into this episode dossier.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    disabled={transcribeLoading}
                    className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-colors ${
                      isRecording
                        ? 'bg-[#991B1B] text-white hover:bg-[#7F1D1D]'
                        : 'bg-[#1C1917] text-[#FBF9F5] hover:bg-[#352F2B]'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>Stop & Transcribe</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>Record Voice Memo</span>
                      </>
                    )}
                  </button>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#1C1917]/20 bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EBE6DF]">
                    <FileAudio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Audio File</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioFileUpload}
                      disabled={transcribeLoading}
                      className="sr-only"
                    />
                  </label>

                  {transcribeLoading && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Transcribing audio...
                    </span>
                  )}
                </div>

                {transcribeError && (
                  <p role="alert" className="mt-3 text-xs font-medium text-[#B91C1C]">
                    {transcribeError}
                  </p>
                )}

                <div className="mt-5">
                  <label
                    htmlFor="audio-transcript-box"
                    className="block text-xs font-semibold text-[#1C1917]"
                  >
                    Transcribed Field Notes
                  </label>
                  <textarea
                    id="audio-transcript-box"
                    rows={4}
                    value={activeEpisode.audioTranscript ?? ''}
                    onChange={(e) => patchEpisode({ audioTranscript: e.target.value })}
                    placeholder="Transcribed voice memos or narrator test reads will appear here..."
                    className="mt-1.5 w-full rounded-md border border-[#1C1917]/15 bg-white p-3 text-sm leading-relaxed text-[#292524] focus:border-[#8C3B2B] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
