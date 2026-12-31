import { ShieldCheck } from 'lucide-react';
import type { AppView } from '../core/types';

interface TopBarProps {
  activeView: AppView;
  pendingApprovalCount: number;
  onSelectView: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'command', label: 'Command' },
  { id: 'departments', label: 'Departments' },
  { id: 'vision', label: 'Vision' },
  { id: 'memory', label: 'Memory' },
  { id: 'security', label: 'Security' },
];

export function TopBar({ activeView, pendingApprovalCount, onSelectView }: TopBarProps) {
  return (
    <header className="relative z-30 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8 bg-[#060c1c] border-b border-sky-400/15 shrink-0">
      {/* Zone 1: Single wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('command')}
        className="font-display text-xl font-bold tracking-[0.18em] text-sky-100 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        THOR
      </button>

      {/* Zone 2: Concise single-line navigation links */}
      <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'text-sky-300 border-sky-400'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-sky-400/40'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <button
        type="button"
        onClick={() => onSelectView('security')}
        className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-colors bg-[#d4a853] text-[#080d1a] hover:bg-[#e2ba6d]"
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="tabular-nums">
          {pendingApprovalCount > 0 ? `Approvals (${pendingApprovalCount})` : 'Approvals'}
        </span>
      </button>
    </header>
  );
}

export function MobileNavBar({ activeView, onSelectView }: Omit<TopBarProps, 'pendingApprovalCount'>) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 px-2 flex items-center justify-around bg-[#060c1c] border-t border-sky-400/15"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectView(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              isActive ? 'text-sky-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
