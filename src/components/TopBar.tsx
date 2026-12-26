import React from 'react';
import { Compass, Cpu, MessageSquare } from 'lucide-react';

export type AppView = 'mesh' | 'system' | 'chat';

export type SystemSubTab =
  | 'architecture'
  | 'connectivity'
  | 'primitives'
  | 'matrix'
  | 'compare'
  | 'correlations'
  | 'studio';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onTraceCycle: () => void;
  selectedWord: string;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'mesh', label: 'Meshes', icon: Compass },
  { id: 'system', label: 'System', icon: Cpu },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onTraceCycle,
  selectedWord,
}) => {
  return (
    <header className="h-14 px-5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-6 shrink-0">
      <button
        type="button"
        onClick={() => onSelectView('mesh')}
        className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{ borderRadius: 'var(--radius-control)' }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="2"
            y="2"
            width="20"
            height="20"
            rx="4"
            stroke="var(--border-strong)"
            strokeWidth="1.25"
            fill="var(--bg-surface-alt)"
          />
          <path
            d="M7 16V10.5C7 9.12 8.12 8 9.5 8H16.5M16.5 8L13.5 5M16.5 8L13.5 11"
            stroke="var(--accent)"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
          BentArrow
        </span>
        <span className="hidden sm:inline-block text-[11px] font-mono text-[var(--text-muted)] pl-2 border-l border-[var(--border-subtle)]">
          Relational Console
        </span>
      </button>

      <nav
        className="flex items-center gap-1 p-1 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] overflow-x-auto"
        style={{ borderRadius: 'var(--radius-control)' }}
        aria-label="Primary sections"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] flex items-center gap-1.5 ${
                isActive
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onTraceCycle}
          className="theme-btn-primary px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          Trace {selectedWord} Cycle
        </button>
      </div>
    </header>
  );
};
