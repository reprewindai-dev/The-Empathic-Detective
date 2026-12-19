import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { StudioView } from '../types/studio';

interface TopNavProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  onOpenNewEpisode: () => void;
}

const NAV_ITEMS: Array<{ id: StudioView; label: string }> = [
  { id: 'brief', label: 'Editorial Brief' },
  { id: 'architect', label: 'Script Architect' },
  { id: 'matcher', label: 'Case Matcher' },
  { id: 'mood', label: 'Mood Studio' },
  { id: 'strategy', label: 'Channel Strategy' },
];

export function TopNav({ activeView, onSelectView, onOpenNewEpisode }: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: StudioView) => {
    onSelectView(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1C1917]/10 bg-[#F7F4EE]/95">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6 sm:py-4">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('brief')}
          className="font-serif text-base font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C3B2B]"
        >
          The Empathic Detective
        </button>

        {/* Zone 2: Five concise single-line nav links */}
        <nav aria-label="Primary studio navigation" className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8C3B2B] ${
                  isActive
                    ? 'text-[#1C1917]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#8C3B2B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu trigger on narrow screens) */}
        <div className="flex items-center gap-2 shrink-0 sm:gap-3">
          <button
            type="button"
            onClick={onOpenNewEpisode}
            className="rounded-md bg-[#1C1917] px-3 py-2 text-xs font-medium text-[#F7F4EE] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#342F2B] sm:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
          >
            New Episode
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#1C1917]/15 text-[#1C1917] lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B2B]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Collapsible mobile navigation sheet */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile studio navigation"
          className="border-t border-[#1C1917]/10 bg-[#F7F4EE] px-6 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between rounded-md px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EBE6DF] text-[#1C1917]'
                      : 'text-[#57534E] hover:bg-[#EBE6DF]/60 hover:text-[#1C1917]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#8C3B2B]">Current</span>}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
