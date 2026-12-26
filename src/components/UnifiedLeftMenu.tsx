import React from 'react';
import {
  ChevronRight,
  Compass,
  CornerDownRight,
  Cpu,
  Maximize2,
  Menu,
  MessageSquare,
  PanelLeft,
  PanelLeftClose,
  X,
} from 'lucide-react';
import type { AppView } from './TopBar';

export type LeftMenuTabTone =
  | 'accent'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'emerald'
  | 'fuchsia'
  | 'default';

export interface LeftMenuTabItem {
  id: string;
  label: string;
  badge?: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: LeftMenuTabTone;
  group?: 'primary' | 'subsection' | 'utility';
}

interface UnifiedLeftMenuProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  sectionLabel: string;
  contextLabel: string;
  contextTone?: LeftMenuTabTone;
  onClickSectionBreadcrumb?: () => void;
  tabs: LeftMenuTabItem[];
  activeTabId: string;
  onSelectTab: (tabId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onToggleMobileOpen: () => void;
  isHidden?: boolean;
  onTraceCycle: () => void;
  selectedWord: string;
  canExpand?: boolean;
  onExpand?: () => void;
  /** Slot ref passed downward so active sections can portal top/right panels into the left rail. */
  children: React.ReactNode;
}

const TONE_VARS: Record<
  LeftMenuTabTone,
  { text: string; soft: string; border: string }
> = {
  accent: {
    text: 'var(--accent-text)',
    soft: 'var(--accent-soft)',
    border: 'var(--accent-border)',
  },
  violet: {
    text: 'var(--tone-violet)',
    soft: 'var(--tone-violet-soft)',
    border: 'var(--tone-violet-border)',
  },
  amber: {
    text: 'var(--tone-amber)',
    soft: 'var(--tone-amber-soft)',
    border: 'var(--tone-amber-border)',
  },
  rose: {
    text: 'var(--tone-rose)',
    soft: 'var(--tone-rose-soft)',
    border: 'var(--tone-rose-border)',
  },
  sky: {
    text: 'var(--tone-sky)',
    soft: 'var(--tone-sky-soft)',
    border: 'var(--tone-sky-border)',
  },
  emerald: {
    text: 'var(--tone-emerald)',
    soft: 'var(--tone-emerald-soft)',
    border: 'var(--tone-emerald-border)',
  },
  fuchsia: {
    text: 'var(--tone-fuchsia)',
    soft: 'var(--tone-fuchsia-soft)',
    border: 'var(--tone-fuchsia-border)',
  },
  default: {
    text: 'var(--text-primary)',
    soft: 'var(--bg-elevated)',
    border: 'var(--border-strong)',
  },
};

const SECTION_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'mesh', label: 'Meshes', icon: Compass },
  { id: 'system', label: 'System', icon: Cpu },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
];

export const UnifiedLeftMenu: React.FC<UnifiedLeftMenuProps> = ({
  activeView,
  onSelectView,
  sectionLabel,
  contextLabel,
  contextTone = 'accent',
  onClickSectionBreadcrumb,
  tabs,
  activeTabId,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onToggleMobileOpen,
  isHidden = false,
  onTraceCycle,
  selectedWord,
  canExpand = false,
  onExpand,
  children,
}) => {
  if (isHidden) return null;

  const subsectionTabs = tabs.filter((t) => t.group === 'subsection');
  const persistentTabs = tabs.filter((t) => t.group !== 'subsection');
  const contextVars = TONE_VARS[contextTone];

  const renderTabButton = (tab: LeftMenuTabItem, isSubsectionRow = false) => {
    const isSelected = activeTabId === tab.id;
    const Icon = tab.icon;
    const isDistinctColor = tab.group === 'utility' || isSubsectionRow;
    const tone = TONE_VARS[tab.tone ?? (tab.group === 'utility' ? 'violet' : 'accent')];

    const buttonStyle: React.CSSProperties = {
      borderRadius: 'var(--radius-control)',
      ...(isSelected
        ? {
            backgroundColor: tone.soft,
            borderColor: tone.border,
            color: tone.text,
          }
        : isDistinctColor
        ? {
            backgroundColor: 'var(--bg-surface-alt)',
            borderColor: tone.border,
            color: tone.text,
          }
        : undefined),
    };

    return (
      <button
        key={tab.id}
        type="button"
        role="tab"
        aria-selected={isSelected}
        onClick={() => onSelectTab(tab.id)}
        className={`px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 border ${
          isSelected
            ? 'font-semibold'
            : isDistinctColor
            ? 'hover:opacity-100 opacity-85'
            : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
        }`}
        style={buttonStyle}
      >
        {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
        <span>{tab.label}</span>
        {tab.badge !== undefined && (
          <span className="font-mono tabular-nums text-[10px] opacity-80">
            {tab.badge}
          </span>
        )}
      </button>
    );
  };

  const renderBrand = (compact?: boolean) => (
    <button
      type="button"
      onClick={() => onSelectView('mesh')}
      className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-0"
      style={{ borderRadius: 'var(--radius-control)' }}
    >
      <svg
        width={compact ? '20' : '22'}
        height={compact ? '20' : '22'}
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
      <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
        BentArrow
      </span>
    </button>
  );

  const renderPanelContent = (isDrawer: boolean) => (
    <>
      {/* Brand + Collapse Header */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
        {renderBrand()}
        <div className="flex items-center gap-1.5 shrink-0">
          {canExpand && onExpand && !isDrawer && (
            <button
              type="button"
              onClick={onExpand}
              title="Expand mesh full screen"
              aria-label="Expand mesh full screen"
              className="p-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={isDrawer ? onToggleMobileOpen : onToggleCollapse}
            title={isDrawer ? 'Close menu' : 'Collapse left menu'}
            aria-label={isDrawer ? 'Close menu' : 'Collapse left menu'}
            className="p-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            {isDrawer ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Section Switcher (Consolidated from TopBar) */}
      <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] shrink-0">
        <nav
          role="tablist"
          aria-label="Primary sections"
          className="grid grid-cols-3 gap-1 p-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          {SECTION_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(item.id)}
                className={`px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center justify-center gap-1.5 border ${
                  isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border-[var(--accent-border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border-transparent'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Breadcrumb + Subsection Options + Persistent Breadcrumb Tabs */}
      <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1.5 shrink-0">
        <div
          aria-label="Menu breadcrumb"
          className="flex items-center justify-between gap-2 text-[10px] font-mono min-w-0"
        >
          <div className="flex items-center gap-1 min-w-0">
            {onClickSectionBreadcrumb ? (
              <button
                type="button"
                onClick={onClickSectionBreadcrumb}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {sectionLabel}
              </button>
            ) : (
              <span className="text-[var(--text-muted)] whitespace-nowrap shrink-0">
                {sectionLabel}
              </span>
            )}
            <ChevronRight
              className="w-3 h-3 text-[var(--text-muted)] opacity-70 shrink-0"
              aria-hidden="true"
            />
            <span
              className="font-semibold truncate"
              style={{ color: contextVars.text }}
            >
              {contextLabel}
            </span>
          </div>
          <span className="tabular-nums text-[var(--text-muted)] shrink-0">
            {tabs.length} tabs
          </span>
        </div>

        {/* New Subsection Options directly underneath the breadcrumb */}
        {subsectionTabs.length > 0 && (
          <div
            role="tablist"
            aria-label={`${contextLabel} options`}
            className="flex items-center gap-1 overflow-x-auto pb-0.5 pl-1"
          >
            <CornerDownRight
              className="w-3 h-3 shrink-0 opacity-75"
              style={{ color: contextVars.text }}
              aria-hidden="true"
            />
            {subsectionTabs.map((tab) => renderTabButton(tab, true))}
          </div>
        )}

        {/* Persistent Navigation & Colored Utility Breadcrumb Tabs (e.g., Meshes, Inspector) */}
        <div
          role="tablist"
          aria-label={`${sectionLabel} navigation tabs`}
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
        >
          {persistentTabs.map((tab) => renderTabButton(tab, false))}
        </div>
      </div>

      {/* Active Tab Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--bg-surface)]">
        {children}
      </div>

      {/* Footer Primary Action */}
      <div className="px-3 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] shrink-0">
        <button
          type="button"
          onClick={() => {
            onTraceCycle();
            if (isDrawer) onToggleMobileOpen();
          }}
          className="theme-btn-primary w-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          Trace {selectedWord} Cycle
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Slim Bar */}
      <div className="md:hidden h-11 px-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileOpen}
            aria-label="Open menu"
            className="p-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] cursor-pointer shrink-0"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <Menu className="w-4 h-4" />
          </button>
          {renderBrand(true)}
          <span className="text-[11px] font-mono text-[var(--text-muted)] truncate">
            / {contextLabel}
          </span>
        </div>
        {canExpand && onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label="Expand mesh full screen"
            className="p-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] cursor-pointer shrink-0"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Mobile Overlay Drawer */}
      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={onToggleMobileOpen}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[min(92vw,380px)] h-full flex flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] overflow-hidden">
            {renderPanelContent(true)}
          </aside>
        </div>
      )}

      {/* Desktop Collapsed Floating Opener */}
      {isCollapsed && (
        <div className="hidden md:flex fixed top-2.5 left-2.5 z-40 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Show left menu"
            aria-label="Show left menu"
            className="px-2.5 py-1.5 text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <PanelLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
        </div>
      )}

      {/* Desktop Unified Left Workbench Rail */}
      <aside
        className={`${
          isCollapsed ? 'hidden' : 'hidden md:flex'
        } md:w-[356px] xl:w-[392px] h-full shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] flex-col overflow-hidden`}
      >
        {renderPanelContent(false)}
      </aside>
    </>
  );
};
