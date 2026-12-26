import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Globe2, Network, Search } from 'lucide-react';
import { ASPECT_META } from '../data/closedLexicon';
import {
  CORRELATED_DOMAIN_META,
  CorrelatedKnowledgeDomain,
} from '../data/correlatedKnowledgeCorpus';
import {
  CorrelatedConnectionMapping,
  CorrelatedDomainSummary,
} from '../engine/correlatedConnectionEngine';
import { PRIMITIVE_META } from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { NexusMeshId } from '../types/system';

interface CorrelatedMappingViewProps {
  mappings: CorrelatedConnectionMapping[];
  domainSummaries: CorrelatedDomainSummary[];
  onInspectInMesh: (meshId: NexusMeshId, word: string) => void;
  filtersPortalTarget?: HTMLElement | null;
  detailPortalTarget?: HTMLElement | null;
}

type OriginFilter = 'all' | 'corpus_knowledge' | 'intrinsic_definitional';

const MESH_LABEL: Record<NexusMeshId, string> = {
  system: 'System',
  behaviors: 'Behaviors',
  relationships: 'Relationships',
  definitional: 'Definitional',
  identity: 'Identity',
  speech: 'Speech',
  damp: 'DAMP',
  audio: 'Audio Output',
};

export const CorrelatedMappingView: React.FC<CorrelatedMappingViewProps> = ({
  mappings,
  domainSummaries,
  onInspectInMesh,
  filtersPortalTarget,
  detailPortalTarget,
}) => {
  const { readableColor } = useTheme();
  const [selectedDomain, setSelectedDomain] = useState<CorrelatedKnowledgeDomain | 'all'>('all');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMappingId, setSelectedMappingId] = useState<string | null>(
    mappings[0]?.id ?? null
  );

  const filteredMappings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappings.filter((m) => {
      if (selectedDomain !== 'all' && m.domain !== selectedDomain) return false;
      if (originFilter !== 'all' && m.sourceOrigin !== originFilter) return false;
      if (q) {
        const hay = `${m.source} ${m.target} ${m.relationLabel} ${m.entryTitle} ${m.scientificPrinciple} ${m.primitiveId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mappings, selectedDomain, originFilter, searchQuery]);

  const activeMapping = useMemo(() => {
    return (
      filteredMappings.find((m) => m.id === selectedMappingId) ??
      filteredMappings[0] ??
      mappings[0] ??
      null
    );
  }, [filteredMappings, selectedMappingId, mappings]);

  const totalCorpusPairs = useMemo(
    () => mappings.filter((m) => m.sourceOrigin === 'corpus_knowledge').length,
    [mappings]
  );
  const totalIntrinsicPairs = useMemo(
    () => mappings.filter((m) => m.sourceOrigin === 'intrinsic_definitional').length,
    [mappings]
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Calibration, Domain Summary & Filter Strip (portaled to left menu when target provided) */}
      {(() => {
        const filtersNode = (
          <div
            className={
              filtersPortalTarget
                ? 'flex flex-col divide-y divide-[var(--border-subtle)] w-full overflow-y-auto'
                : 'contents'
            }
          >
      <div className={filtersPortalTarget ? 'px-4 py-3 bg-[var(--bg-surface)] flex flex-col gap-3' : 'px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-4 shrink-0'}>
        <div className="flex items-center gap-3">
          <Globe2 className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Correlated Knowledge &amp; Definitional Connection Map
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Scientific, philosophical, logical, and cybernetic laws projected onto Definitional Mesh harmonics and synchronized across all 7 meshes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 font-mono tabular-nums text-xs shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
              Mapped Links
            </span>
            <span className="text-[var(--text-primary)] font-semibold">{mappings.length}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
              Web Corpus Pairs
            </span>
            <span className="text-[var(--accent-text)] font-semibold">{totalCorpusPairs}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] block">
              Intrinsic Definitional
            </span>
            <span className="font-semibold" style={{ color: 'var(--tone-emerald)' }}>
              {totalIntrinsicPairs}
            </span>
          </div>
        </div>
      </div>

      {/* Domain Cards Bar */}
      <div className={filtersPortalTarget ? 'px-4 py-3 bg-[var(--bg-canvas)] grid grid-cols-2 gap-2' : 'px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 shrink-0'}>
        {domainSummaries.map((sum) => {
          const meta = CORRELATED_DOMAIN_META[sum.domain];
          const isSelected = selectedDomain === sum.domain;
          return (
            <button
              key={sum.domain}
              type="button"
              onClick={() => setSelectedDomain(isSelected ? 'all' : sum.domain)}
              className={`text-left p-2.5 border transition-colors cursor-pointer ${
                isSelected
                  ? ''
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
              style={{
                borderRadius: 'var(--radius-control)',
                ...(isSelected
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-border)',
                    }
                  : {}),
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                <span className="truncate" style={{ color: readableColor(meta.color) }}>
                  {meta.shortLabel}
                </span>
                <span className="font-mono tabular-nums text-[var(--text-muted)]">
                  {sum.corpusPairCount + sum.intrinsicPairCount}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                <span>r={(sum.meanCorrelationScore * 100).toFixed(0)}%</span>
                <span className="truncate ml-2 text-[var(--text-secondary)]">
                  {sum.topPairLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className={filtersPortalTarget ? 'px-4 py-3 bg-[var(--bg-surface)] flex flex-col gap-2.5' : 'px-6 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 shrink-0'}>
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: 'all', label: 'All Sources' },
              { id: 'corpus_knowledge', label: 'Web Research Corpus' },
              { id: 'intrinsic_definitional', label: 'Intrinsic Definitional' },
            ] as Array<{ id: OriginFilter; label: string }>
          ).map((f) => {
            const active = originFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setOriginFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--accent-text)]'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{
                  borderRadius: 'var(--radius-control)',
                  ...(active
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-border)',
                      }
                    : {}),
                }}
              >
                {f.label}
              </button>
            );
          })}
          {selectedDomain !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedDomain('all')}
              className="px-2 py-1 text-[11px] font-mono border cursor-pointer whitespace-nowrap"
              style={{
                borderRadius: 'var(--radius-control)',
                borderColor: 'var(--tone-amber-border)',
                color: 'var(--tone-amber)',
                backgroundColor: 'var(--tone-amber-soft)',
              }}
            >
              Reset Domain ({CORRELATED_DOMAIN_META[selectedDomain].shortLabel}) ×
            </button>
          )}
        </div>

        <div className="relative w-72 max-w-full">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter word, law, or primitive..."
            className="theme-input w-full pl-8 pr-3 py-1 text-xs"
          />
        </div>
      </div>
          </div>
        );
        return filtersPortalTarget ? createPortal(filtersNode, filtersPortalTarget) : filtersNode;
      })()}

      {/* Main Table Stage (Right detail inspector portaled to left menu when target provided) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Correlated Connections List */}
        <div
          className={`flex-1 overflow-y-auto ${
            detailPortalTarget ? '' : 'border-r border-[var(--border-subtle)]'
          }`}
        >
          <div className="sticky top-0 z-10 grid grid-cols-12 gap-2 px-4 py-2 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
            <div className="col-span-3">Concept Pair</div>
            <div className="col-span-2">Domain</div>
            <div className="col-span-3">Relation / Mechanism</div>
            <div className="col-span-2">Aspect Couple</div>
            <div className="col-span-2 text-right">r · cosH · Flux</div>
          </div>

          {filteredMappings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)] font-mono">
              No correlated connections match the current filter.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredMappings.map((item) => {
                const dMeta = CORRELATED_DOMAIN_META[item.domain];
                const isSelected = activeMapping?.id === item.id;
                const primMeta = PRIMITIVE_META[item.primitiveId];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMappingId(item.id)}
                    className={`w-full text-left grid grid-cols-12 gap-2 px-4 py-2.5 items-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)]'
                        : 'hover:bg-[var(--bg-surface-alt)]'
                    }`}
                  >
                    <div className="col-span-3 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-primary)] truncate">
                        <span className="font-semibold text-[var(--accent-text)]">
                          {item.source}
                        </span>
                        <span className="text-[var(--text-muted)]">↔</span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {item.target}
                        </span>
                      </div>
                      <div
                        className="text-[10px] font-mono truncate"
                        style={{ color: readableColor(primMeta.color) }}
                      >
                        {primMeta.label} ·{' '}
                        {item.sourceOrigin === 'corpus_knowledge' ? 'Corpus' : 'Intrinsic'}
                      </div>
                    </div>

                    <div
                      className="col-span-2 min-w-0 text-[11px] truncate"
                      style={{ color: readableColor(dMeta.color) }}
                    >
                      {dMeta.shortLabel}
                    </div>

                    <div className="col-span-3 min-w-0">
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {item.relationLabel}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">
                        {item.entryTitle}
                      </div>
                    </div>

                    <div className="col-span-2 text-[10px] font-mono truncate">
                      <span style={{ color: readableColor(ASPECT_META[item.aspect].color) }}>
                        {item.aspect}
                      </span>
                      <span className="text-[var(--text-muted)]"> → </span>
                      <span style={{ color: readableColor(ASPECT_META[item.targetAspect].color) }}>
                        {item.targetAspect}
                      </span>
                    </div>

                    <div className="col-span-2 text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                      <span className="text-[var(--accent-text)] font-semibold">
                        {(item.correlationScore * 100).toFixed(0)}%
                      </span>
                      <span className="text-[var(--text-muted)]"> · </span>
                      <span>{item.harmonicCosine.toFixed(2)}</span>
                      <span className="text-[var(--text-muted)]"> · </span>
                      <span style={{ color: 'var(--tone-emerald)' }}>
                        {item.bidirectionalExpFlux.toFixed(2)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail & 6-Mesh Projection Console (portaled to left menu when target provided) */}
        {(() => {
          const detailNode = (
        <div
          className={
            detailPortalTarget
              ? 'w-full flex-1 min-h-0 overflow-y-auto bg-[var(--bg-surface)] p-4 space-y-4'
              : 'w-[420px] shrink-0 overflow-y-auto bg-[var(--bg-surface)] p-5 space-y-5'
          }
        >
          {activeMapping ? (
            <>
              <div className="space-y-1.5 pb-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span
                    style={{
                      color: readableColor(CORRELATED_DOMAIN_META[activeMapping.domain].color),
                    }}
                  >
                    {CORRELATED_DOMAIN_META[activeMapping.domain].label}
                  </span>
                  <span className="text-[var(--text-muted)]">
                    {activeMapping.sourceAttribution}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-lg font-mono font-semibold text-[var(--text-primary)]">
                  <button
                    type="button"
                    onClick={() => onInspectInMesh('definitional', activeMapping.source)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {activeMapping.source}
                  </button>
                  <span className="text-[var(--text-muted)]">↔</span>
                  <button
                    type="button"
                    onClick={() => onInspectInMesh('definitional', activeMapping.target)}
                    className="text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    {activeMapping.target}
                  </button>
                </div>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {activeMapping.entryTitle} — {activeMapping.relationLabel}
                </div>
              </div>

              {/* Quantitative Metrics Grid */}
              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                <div className="p-2.5 theme-subcard">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase">
                    Correlated Strength
                  </div>
                  <div className="text-lg font-semibold text-[var(--accent-text)] mt-0.5">
                    {(activeMapping.correlationScore * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-2.5 theme-subcard">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase">
                    12-Harmonic Cosine
                  </div>
                  <div className="text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {activeMapping.harmonicCosine.toFixed(3)}
                  </div>
                </div>
                <div className="p-2.5 theme-subcard">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase">
                    e^(αA) Bi-Flux
                  </div>
                  <div
                    className="text-sm font-semibold mt-0.5"
                    style={{ color: 'var(--tone-emerald)' }}
                  >
                    {activeMapping.bidirectionalExpFlux.toFixed(3)}
                  </div>
                </div>
                <div className="p-2.5 theme-subcard">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase">
                    6-Aspect Overlap
                  </div>
                  <div
                    className="text-sm font-semibold mt-0.5"
                    style={{ color: 'var(--tone-amber)' }}
                  >
                    {activeMapping.sharedAspectOverlap.toFixed(3)}
                  </div>
                </div>
              </div>

              {/* Scientific / Philosophical Law Summary */}
              <div className="p-3 theme-subcard space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Definitional Principle &amp; Coupling Rule
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {activeMapping.scientificPrinciple}
                </p>
                <div className="pt-1.5 flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>
                    Aspect:{' '}
                    <span
                      style={{ color: readableColor(ASPECT_META[activeMapping.aspect].color) }}
                    >
                      {activeMapping.aspect}
                    </span>{' '}
                    →{' '}
                    <span
                      style={{
                        color: readableColor(ASPECT_META[activeMapping.targetAspect].color),
                      }}
                    >
                      {activeMapping.targetAspect}
                    </span>
                  </span>
                  <span
                    style={{
                      color: readableColor(PRIMITIVE_META[activeMapping.primitiveId].color),
                    }}
                  >
                    {PRIMITIVE_META[activeMapping.primitiveId].label}
                  </span>
                </div>
              </div>

              {/* Cross-Mesh Operational Projections */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <Network className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    Cross-Mesh Application Projections
                  </span>
                  <span>{activeMapping.meshProjections.length} links</span>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onInspectInMesh('definitional', activeMapping.source)}
                    className="w-full text-left p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[var(--accent-text)]">
                        Definitional: {activeMapping.source} → {activeMapping.target}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Inspect directly inside closed Definitional manifold.
                    </div>
                  </button>

                  {activeMapping.meshProjections.map((proj, idx) => (
                    <button
                      key={`${proj.meshId}-${proj.sourceWord}-${proj.targetWord}-${idx}`}
                      type="button"
                      onClick={() => onInspectInMesh(proj.meshId, proj.sourceWord)}
                      className="w-full text-left p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
                      style={{ borderRadius: 'var(--radius-control)' }}
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[var(--text-secondary)]">
                          {MESH_LABEL[proj.meshId]}:{' '}
                          <span style={{ color: 'var(--tone-emerald)' }}>{proj.sourceWord}</span> →{' '}
                          <span className="text-[var(--text-primary)]">{proj.targetWord}</span>
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          {proj.presentInMesh ? 'ACTIVE' : 'ANCHOR'}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {proj.mechanism}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-[var(--text-muted)] font-mono">
              Select a correlated pair to inspect cross-mesh mappings.
            </div>
          )}
        </div>
          );
          return detailPortalTarget ? createPortal(detailNode, detailPortalTarget) : detailNode;
        })()}
      </div>
    </div>
  );
};
