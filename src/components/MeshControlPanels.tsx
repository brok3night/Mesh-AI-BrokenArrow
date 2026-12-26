import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { useTheme } from '../theme/themeConfig';
import { AspectType, PartOfSpeech, RelationalMeshModel } from '../types/lexicon';

interface LexiconBrowserPanelProps {
  model: RelationalMeshModel;
  selectedWord: string;
  onSelectWord: (word: string) => void;
}

export const LexiconBrowserPanel: React.FC<LexiconBrowserPanelProps> = ({
  model,
  selectedWord,
  onSelectWord,
}) => {
  const { readableColor } = useTheme();
  const [search, setSearch] = useState('');
  const [posFilter, setPosFilter] = useState<PartOfSpeech | 'all'>('all');

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return model.words.filter((w) => {
      if (posFilter !== 'all' && w.pos !== posFilter) return false;
      if (q && !w.word.includes(q) && !w.definition.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [model.words, posFilter, search]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter words or definitions..."
            aria-label="Filter closed lexicon words"
            className="theme-input w-full pl-8 pr-7 py-1.5 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1 bg-[var(--bg-surface-alt)] p-0.5 border border-[var(--border-subtle)]"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <button
            type="button"
            onClick={() => setPosFilter('all')}
            className={`flex-1 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              posFilter === 'all'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            All
          </button>
          {POS_ORDER.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPosFilter(pos)}
              className={`flex-1 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                posFilter === pos
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
              }`}
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              {POS_META[pos].short}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
          <span>
            Showing {filteredWords.length} of {model.words.length} entries
          </span>
          <span>Selected: {selectedWord}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
        {filteredWords.map((w) => {
          const sig = model.signatures[w.word];
          const isSelected = w.word === selectedWord;
          const posMeta = POS_META[w.pos];
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onSelectWord(w.word)}
              className={`w-full px-4 py-2 text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {w.word}
                  </span>
                  <span className="text-[10px] font-mono" style={{ color: readableColor(posMeta.color) }}>
                    {posMeta.label}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">{w.definition}</p>
              </div>
              <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)] shrink-0">
                {sig?.signatureCode}
              </span>
            </button>
          );
        })}
        {filteredWords.length === 0 && (
          <div className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
            No matching words in this closed lexicon.
          </div>
        )}
      </div>
    </div>
  );
};

interface MeshControlsPanelProps {
  maxOrder: number;
  onChangeMaxOrder: (val: number) => void;
  alpha: number;
  onChangeAlpha: (val: number) => void;
  activeAspects: Set<AspectType>;
  onToggleAspect: (aspect: AspectType) => void;
  showFundamentalEdges: boolean;
  onToggleFundamentalEdges: () => void;
  showExponentialArcs: boolean;
  onToggleExponentialArcs: () => void;
  exponentialThreshold: number;
  onChangeExponentialThreshold: (val: number) => void;
}

export const MeshControlsPanel: React.FC<MeshControlsPanelProps> = ({
  maxOrder,
  onChangeMaxOrder,
  alpha,
  onChangeAlpha,
  activeAspects,
  onToggleAspect,
  showFundamentalEdges,
  onToggleFundamentalEdges,
  showExponentialArcs,
  onToggleExponentialArcs,
  exponentialThreshold,
  onChangeExponentialThreshold,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5">
      <div className="space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="order-slider" className="text-[var(--text-secondary)] font-medium">
              Exponential Order (k)
            </label>
            <span className="font-mono tabular-nums" style={{ color: 'var(--tone-amber)' }}>
              k = 1 … {maxOrder}
            </span>
          </div>
          <input
            id="order-slider"
            type="range"
            min={1}
            max={6}
            step={1}
            value={maxOrder}
            onChange={(e) => onChangeMaxOrder(Number(e.target.value))}
            className="w-full cursor-pointer"
            style={{ accentColor: 'var(--accent)' }}
          />
          <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
            <span>Fundamental</span>
            <span>Cascade</span>
            <span>Closed Series</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="alpha-slider" className="text-[var(--text-secondary)] font-medium">
              Coupling Decay (α)
            </label>
            <span className="font-mono tabular-nums text-[var(--accent-text)]">
              α = {alpha.toFixed(2)}
            </span>
          </div>
          <input
            id="alpha-slider"
            type="range"
            min={0.2}
            max={0.95}
            step={0.05}
            value={alpha}
            onChange={(e) => onChangeAlpha(Number(e.target.value))}
            className="w-full cursor-pointer"
            style={{ accentColor: 'var(--accent)' }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="thresh-slider" className="text-[var(--text-secondary)] font-medium">
              Arc Visibility Cutoff
            </label>
            <span className="font-mono tabular-nums text-[var(--text-secondary)]">
              ≥ {exponentialThreshold.toFixed(2)}
            </span>
          </div>
          <input
            id="thresh-slider"
            type="range"
            min={0.01}
            max={0.14}
            step={0.01}
            value={exponentialThreshold}
            onChange={(e) => onChangeExponentialThreshold(Number(e.target.value))}
            className="w-full cursor-pointer"
            style={{ accentColor: 'var(--accent)' }}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
        <div className="text-xs font-medium text-[var(--text-secondary)]">Graph Layer Visibility</div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFundamentalEdges}
            className={`flex-1 py-1.5 px-2 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showFundamentalEdges
                ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
                : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            Fundamental A¹
          </button>
          <button
            type="button"
            onClick={onToggleExponentialArcs}
            className={`flex-1 py-1.5 px-2 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showExponentialArcs
                ? 'text-[var(--text-primary)]'
                : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={{
              borderRadius: 'var(--radius-control)',
              ...(showExponentialArcs
                ? {
                    backgroundColor: 'var(--tone-amber-soft)',
                    borderColor: 'var(--tone-amber-border)',
                    color: 'var(--tone-amber)',
                  }
                : {}),
            }}
          >
            Exponential e^(αA)
          </button>
        </div>
      </div>

      <div className="pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Definition Aspect Layers</span>
          <span className="font-mono tabular-nums text-[11px] text-[var(--text-muted)]">
            {activeAspects.size}/{ASPECT_ORDER.length} active
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ASPECT_ORDER.map((aspect) => {
            const active = activeAspects.has(aspect);
            const meta = ASPECT_META[aspect];
            return (
              <button
                key={aspect}
                type="button"
                onClick={() => onToggleAspect(aspect)}
                className={`px-2.5 py-1.5 text-left text-[11px] border transition-colors flex items-center gap-2 cursor-pointer truncate ${
                  active
                    ? 'bg-[var(--bg-surface-alt)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: active ? meta.color : 'var(--border-strong)' }}
                />
                <span className="truncate">{meta.label.split(' / ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
