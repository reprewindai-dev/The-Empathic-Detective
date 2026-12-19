import { useState } from 'react';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import { CONTENT_FORMATS, PSYCHOLOGICAL_FRAMEWORKS } from '../data/masterPlanData';
import type { EpisodeDossier, PsychologicalFramework } from '../types/studio';

interface CaseMatcherViewProps {
  episodes: EpisodeDossier[];
  onCreateFromFramework: (framework: PsychologicalFramework) => void;
  onOpenEpisode: (episodeId: string) => void;
}

type CategoryFilter =
  | 'All'
  | 'Behavioral Mechanism'
  | 'Relational Dynamic'
  | 'Forensic Bias'
  | 'Recovery & Resilience';

export function CaseMatcherView({
  episodes,
  onCreateFromFramework,
  onOpenEpisode,
}: CaseMatcherViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [frameworkScores, setFrameworkScores] = useState<Record<string, number> | null>(null);
  const [episodeScores, setEpisodeScores] = useState<Record<string, number> | null>(null);

  const handleSemanticMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 4) {
      setErrorMessage(
        'Describe a case premise, behavioral dynamic, or ethical question (at least 4 characters).'
      );
      return;
    }

    setErrorMessage('');
    setLoading(true);
    try {
      const response = await fetch('/api/matcher/semantic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query.trim(),
          episodeSummaries: episodes.map((ep) => ({
            id: ep.id,
            title: ep.title,
            thesis: ep.psychologicalThesis,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Semantic matching request failed.');
      }

      const fwMap: Record<string, number> = {};
      for (const item of data.rankedFrameworks ?? []) {
        fwMap[item.id] = item.similarity;
      }
      const epMap: Record<string, number> = {};
      for (const item of data.rankedEpisodes ?? []) {
        epMap[item.id] = item.similarity;
      }

      setFrameworkScores(fwMap);
      setEpisodeScores(epMap);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to compute semantic embeddings.'
      );
    } finally {
      setLoading(false);
    }
  };

  const visibleFrameworks = PSYCHOLOGICAL_FRAMEWORKS.filter(
    (fw) => category === 'All' || fw.category === category
  ).sort((a, b) => {
    if (!frameworkScores) return 0;
    return (frameworkScores[b.id] ?? 0) - (frameworkScores[a.id] ?? 0);
  });

  const rankedEpisodes = [...episodes].sort((a, b) => {
    if (!episodeScores) return 0;
    return (episodeScores[b.id] ?? 0) - (episodeScores[a.id] ?? 0);
  });

  const categories: CategoryFilter[] = [
    'All',
    'Behavioral Mechanism',
    'Relational Dynamic',
    'Forensic Bias',
    'Recovery & Resilience',
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-6 py-10">
      <div className="border-b border-[#1C1917]/12 pb-8">
        <p className="text-xs text-[#78716C]">Semantic Case & Framework Library</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
          Psychological Pattern Matcher
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57534E]">
          Describe an unresolved case angle, behavioral question, or relationship dynamic to rank the closest clinical frameworks and related channel dossiers by vector cosine similarity.
        </p>

        <form onSubmit={handleSemanticMatch} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="semantic-query-input" className="sr-only">
            Case premise or behavioral theme
          </label>
          <input
            id="semantic-query-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="e.g., A respected community volunteer gradually isolated an elderly donor while pressuring secrecy..."
            className="flex-1 rounded-md border border-[#1C1917]/20 bg-[#FBF9F5] px-4 py-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C3B2B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#8C3B2B] px-5 py-3 text-xs font-medium text-[#FBF9F5] whitespace-nowrap shrink-0 hover:bg-[#732F22] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            <span>{loading ? 'Matching Embeddings...' : 'Run Semantic Match'}</span>
          </button>
        </form>

        {errorMessage && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-[#B91C1C]">
            {errorMessage}
          </p>
        )}

        {/* Filter bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EBE6DF] p-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category === cat
                    ? 'bg-[#1C1917] text-[#FBF9F5]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {frameworkScores && (
            <button
              type="button"
              onClick={() => {
                setFrameworkScores(null);
                setEpisodeScores(null);
              }}
              className="text-xs font-medium text-[#57534E] underline-offset-4 hover:text-[#1C1917] hover:underline"
            >
              Clear Similarity Ranking
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Ranked Psychological Frameworks */}
        <section aria-labelledby="frameworks-list-heading" className="lg:col-span-8">
          <h2 id="frameworks-list-heading" className="font-serif text-xl font-semibold text-[#1C1917]">
            Clinical & Behavioral Frameworks ({visibleFrameworks.length})
          </h2>

          <div className="mt-5 space-y-5">
            {visibleFrameworks.map((fw) => {
              const sim = frameworkScores?.[fw.id];
              const recFormat = CONTENT_FORMATS.find((f) => f.id === fw.recommendedFormat);
              return (
                <article
                  key={fw.id}
                  className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#78716C]">
                    <div>
                      <span className="font-mono">{fw.code}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{fw.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Recommended: {recFormat?.name}</span>
                    </div>
                    {typeof sim === 'number' && (
                      <span className="font-mono font-medium tabular-nums text-[#8C3B2B]">
                        Similarity {(sim * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#1C1917]">
                    {fw.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#44403C]">{fw.summary}</p>

                  <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-[#1C1917]/10 pt-4 text-xs md:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-[#1C1917]">Clinical Reference</dt>
                      <dd className="mt-1 leading-relaxed text-[#57534E]">{fw.clinicalContext}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-[#8C3B2B]">Ethical Guardrail</dt>
                      <dd className="mt-1 leading-relaxed text-[#57534E]">{fw.ethicalGuardrail}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1917]/10 pt-4">
                    <span className="text-xs text-[#78716C]">{fw.audienceFit}</span>
                    <button
                      type="button"
                      onClick={() => onCreateFromFramework(fw)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C3B2B] hover:underline"
                    >
                      <span>Draft Episode from Framework</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Related Channel Dossiers */}
        <aside aria-labelledby="related-dossiers-heading" className="lg:col-span-4">
          <h2 id="related-dossiers-heading" className="font-serif text-xl font-semibold text-[#1C1917]">
            Related Episode Dossiers
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            Cross-reference existing channel scripts to maintain series continuity and avoid duplicate angles.
          </p>

          <div className="mt-5 divide-y divide-[#1C1917]/12 border-y border-[#1C1917]/12">
            {rankedEpisodes.map((ep) => {
              const sim = episodeScores?.[ep.id];
              return (
                <div key={ep.id} className="py-4">
                  <div className="flex items-baseline justify-between gap-2 text-xs text-[#78716C]">
                    <span className="font-mono">
                      {ep.code} · {ep.status}
                    </span>
                    {typeof sim === 'number' && (
                      <span className="font-mono font-medium tabular-nums text-[#8C3B2B]">
                        {(sim * 100).toFixed(1)}%
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-serif text-base font-semibold text-[#1C1917]">
                    {ep.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                    {ep.psychologicalThesis}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenEpisode(ep.id)}
                    className="mt-2.5 text-xs font-semibold text-[#263B59] hover:underline"
                  >
                    Open in Script Architect →
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
