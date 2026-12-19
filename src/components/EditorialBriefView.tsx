import { useState } from 'react';
import { ArrowRight, Check, BookOpen } from 'lucide-react';
import {
  AUDIENCE_SEGMENTS,
  CHANNEL_MISSION,
  CONTENT_FORMATS,
  HERO_IMAGE_PATH,
} from '../data/masterPlanData';
import type {
  ContentFormatId,
  EpisodeDossier,
  LaunchMilestone,
  StudioView,
} from '../types/studio';
import { evaluateEthicalClearance } from '../utils/strategyMath';

interface EditorialBriefViewProps {
  episodes: EpisodeDossier[];
  milestones: LaunchMilestone[];
  onToggleMilestone: (id: string) => void;
  onNavigate: (view: StudioView) => void;
  onStartFormatEpisode: (formatId: ContentFormatId) => void;
}

export function EditorialBriefView({
  episodes,
  milestones,
  onToggleMilestone,
  onNavigate,
  onStartFormatEpisode,
}: EditorialBriefViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedFormats, setFailedFormats] = useState<Record<string, boolean>>({});

  const clearedCount = episodes.filter((ep) => evaluateEthicalClearance(ep.ethics).isCleared).length;
  const completedMilestones = milestones.filter((m) => m.completed).length;
  const milestonePct = milestones.length
    ? Math.round((completedMilestones / milestones.length) * 100)
    : 0;

  const illustratedFormats = CONTENT_FORMATS.filter((f) => Boolean(f.imagePath));
  const indexFormats = CONTENT_FORMATS.filter((f) => !f.imagePath);

  const months: Array<1 | 2 | 3> = [1, 2, 3];

  return (
    <div className="mx-auto max-w-[1380px] px-6 py-10 lg:py-14">
      {/* Lead Editorial Hero Split */}
      <section aria-labelledby="hero-heading" className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between lg:col-span-6 lg:pr-6">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#78716C] uppercase">
              2025 Master Plan · Psychological True Crime Studio
            </p>
            <h1
              id="hero-heading"
              className="mt-4 font-serif text-[clamp(2.25rem,3.8vw,3.5rem)] leading-[1.12] font-semibold tracking-tight text-[#1C1917]"
            >
              We explore the mind behind the mystery, not the gore behind the headline.
            </h1>
            <p className="mt-6 max-w-prose text-base leading-relaxed text-[#44403C]">
              {CHANNEL_MISSION.mission}
            </p>

            {/* Restrained Ethics Mandate Block (hairline top/bottom rules, zero thick left bar) */}
            <div className="mt-8 border-y border-[#1C1917]/15 py-5">
              <p className="text-xs font-medium tracking-[0.12em] text-[#8C3B2B] uppercase">
                Governing Ethical Standard
              </p>
              <p className="mt-2 max-w-prose font-serif text-lg leading-relaxed italic text-[#292524]">
                “{CHANNEL_MISSION.ethicsRule}”
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('architect')}
              className="inline-flex items-center gap-2 rounded-md bg-[#8C3B2B] px-5 py-2.5 text-sm font-medium text-[#FBF9F5] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#732F22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
            >
              <span>Open Script Architect</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mood')}
              className="inline-flex items-center gap-2 rounded-md border border-[#1C1917]/20 bg-transparent px-5 py-2.5 text-sm font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#EBE6DF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
            >
              <span>Preview 3D Mood Studio</span>
            </button>
          </div>
        </div>

        <figure className="flex flex-col lg:col-span-6">
          <div className="relative flex-1 overflow-hidden rounded-lg border border-[#1C1917]/10 bg-[#26211D] min-h-[300px] lg:min-h-[440px]">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Mid-century walnut investigation desk beside a rain-streaked window illuminated by a warm antique brass banker lamp"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover lg:h-full"
              />
            ) : (
              <div className="flex h-full min-h-[340px] flex-col items-center justify-center bg-gradient-to-br from-[#2B2520] to-[#171412] p-8 text-center text-[#EBE6DF]">
                <BookOpen className="h-8 w-8 text-[#D6B892]" aria-hidden="true" />
                <p className="mt-3 font-serif text-xl">The Empathic Detective Archive</p>
                <p className="mt-1 text-xs text-[#A8A29E]">Cinematic Mood Desk Reference</p>
              </div>
            )}
          </div>
          <figcaption className="mt-2.5 flex items-center justify-between text-xs text-[#78716C]">
            <span className="font-serif italic">
              Fig. 0 — Narrative Atmosphere Study: Warm tungsten brass against cool slate dusk.
            </span>
            <span className="font-mono tabular-nums">Faceless Narration</span>
          </figcaption>
        </figure>
      </section>

      {/* Operational Utility Strip (Full-Width 4-Column Row below Hero Split) */}
      <section
        aria-label="Channel studio summary"
        className="mt-12 grid grid-cols-2 gap-6 border-y border-[#1C1917]/12 py-6 lg:grid-cols-4"
      >
        <div>
          <p className="text-xs text-[#78716C]">Weekly Release Cadence</p>
          <p className="mt-1 font-serif text-xl font-semibold text-[#1C1917]">Sun · Wed · Thu</p>
          <p className="mt-0.5 text-xs text-[#57534E]">1 Anchor + 2 Discovery Drivers</p>
        </div>
        <div>
          <p className="text-xs text-[#78716C]">Active Episode Slate</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {episodes.length}
          </p>
          <p className="mt-0.5 text-xs text-[#57534E]">Saved locally in studio workspace</p>
        </div>
        <div>
          <p className="text-xs text-[#78716C]">Ethical Gate Cleared</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {clearedCount} / {episodes.length}
          </p>
          <p className="mt-0.5 text-xs text-[#57534E]">5-pillar pre-publish verification</p>
        </div>
        <div>
          <p className="text-xs text-[#78716C]">90-Day Launch Progress</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            {milestonePct}%
          </p>
          <p className="mt-0.5 text-xs text-[#57534E]">
            {completedMilestones} of {milestones.length} milestones complete
          </p>
        </div>
      </section>

      {/* Section 01: Content Formats Architecture */}
      <section aria-labelledby="formats-heading" className="mt-16">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs text-[#78716C]">01. Programming Architecture</p>
            <h2 id="formats-heading" className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
              Five Distinct Editorial Formats
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#57534E]">
            Each twelve-minute documentary anchors the week while feeding short-form psychological insights and community dialogue.
          </p>
        </div>

        {/* Tier 2: Three Illustrated Primary Formats */}
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          {illustratedFormats.map((format) => (
            <article key={format.id} className="flex flex-col justify-between border-t border-[#1C1917]/15 pt-5">
              <div>
                <div className="overflow-hidden rounded-md border border-[#1C1917]/10 bg-[#EBE6DF] aspect-[4/3]">
                  {format.imagePath && !failedFormats[format.id] ? (
                    <img
                      src={format.imagePath}
                      alt={format.imageCaption || format.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedFormats((prev) => ({ ...prev, [format.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[#EBE6DF] p-6 text-center font-serif text-base text-[#57534E]">
                      {format.name}
                    </div>
                  )}
                </div>
                {format.imageCaption && (
                  <p className="mt-2 font-serif text-xs italic text-[#78716C]">
                    {format.imageCaption}
                  </p>
                )}
                <p className="mt-4 text-xs text-[#78716C]">
                  {format.duration} · {format.cadenceRole}
                </p>
                <h3 className="mt-1 font-serif text-xl font-semibold text-[#1C1917]">
                  {format.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#44403C]">
                  {format.description}
                </p>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onStartFormatEpisode(format.id)}
                  className="text-xs font-semibold text-[#8C3B2B] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
                >
                  Draft {format.name} Episode →
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Tier 3: Compact Text-Led Department Rows for Remaining 2 Formats */}
        <div className="mt-10 divide-y divide-[#1C1917]/12 border-y border-[#1C1917]/12">
          {indexFormats.map((format) => (
            <div
              key={format.id}
              className="grid grid-cols-1 gap-4 py-5 md:grid-cols-12 md:items-center"
            >
              <div className="md:col-span-4">
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  {format.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#78716C]">
                  {format.duration} · {format.platforms}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-[#44403C] md:col-span-6">
                {format.description}
              </p>
              <div className="md:col-span-2 md:text-right">
                <button
                  type="button"
                  onClick={() => onStartFormatEpisode(format.id)}
                  className="text-xs font-semibold text-[#8C3B2B] whitespace-nowrap underline-offset-4 hover:underline"
                >
                  Draft Episode →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 02: Target Audience Segments */}
      <section aria-labelledby="audience-heading" className="mt-16">
        <p className="text-xs text-[#78716C]">02. Audience Intelligence</p>
        <h2 id="audience-heading" className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
          Three Overlapping Core Readerships
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {AUDIENCE_SEGMENTS.map((seg, idx) => (
            <div
              key={seg.id}
              className="flex flex-col justify-between rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6"
            >
              <div>
                <p className="text-xs text-[#78716C]">
                  Segment 0{idx + 1} · {seg.ageRange}
                </p>
                <h3 className="mt-2 font-serif text-xl font-semibold text-[#1C1917]">
                  {seg.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#44403C]">{seg.summary}</p>
              </div>
              <dl className="mt-6 space-y-3 border-t border-[#1C1917]/10 pt-4 text-xs">
                <div>
                  <dt className="font-semibold text-[#1C1917]">Viewing Pattern</dt>
                  <dd className="mt-0.5 leading-relaxed text-[#57534E]">{seg.viewingHabits}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#1C1917]">Editorial Positioning</dt>
                  <dd className="mt-0.5 leading-relaxed text-[#57534E]">{seg.marketingAngle}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Section 03: Interactive 3-Month Focus Roadmap */}
      <section aria-labelledby="roadmap-heading" className="mt-16">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs text-[#78716C]">03. Execution Cadence</p>
            <h2 id="roadmap-heading" className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
              Three-Month Launch Focus
            </h2>
          </div>
          <p className="font-mono text-xs tabular-nums text-[#57534E]">
            {completedMilestones} / {milestones.length} Completed ({milestonePct}%)
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {months.map((monthNum) => {
            const monthItems = milestones.filter((m) => m.month === monthNum);
            const phaseTitle = monthItems[0]?.phaseTitle ?? `Month ${monthNum}`;
            return (
              <div
                key={monthNum}
                className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6"
              >
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">{phaseTitle}</h3>
                <ul className="mt-4 space-y-3">
                  {monthItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onToggleMilestone(item.id)}
                        aria-pressed={item.completed}
                        className="group flex w-full items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            item.completed
                              ? 'border-[#8C3B2B] bg-[#8C3B2B] text-[#FBF9F5]'
                              : 'border-[#1C1917]/25 bg-white group-hover:border-[#8C3B2B]'
                          }`}
                        >
                          {item.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span
                          className={`text-sm leading-snug ${
                            item.completed ? 'text-[#78716C] line-through' : 'text-[#292524]'
                          }`}
                        >
                          {item.task}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
