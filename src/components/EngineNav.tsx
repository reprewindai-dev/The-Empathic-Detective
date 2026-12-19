import { useState } from 'react';
import { Loader2, Menu, Play, X } from 'lucide-react';
import type { EngineView } from '../types/engine';

interface EngineNavProps {
  activeView: EngineView;
  onSelectView: (view: EngineView) => void;
  onRunCycle: () => void;
  isRunningCycle: boolean;
}

const NAV_ITEMS: Array<{ id: EngineView; label: string }> = [
  { id: 'command', label: 'Command' },
  { id: 'rsi', label: 'RSI Lab' },
  { id: 'queue', label: 'Output Queue' },
  { id: 'runtime', label: 'Runtime & Export' },
];

export function EngineNav({
  activeView,
  onSelectView,
  onRunCycle,
  isRunningCycle,
}: EngineNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (view: EngineView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2A313C] bg-[#0D1117]/95">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('command')}
          className="text-base font-bold tracking-tight text-[#EDF2F7] whitespace-nowrap shrink-0 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F59E0B]"
        >
          Rewind Engine
        </button>

        {/* Zone 2: Four concise single-line nav links */}
        <nav aria-label="Primary engine navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F59E0B] ${
                  isActive ? 'text-[#EDF2F7]' : 'text-[#8B949E] hover:text-[#EDF2F7]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#F59E0B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu trigger) */}
        <div className="flex items-center gap-2 shrink-0 sm:gap-3">
          <button
            type="button"
            onClick={onRunCycle}
            disabled={isRunningCycle}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#D97706] px-3.5 py-2 text-xs font-semibold text-[#0D1117] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F59E0B] disabled:opacity-60 sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            {isRunningCycle ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isRunningCycle ? 'Running Cycle...' : 'Run 24h Cycle'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A313C] text-[#EDF2F7] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile engine navigation"
          className="border-t border-[#2A313C] bg-[#0D1117] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between rounded-md px-3 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-[#161B22] text-[#EDF2F7]'
                      : 'text-[#8B949E] hover:bg-[#161B22]/60 hover:text-[#EDF2F7]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#F59E0B]">Active</span>}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
