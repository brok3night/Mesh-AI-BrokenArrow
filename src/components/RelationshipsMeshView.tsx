import { FormEvent } from 'react';
import { ArrowLeftRight, GitBranch, Play } from 'lucide-react';
import { RELATIONSHIP_CATEGORY_META } from '../data/relationshipsLexicon';
import { AspectType, PartOfSpeech } from '../types/lexicon';
import { RelationshipNodeMeta, RelationshipProbeResult } from '../types/system';

interface RelationshipsOperationBarProps {
  selectedWord: string;
  meta: RelationshipNodeMeta | null;
  probeInput: string;
  onProbeInputChange: (val: string) => void;
  onRunProbe: () => void;
  probeResult: RelationshipProbeResult | null;
  showCanvasHighlight: boolean;
  onToggleCanvasHighlight: () => void;
  onSelectWord: (word: string) => void;
  onJumpToBehavior: (word: string) => void;
}

export function RelationshipsOperationBar({
  selectedWord,
  meta,
  probeInput,
  onProbeInputChange,
  onRunProbe,
  probeResult,
  showCanvasHighlight,
  onToggleCanvasHighlight,
  onSelectWord,
  onJumpToBehavior,
}: RelationshipsOperationBarProps) {
  const catMeta = meta ? RELATIONSHIP_CATEGORY_META[meta.category] : null;
  const feedback = probeResult?.coupling.feedbackLoop;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onRunProbe();
  };

  return (
    <div className="space-y-3 text-[11px]">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="w-3.5 h-3.5 shrink-0" style={{ color: catMeta?.color ?? '#EC4899' }} />
          <span className="font-semibold text-[var(--text-primary)] truncate">{selectedWord}</span>
        </div>
        {catMeta && (
          <span
            className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0"
            style={{ color: catMeta.color, borderColor: `${catMeta.color}45`, backgroundColor: `${catMeta.color}12` }}
          >
            {catMeta.short}
          </span>
        )}
      </div>

      {meta && (
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-[var(--text-muted)] uppercase tracking-wider">Direction</div>
            <div className="font-mono text-[var(--text-primary)] mt-0.5">{meta.directionality}</div>
          </div>
          <div className="px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-[var(--text-muted)] uppercase tracking-wider">Transitive</div>
            <div className="font-mono text-[var(--text-primary)] mt-0.5">
              {meta.transitive ? 'yes' : 'no'}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-1.5">
        <label className="block text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          Coupling Probe
        </label>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={probeInput}
            onChange={(e) => onProbeInputChange(e.target.value)}
            placeholder={`e.g. ${selectedWord} ${meta?.affectsBehaviors[0] ?? 'cascade'}`}
            className="flex-1 min-w-0 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-2.5 py-1.5 rounded bg-[var(--accent)] text-[var(--bg-canvas)] font-medium text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 hover:opacity-90 cursor-pointer"
          >
            <Play className="w-3 h-3" />
            Run
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          Highlight Coupled
        </span>
        <button
          type="button"
          onClick={onToggleCanvasHighlight}
          className={`px-2 py-0.5 rounded border text-[10px] font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            showCanvasHighlight
              ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent)]/10'
              : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          {showCanvasHighlight ? 'ON' : 'OFF'}
        </button>
      </div>

      {feedback && (
        <div className="p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-[var(--text-muted)] uppercase tracking-wider">R ↔ B Loop</span>
            <span className="font-mono text-[var(--text-primary)] tabular-nums">
              {feedback.stability} · {feedback.netShift >= 0 ? '+' : ''}
              {feedback.netShift.toFixed(2)}
            </span>
          </div>
          <p className="text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
            {feedback.summary}
          </p>
        </div>
      )}

      {meta && (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Aspect Channels
          </div>
          <div className="flex flex-wrap gap-1">
            {meta.connectedAspects.map((asp: AspectType) => (
              <button
                key={asp}
                type="button"
                onClick={() => onSelectWord(asp)}
                className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap shrink-0"
              >
                {asp}
              </button>
            ))}
          </div>
        </div>
      )}

      {meta && (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            POS Interface
          </div>
          <div className="flex flex-wrap gap-1">
            {meta.connectedPos.map((pos: PartOfSpeech) => (
              <button
                key={pos}
                type="button"
                onClick={() => onSelectWord(pos)}
                className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap shrink-0"
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      )}

      {meta && meta.affectsBehaviors.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <ArrowLeftRight className="w-3 h-3" />
            <span>Coupled Behaviors</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {Array.from(new Set([...meta.affectsBehaviors, ...meta.affectedByBehaviors]))
              .slice(0, 8)
              .map((beh) => (
                <button
                  key={beh}
                  type="button"
                  onClick={() => onJumpToBehavior(beh)}
                  className="px-1.5 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-[10px] font-mono text-emerald-300 hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {beh}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface RelationshipsInspectorPanelProps {
  word: string;
  meta: RelationshipNodeMeta;
  probeResult: RelationshipProbeResult | null;
  onSelectWord: (word: string) => void;
  onJumpToMeshNode: (meshId: 'system' | 'behaviors' | 'definitional' | 'identity' | 'speech' | 'damp' | 'audio', node: string) => void;
}

export function RelationshipsInspectorPanel({
  meta,
  probeResult,
  onSelectWord,
  onJumpToMeshNode,
}: RelationshipsInspectorPanelProps) {
  const catMeta = RELATIONSHIP_CATEGORY_META[meta.category];
  const coupling = probeResult?.coupling;

  return (
    <div className="space-y-3 text-[11px]">
      <div className="p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: catMeta.color }}>
            {catMeta.label}
          </span>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            {meta.directionality} · {meta.transitive ? 'transitive' : 'local'}
          </span>
        </div>
        <div className="font-semibold text-[var(--text-primary)]">{meta.role}</div>
        <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {meta.structuralRule}
        </p>
      </div>

      {coupling && (
        <>
          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Relationships → Behaviors
            </div>
            <div className="space-y-1">
              {coupling.relationshipsAffectBehavior.slice(0, 6).map((eff, idx) => {
                const pct = Math.min(100, Math.round(Math.abs(eff.delta) * 140));
                const neg = eff.delta < 0;
                return (
                  <div
                    key={`${eff.relationshipWord}-${eff.behaviorWord}-${idx}`}
                    className="p-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                      <span className="truncate">
                        <button
                          type="button"
                          onClick={() => onSelectWord(eff.relationshipWord)}
                          className="text-pink-300 hover:underline cursor-pointer"
                        >
                          {eff.relationshipWord}
                        </button>
                        <span className="text-[var(--text-muted)]"> {eff.effectMode} </span>
                        <button
                          type="button"
                          onClick={() => onJumpToMeshNode('behaviors', eff.behaviorWord)}
                          className="text-emerald-300 hover:underline cursor-pointer"
                        >
                          {eff.behaviorWord}
                        </button>
                      </span>
                      <span className={`tabular-nums shrink-0 ${neg ? 'text-rose-300' : 'text-emerald-300'}`}>
                        {eff.delta >= 0 ? '+' : ''}
                        {eff.delta.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded bg-[var(--bg-surface)] overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: neg ? '#FB7185' : '#10B981',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Behaviors → Relationships
            </div>
            <div className="space-y-1">
              {coupling.behaviorAffectsRelationships.slice(0, 6).map((eff, idx) => {
                const pct = Math.min(100, Math.round(Math.abs(eff.delta) * 140));
                const neg = eff.delta < 0;
                return (
                  <div
                    key={`${eff.behaviorWord}-${eff.relationshipWord}-${idx}`}
                    className="p-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                      <span className="truncate">
                        <button
                          type="button"
                          onClick={() => onJumpToMeshNode('behaviors', eff.behaviorWord)}
                          className="text-emerald-300 hover:underline cursor-pointer"
                        >
                          {eff.behaviorWord}
                        </button>
                        <span className="text-[var(--text-muted)]"> {eff.effectMode} </span>
                        <button
                          type="button"
                          onClick={() => onSelectWord(eff.relationshipWord)}
                          className="text-pink-300 hover:underline cursor-pointer"
                        >
                          {eff.relationshipWord}
                        </button>
                      </span>
                      <span className={`tabular-nums shrink-0 ${neg ? 'text-rose-300' : 'text-pink-300'}`}>
                        {eff.delta >= 0 ? '+' : ''}
                        {eff.delta.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded bg-[var(--bg-surface)] overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: neg ? '#FB7185' : '#EC4899',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="uppercase tracking-wider text-[var(--text-muted)]">
                Equilibrium ({coupling.feedbackLoop.iterations} steps)
              </span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {coupling.feedbackLoop.stability}
              </span>
            </div>
            <p className="text-[10.5px] leading-relaxed text-[var(--text-secondary)]">
              {coupling.feedbackLoop.summary}
            </p>
          </div>
        </>
      )}

      {probeResult && probeResult.directNeighbors.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Direct Relation Neighbors
          </div>
          <div className="flex flex-wrap gap-1">
            {probeResult.directNeighbors.map((n) => (
              <button
                key={n.word}
                type="button"
                onClick={() => onSelectWord(n.word)}
                className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer whitespace-nowrap shrink-0"
              >
                {n.word} <span className="text-[var(--text-muted)] tabular-nums">{n.weight.toFixed(2)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          Sibling Mesh Links
        </div>
        <div className="space-y-1">
          {(['system', 'definitional', 'identity', 'speech', 'damp', 'audio'] as const).map((meshId) => {
            const links = meta.crossMeshLinks[meshId];
            if (!links || links.length === 0) return null;
            return (
              <div
                key={meshId}
                className="flex items-center justify-between gap-2 text-[10px] px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <span className="uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                  {meshId}
                </span>
                <div className="flex flex-wrap justify-end gap-1 min-w-0">
                  {links.slice(0, 3).map((node) => (
                    <button
                      key={node}
                      type="button"
                      onClick={() => onJumpToMeshNode(meshId, node)}
                      className="font-mono text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {node}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
