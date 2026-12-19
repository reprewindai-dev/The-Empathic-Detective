import { useState } from 'react';
import { Check } from 'lucide-react';
import { PRODUCTION_STACK } from '../data/masterPlanData';
import type { BrandChecklistItem, KpiInputs, MonetizationInputs } from '../types/studio';
import {
  calculateMonetizationForecast,
  calculateRepurposingYield,
  evaluateKpiBenchmarks,
} from '../utils/strategyMath';

interface ChannelStrategyViewProps {
  brandChecklist: BrandChecklistItem[];
  onToggleBrandItem: (id: string) => void;
}

type StrategyTab = 'kpis' | 'monetization' | 'operations';

export function ChannelStrategyView({
  brandChecklist,
  onToggleBrandItem,
}: ChannelStrategyViewProps) {
  const [activeTab, setActiveTab] = useState<StrategyTab>('kpis');

  const [kpiInputs, setKpiInputs] = useState<KpiInputs>({
    watchTimePct: 67,
    ctrRecommendedPct: 5.4,
    ctrSearchPct: 9.2,
    returningViewerPct: 23,
    commentRatePct: 6.1,
    subConversionPct: 1.3,
  });

  const [monInputs, setMonInputs] = useState<MonetizationInputs>({
    monthlyViews: 85000,
    subscribers: 6400,
    affiliateConversions: 18,
    avgAffiliateCommission: 22,
    memberConversionPct: 1.8,
    sponsorshipSlots: 2,
    sponsorshipCpm: 32,
  });

  const [monthlyDocs, setMonthlyDocs] = useState(4);

  const kpiResults = evaluateKpiBenchmarks(kpiInputs);
  const kpiOnTarget = kpiResults.filter((r) => r.status === 'On Target').length;
  const forecast = calculateMonetizationForecast(monInputs);
  const repurposing = calculateRepurposingYield(monthlyDocs);

  const brandCheckedCount = brandChecklist.filter((i) => i.checked).length;
  const pillars: Array<'Audio' | 'Visual' | 'Content' | 'Community'> = [
    'Audio',
    'Visual',
    'Content',
    'Community',
  ];

  return (
    <div className="mx-auto max-w-[1380px] px-6 py-10">
      <div className="flex flex-col gap-6 border-b border-[#1C1917]/12 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs text-[#78716C]">Channel Operations & Growth Modeler</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">
            Channel Strategy & Monetization
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#57534E]">
            Benchmark episode retention against Master Plan targets, forecast revenue across the four monetization stages, and audit brand consistency.
          </p>
        </div>

        {/* Clean segmented control for Strategy sub-views */}
        <div
          role="tablist"
          aria-label="Strategy sections"
          className="inline-flex items-center gap-1 rounded-lg bg-[#EBE6DF] p-1 self-start lg:self-auto"
        >
          {(
            [
              { id: 'kpis', label: 'KPI Benchmarks' },
              { id: 'monetization', label: 'Monetization Model' },
              { id: 'operations', label: 'Repurposing & Brand' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: KPI BENCHMARK DIAGNOSTICS */}
      {activeTab === 'kpis' && (
        <section className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Current Channel Analytics
            </h2>
            <p className="mt-1 text-xs text-[#78716C]">
              Adjust your rolling 28-day metrics to evaluate channel health against 2025 Master Plan targets.
            </p>

            <div className="mt-6 space-y-5">
              {[
                {
                  key: 'watchTimePct' as const,
                  label: 'Watch Time Percentage',
                  min: 20,
                  max: 95,
                  step: 1,
                  targetText: 'Target: 65%+',
                  suffix: '%',
                },
                {
                  key: 'ctrRecommendedPct' as const,
                  label: 'Click-Through Rate (Recommended)',
                  min: 1,
                  max: 15,
                  step: 0.2,
                  targetText: 'Target: 5%+',
                  suffix: '%',
                },
                {
                  key: 'ctrSearchPct' as const,
                  label: 'Click-Through Rate (Search)',
                  min: 2,
                  max: 20,
                  step: 0.2,
                  targetText: 'Target: 10%+',
                  suffix: '%',
                },
                {
                  key: 'returningViewerPct' as const,
                  label: 'Returning Viewer Rate',
                  min: 5,
                  max: 60,
                  step: 1,
                  targetText: 'Target: 20%+',
                  suffix: '%',
                },
                {
                  key: 'commentRatePct' as const,
                  label: 'Comment Rate',
                  min: 0.5,
                  max: 15,
                  step: 0.1,
                  targetText: 'Target: 7%+',
                  suffix: '%',
                },
                {
                  key: 'subConversionPct' as const,
                  label: 'Subscriber Conversion Rate',
                  min: 0.1,
                  max: 5,
                  step: 0.1,
                  targetText: 'Target: 1%+',
                  suffix: '%',
                },
              ].map((control) => (
                <div key={control.key}>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`kpi-${control.key}`} className="font-medium text-[#292524]">
                      {control.label}
                    </label>
                    <span className="font-mono tabular-nums text-[#1C1917]">
                      {kpiInputs[control.key]}
                      {control.suffix} <span className="text-[#78716C]">({control.targetText})</span>
                    </span>
                  </div>
                  <input
                    id={`kpi-${control.key}`}
                    type="range"
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={kpiInputs[control.key]}
                    onChange={(e) =>
                      setKpiInputs((prev) => ({
                        ...prev,
                        [control.key]: Number(e.target.value),
                      }))
                    }
                    className="mt-2 h-1.5 w-full cursor-pointer accent-[#8C3B2B]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between border-b border-[#1C1917]/12 pb-4">
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                Benchmark Diagnostics
              </h2>
              <p className="font-mono text-sm tabular-nums text-[#44403C]">
                {kpiOnTarget} / {kpiResults.length} Metrics On Target
              </p>
            </div>

            <div className="mt-4 divide-y divide-[#1C1917]/10">
              {kpiResults.map((row) => (
                <div key={row.id} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:items-center">
                  <div className="sm:col-span-5">
                    <p className="text-sm font-semibold text-[#1C1917]">{row.label}</p>
                    <p className="mt-0.5 text-xs text-[#57534E]">{row.guidance}</p>
                  </div>
                  <div className="font-mono text-sm tabular-nums text-[#1C1917] sm:col-span-4 sm:text-right">
                    {row.actual}
                    {row.unit}{' '}
                    <span className="text-xs text-[#78716C]">
                      / {row.target}
                      {row.unit} target
                    </span>
                  </div>
                  <div className="sm:col-span-3 sm:text-right">
                    <span
                      className={`text-xs font-semibold ${
                        row.status === 'On Target'
                          ? 'text-[#14532D]'
                          : row.status === 'Needs Focus'
                            ? 'text-[#9A3412]'
                            : 'text-[#991B1B]'
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: FOUR-STAGE MONETIZATION ROADMAP MODELER */}
      {activeTab === 'monetization' && (
        <section className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Revenue Assumptions
            </h2>
            <p className="mt-1 text-xs text-[#78716C]">
              Model growth across AdSense, ethical affiliates, tiered memberships ($4–$25), and aligned sponsorships ($20–$50 CPM).
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="mon-views" className="font-medium text-[#292524]">
                    Monthly Views
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {monInputs.monthlyViews.toLocaleString()}
                  </span>
                </div>
                <input
                  id="mon-views"
                  type="range"
                  min={5000}
                  max={500000}
                  step={5000}
                  value={monInputs.monthlyViews}
                  onChange={(e) =>
                    setMonInputs((p) => ({ ...p, monthlyViews: Number(e.target.value) }))
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#8C3B2B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="mon-subs" className="font-medium text-[#292524]">
                    Total Subscribers (1,000+ for Stage 1)
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {monInputs.subscribers.toLocaleString()}
                  </span>
                </div>
                <input
                  id="mon-subs"
                  type="range"
                  min={200}
                  max={50000}
                  step={200}
                  value={monInputs.subscribers}
                  onChange={(e) =>
                    setMonInputs((p) => ({ ...p, subscribers: Number(e.target.value) }))
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#8C3B2B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="mon-aff" className="font-medium text-[#292524]">
                    Monthly Affiliate Conversions (Books / Courses / Safety)
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {monInputs.affiliateConversions} × ${monInputs.avgAffiliateCommission}
                  </span>
                </div>
                <input
                  id="mon-aff"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={monInputs.affiliateConversions}
                  onChange={(e) =>
                    setMonInputs((p) => ({ ...p, affiliateConversions: Number(e.target.value) }))
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#8C3B2B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="mon-mem" className="font-medium text-[#292524]">
                    Membership Conversion (Target: 1%–5%)
                  </label>
                  <span className="font-mono tabular-nums text-[#1C1917]">
                    {monInputs.memberConversionPct}%
                  </span>
                </div>
                <input
                  id="mon-mem"
                  type="range"
                  min={0}
                  max={5}
                  step={0.1}
                  value={monInputs.memberConversionPct}
                  onChange={(e) =>
                    setMonInputs((p) => ({ ...p, memberConversionPct: Number(e.target.value) }))
                  }
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#8C3B2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mon-slots" className="block text-xs font-medium text-[#292524]">
                    Sponsor Slots / Mo
                  </label>
                  <input
                    id="mon-slots"
                    type="number"
                    min={0}
                    max={8}
                    value={monInputs.sponsorshipSlots}
                    onChange={(e) =>
                      setMonInputs((p) => ({ ...p, sponsorshipSlots: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="mon-cpm" className="block text-xs font-medium text-[#292524]">
                    Sponsor CPM ($20–$50)
                  </label>
                  <input
                    id="mon-cpm"
                    type="number"
                    min={15}
                    max={60}
                    value={monInputs.sponsorshipCpm}
                    onChange={(e) =>
                      setMonInputs((p) => ({ ...p, sponsorshipCpm: Number(e.target.value) || 20 }))
                    }
                    className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-6 border-b border-[#1C1917]/12 pb-6 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#78716C]">Projected Monthly</p>
                <p
                  data-testid="projected-monthly-revenue"
                  className="mt-1 font-mono text-3xl font-medium tabular-nums text-[#1C1917]"
                >
                  ${forecast.totalMonthly.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#78716C]">Annualized Run Rate</p>
                <p className="mt-1 font-mono text-3xl font-medium tabular-nums text-[#1C1917]">
                  ${forecast.totalAnnual.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#78716C]">Current Maturity</p>
                <p className="mt-2 font-serif text-base font-semibold text-[#8C3B2B]">
                  {forecast.activeStageLabel}
                </p>
              </div>
            </div>

            <div className="mt-6 divide-y divide-[#1C1917]/10">
              {[
                {
                  stage: 'Stage One · Months 1–6',
                  title: 'AdSense & Shorts Fund',
                  detail: 'YouTube Partner baseline (1,000 subscribers + 4,000 watch hours). Benchmark: $50–$500/mo.',
                  amount: forecast.stageOneAdSense,
                },
                {
                  stage: 'Stage Two · Months 4–9',
                  title: 'Affiliate Collaborations',
                  detail: 'Curated psychology books, courses, therapy services, and safety tools with full disclosure. Benchmark: $100–$1,000/mo.',
                  amount: forecast.stageTwoAffiliates,
                },
                {
                  stage: 'Stage Three · Months 7–12',
                  title: 'Membership Tiering (Basic $4–5 · Mid $9–10 · Premium $19–25)',
                  detail: 'Early access, extended clinical breakdowns, live Q&As, and research archives. Benchmark: $500–$3,000/mo.',
                  amount: forecast.stageThreeMemberships,
                },
                {
                  stage: 'Stage Four · Months 10+',
                  title: 'Editorial Sponsorships ($20–$50 CPM)',
                  detail: 'Aligned therapy platforms, advocacy groups, publishers, and educational institutions with full editorial control.',
                  amount: forecast.stageFourSponsorships,
                },
              ].map((item) => (
                <div key={item.title} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:items-center">
                  <div className="sm:col-span-9">
                    <p className="text-xs text-[#78716C]">{item.stage}</p>
                    <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#1C1917]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#57534E]">{item.detail}</p>
                  </div>
                  <div className="font-mono text-lg font-medium tabular-nums text-[#1C1917] sm:col-span-3 sm:text-right">
                    ${item.amount.toLocaleString()}/mo
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CROSS-PLATFORM REPURPOSING, BRAND CHECKLIST & PRODUCTION STACK */}
      {activeTab === 'operations' && (
        <div className="mt-8 space-y-12">
          {/* Repurposing Yield Calculator */}
          <section className="rounded-lg border border-[#1C1917]/12 bg-[#FBF9F5] p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                  Cross-Platform Distribution Multiplier
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  Every 12-minute anchor documentary feeds a multi-platform discovery funnel.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <label htmlFor="monthly-docs" className="text-xs font-medium text-[#292524]">
                  Monthly Mini-Documentaries:
                </label>
                <input
                  id="monthly-docs"
                  type="range"
                  min={1}
                  max={8}
                  value={monthlyDocs}
                  onChange={(e) => setMonthlyDocs(Number(e.target.value))}
                  className="w-28 cursor-pointer accent-[#8C3B2B]"
                />
                <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1917]">
                  {monthlyDocs}/mo
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#1C1917]/10 pt-5 sm:grid-cols-3 lg:grid-cols-7">
              {[
                { label: 'Psychology Minutes', value: repurposing.psychologyMinutes },
                { label: 'Case Hook Teasers', value: repurposing.caseHookTeasers },
                { label: 'LinkedIn Essays', value: repurposing.linkedinReflections },
                { label: 'Quote Graphics', value: repurposing.quoteGraphics },
                { label: 'X / Threads', value: repurposing.twitterThreads },
                { label: 'Email Briefs', value: repurposing.emailExclusives },
                { label: 'Total Output', value: repurposing.totalDerivativeAssets, highlight: true },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-xs text-[#78716C]">{stat.label}</p>
                  <p
                    className={`mt-1 font-mono text-2xl font-medium tabular-nums ${
                      stat.highlight ? 'text-[#8C3B2B]' : 'text-[#1C1917]'
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Brand Consistency Checklist */}
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Brand Consistency Checklist
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#57534E]">
                {brandCheckedCount} / {brandChecklist.length} Verified
              </span>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {pillars.map((pillar) => (
                <div key={pillar} className="border-t border-[#1C1917]/15 pt-4">
                  <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                    {pillar} Consistency
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {brandChecklist
                      .filter((item) => item.pillar === pillar)
                      .map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => onToggleBrandItem(item.id)}
                            aria-pressed={item.checked}
                            className="flex w-full items-start gap-2.5 text-left"
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                item.checked
                                  ? 'border-[#8C3B2B] bg-[#8C3B2B] text-white'
                                  : 'border-[#1C1917]/25 bg-white'
                              }`}
                            >
                              {item.checked && <Check className="h-3 w-3" aria-hidden="true" />}
                            </span>
                            <span
                              className={`text-xs leading-relaxed ${
                                item.checked ? 'text-[#78716C] line-through' : 'text-[#292524]'
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Production Technology Stack */}
          <section>
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Production Technology Stack
            </h2>
            <div className="mt-5 divide-y divide-[#1C1917]/12 border-y border-[#1C1917]/12">
              {PRODUCTION_STACK.map((row) => (
                <div
                  key={row.stage}
                  className="grid grid-cols-1 gap-3 py-4 md:grid-cols-12 md:items-baseline"
                >
                  <div className="font-serif text-base font-semibold text-[#1C1917] md:col-span-3">
                    {row.stage}
                  </div>
                  <div className="text-xs font-medium text-[#8C3B2B] md:col-span-3">
                    {row.tools}
                  </div>
                  <p className="text-sm text-[#44403C] md:col-span-6">{row.protocol}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
