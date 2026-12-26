import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  GitBranch,
  HelpCircle,
  MessageSquare,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { ASPECT_META } from '../data/closedLexicon';
import {
  DISCOVERY_MECHANISM_META,
  DISCOVERY_MECHANISM_ORDER,
  DiscoveredDefinitionalLink,
  DiscoveryMechanism,
  MeshTopologySnapshot,
  computeMeshTopologySnapshot,
  generateComplexQuestionsFromLinks,
  mineLatentDefinitionalConnections,
} from '../engine/definitionConnectivityEngine';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import { NexusMeshId } from '../types/system';

interface DefinitionConnectivityViewProps {
  baseModels: Record<NexusMeshId, RelationalMeshModel>;
  liveModels: Record<NexusMeshId, RelationalMeshModel>;
  onWeaveLinks: (links: DiscoveredDefinitionalLink[]) => void;
  onInspectInMesh: (meshId: NexusMeshId, word: string) => void;
  onAskComplexQuestion: (question: string) => void;
  filtersPortalTarget?: HTMLElement | null;
  detailPortalTarget?: HTMLElement | null;
}

const MESH_ORDER: NexusMeshId[] = [
  'definitional',
  'system',
  'behaviors',
  'relationships',
  'identity',
  'speech',
  'damp',
  'audio',
];

const MESH_LABELS: Record<NexusMeshId, string> = {
  definitional: 'Definitional',
  system: 'System',
  behaviors: 'Behaviors',
  relationships: 'Relationships',
  identity: 'Identity',
  speech: 'Speech',
  damp: 'DAMP',
  audio: 'Audio Output',
};

type StatusFilter = 'all' | 'unwoven' | 'woven';

function formatDelta(after: number, before: number, unit = '', decimals = 0, invertGood = false) {
  const diff = after - before;
  if (Math.abs(diff) < (decimals === 0 ? 0.5 : 0.05)) return null;
  const isGood = invertGood ? diff < 0 : diff > 0;
  const sign = diff > 0 ? '+' : '';
  return {
    text: `${sign}${diff.toFixed(decimals)}${unit}`,
    color: isGood ? 'var(--tone-emerald)' : 'var(--tone-amber)',
  };
}

export const DefinitionConnectivityView: React.FC<DefinitionConnectivityViewProps> = ({
  baseModels,
  liveModels,
  onWeaveLinks,
  onInspectInMesh,
  onAskComplexQuestion,
  filtersPortalTarget,
  detailPortalTarget,
}) => {
  const { readableColor } = useTheme();
  const [selectedMesh, setSelectedMesh] = useState<NexusMeshId>('definitional');
  const [mechanismFilter, setMechanismFilter] = useState<DiscoveryMechanism | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);

  const meshSnapshots = useMemo(() => {
    const out = {} as Record<
      NexusMeshId,
      { base: MeshTopologySnapshot; live: MeshTopologySnapshot }
    >;
    for (const id of MESH_ORDER) {
      out[id] = {
        base: computeMeshTopologySnapshot(id, baseModels[id]),
        live: computeMeshTopologySnapshot(id, liveModels[id]),
      };
    }
    return out;
  }, [baseModels, liveModels]);

  const discoveredLinks = useMemo(
    () =>
      mineLatentDefinitionalConnections(liveModels[selectedMesh], selectedMesh, {
        perMechanismLimit: 65,
        includeAlreadyWoven: true,
        maxTotal: 320,
      }),
    [liveModels, selectedMesh]
  );

  // Also mine orphan rescues across all 7 meshes for one-click global rescue
  const globalOrphanRescues = useMemo(() => {
    const all: DiscoveredDefinitionalLink[] = [];
    for (const id of MESH_ORDER) {
      const snap = meshSnapshots[id].live;
      if (snap.zeroInDegreeCount === 0 && snap.noCycleCount === 0) continue;
      const mined = mineLatentDefinitionalConnections(liveModels[id], id, {
        perMechanismLimit: 120,
        includeAlreadyWoven: false,
        maxTotal: 160,
      });
      all.push(...mined.filter((l) => l.mechanism === 'orphan_rescue'));
    }
    return all;
  }, [liveModels, meshSnapshots]);

  const mechanismCounts = useMemo(() => {
    const counts: Record<DiscoveryMechanism, { total: number; unwoven: number }> = {
      orphan_rescue: { total: 0, unwoven: 0 },
      science_mechanism: { total: 0, unwoven: 0 },
      instrument_outcome: { total: 0, unwoven: 0 },
      transitive_bridge: { total: 0, unwoven: 0 },
      co_function_sibling: { total: 0, unwoven: 0 },
      reciprocal_closure: { total: 0, unwoven: 0 },
      boundary_polarity: { total: 0, unwoven: 0 },
    };
    for (const l of discoveredLinks) {
      counts[l.mechanism].total += 1;
      if (!l.alreadyWoven) counts[l.mechanism].unwoven += 1;
    }
    return counts;
  }, [discoveredLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return discoveredLinks.filter((l) => {
      if (mechanismFilter !== 'all' && l.mechanism !== mechanismFilter) return false;
      if (statusFilter === 'unwoven' && l.alreadyWoven) return false;
      if (statusFilter === 'woven' && !l.alreadyWoven) return false;
      if (q) {
        const hay = `${l.source} ${l.target} ${l.relationSummary} ${l.howTheyWorkTogether} ${l.mediators.join(' ')} ${l.sharedTerms.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [discoveredLinks, mechanismFilter, statusFilter, searchQuery]);

  const activeLink = useMemo(
    () =>
      filteredLinks.find((l) => l.id === selectedLinkId) ??
      filteredLinks[0] ??
      discoveredLinks[0] ??
      null,
    [filteredLinks, selectedLinkId, discoveredLinks]
  );

  const unwovenFiltered = useMemo(
    () => filteredLinks.filter((l) => !l.alreadyWoven),
    [filteredLinks]
  );

  const generatedQuestions = useMemo(
    () => generateComplexQuestionsFromLinks(discoveredLinks, 5),
    [discoveredLinks]
  );

  const totals = useMemo(() => {
    let baseZero = 0;
    let liveZero = 0;
    let baseLow = 0;
    let liveLow = 0;
    let totalWoven = 0;
    let totalEdges = 0;
    let totalWords = 0;
    for (const id of MESH_ORDER) {
      const b = meshSnapshots[id].base;
      const l = meshSnapshots[id].live;
      baseZero += b.zeroInDegreeCount;
      liveZero += l.zeroInDegreeCount;
      baseLow += b.lowInDegreeCount;
      liveLow += l.lowInDegreeCount;
      totalWoven += l.wovenEdges;
      totalEdges += l.directEdges;
      totalWords += l.totalWords;
    }
    return { baseZero, liveZero, baseLow, liveLow, totalWoven, totalEdges, totalWords };
  }, [meshSnapshots]);

  const activeSnap = meshSnapshots[selectedMesh];
  const sccDelta = formatDelta(
    activeSnap.live.stronglyConnectedPercent,
    activeSnap.base.stronglyConnectedPercent,
    '%',
    1,
    false
  );
  const zeroDelta = formatDelta(
    activeSnap.live.zeroInDegreeCount,
    activeSnap.base.zeroInDegreeCount,
    '',
    0,
    true
  );
  const lowDelta = formatDelta(
    activeSnap.live.lowInDegreeCount,
    activeSnap.base.lowInDegreeCount,
    '',
    0,
    true
  );
  const disambigDelta = formatDelta(
    activeSnap.live.disambiguationGainPercent,
    activeSnap.base.disambiguationGainPercent,
    '%',
    1,
    false
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Calibration, Mesh Selector & Discovery Filter Strip (portaled to left menu when target provided) */}
      {(() => {
        const filtersNode = (
          <div
            className={
              filtersPortalTarget
                ? 'flex flex-col divide-y divide-[var(--border-subtle)] w-full overflow-y-auto'
                : 'contents'
            }
          >
      <div className={filtersPortalTarget ? 'px-4 py-3 bg-[var(--bg-surface)] flex flex-col gap-3' : 'px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-4 shrink-0'}>
        <div className="flex items-start gap-3 min-w-0">
          <GitBranch className="w-4 h-4 text-[var(--accent-text)] mt-0.5 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Definition Connectivity Lab
            </h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Mine latent relationships across existing definitions only — zero new terms imported
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 font-mono tabular-nums text-xs shrink-0 flex-wrap">
          <div>
            <span className="text-[10px] text-[var(--text-muted)] block">Existing terms</span>
            <span className="font-semibold text-[var(--text-primary)]">{totals.totalWords}</span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--text-muted)] block">Woven links</span>
            <span className="font-semibold text-[var(--accent-text)]">{totals.totalWoven}</span>
          </div>
          <div>
            <span className="text-[10px] text-[var(--text-muted)] block">Zero-in orphans</span>
            <span
              className="font-semibold"
              style={{ color: totals.liveZero === 0 ? 'var(--tone-emerald)' : 'var(--tone-rose)' }}
            >
              {totals.liveZero}
              {totals.baseZero > totals.liveZero && (
                <span className="text-[10px] text-[var(--text-muted)] ml-1">
                  (from {totals.baseZero})
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {globalOrphanRescues.length > 0 && (
              <button
                type="button"
                onClick={() => onWeaveLinks(globalOrphanRescues)}
                className="theme-btn-secondary px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-[var(--tone-rose)]" />
                <span>Rescue {globalOrphanRescues.length} orphan links</span>
              </button>
            )}
            <button
              type="button"
              disabled={unwovenFiltered.length === 0}
              onClick={() => onWeaveLinks(unwovenFiltered.slice(0, 40))}
              className="theme-btn-primary px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Weave top {Math.min(40, unwovenFiltered.length)}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mesh Selector & Live Before/After Strip */}
      <div className="px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div
          role="tablist"
          aria-label="Target mesh"
          className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          {MESH_ORDER.map((mId) => {
            const snap = meshSnapshots[mId].live;
            const active = selectedMesh === mId;
            return (
              <button
                key={mId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedMesh(mId);
                  setSelectedLinkId(null);
                }}
                className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent-border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                <span>{MESH_LABELS[mId]}</span>
                {snap.zeroInDegreeCount > 0 && (
                  <span
                    className="font-mono tabular-nums text-[10px]"
                    style={{ color: 'var(--tone-rose)' }}
                  >
                    {snap.zeroInDegreeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-5 font-mono tabular-nums text-[11px] flex-wrap">
          <div>
            <span className="text-[var(--text-muted)] mr-1.5">SCC</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {activeSnap.live.stronglyConnectedPercent.toFixed(1)}%
            </span>
            {sccDelta && (
              <span className="ml-1 text-[10px]" style={{ color: sccDelta.color }}>
                {sccDelta.text}
              </span>
            )}
          </div>
          <div>
            <span className="text-[var(--text-muted)] mr-1.5">Zero-in</span>
            <span
              className="font-semibold"
              style={{
                color:
                  activeSnap.live.zeroInDegreeCount === 0
                    ? 'var(--tone-emerald)'
                    : 'var(--tone-rose)',
              }}
            >
              {activeSnap.live.zeroInDegreeCount}
            </span>
            {zeroDelta && (
              <span className="ml-1 text-[10px]" style={{ color: zeroDelta.color }}>
                {zeroDelta.text}
              </span>
            )}
          </div>
          <div>
            <span className="text-[var(--text-muted)] mr-1.5">Low-in (≤2)</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {activeSnap.live.lowInDegreeCount}
            </span>
            {lowDelta && (
              <span className="ml-1 text-[10px]" style={{ color: lowDelta.color }}>
                {lowDelta.text}
              </span>
            )}
          </div>
          <div>
            <span className="text-[var(--text-muted)] mr-1.5">Edges</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {activeSnap.live.directEdges}
            </span>
            <span className="text-[var(--accent-text)] ml-1 text-[10px]">
              (+{activeSnap.live.wovenEdges} woven)
            </span>
          </div>
          <div>
            <span className="text-[var(--text-muted)] mr-1.5">Disambig</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {activeSnap.live.disambiguationGainPercent.toFixed(1)}%
            </span>
            {disambigDelta && (
              <span className="ml-1 text-[10px]" style={{ color: disambigDelta.color }}>
                {disambigDelta.text}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Discovery Mechanism Filter Strip */}
      <div className="px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setMechanismFilter('all')}
            className={`px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              mechanismFilter === 'all'
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            All ({discoveredLinks.length})
          </button>
          {DISCOVERY_MECHANISM_ORDER.map((mech) => {
            const meta = DISCOVERY_MECHANISM_META[mech];
            const counts = mechanismCounts[mech];
            const isSelected = mechanismFilter === mech;
            return (
              <button
                key={mech}
                type="button"
                onClick={() => setMechanismFilter(isSelected ? 'all' : mech)}
                className={`px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                    : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{
                  borderRadius: 'var(--radius-control)',
                  color: isSelected ? readableColor(meta.color) : undefined,
                }}
              >
                {meta.shortLabel}{' '}
                <span className="font-mono tabular-nums opacity-75">
                  {counts.unwoven}/{counts.total}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-0.5 p-0.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unwoven', label: 'New' },
                { id: 'woven', label: 'Woven' },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{ borderRadius: 'calc(var(--radius-control) - 2px)' }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-56 max-w-full">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter existing term..."
              className="theme-input w-full pl-8 pr-3 py-1 text-xs"
            />
          </div>
        </div>
      </div>
          </div>
        );
        return filtersPortalTarget ? createPortal(filtersNode, filtersPortalTarget) : filtersNode;
      })()}

      {/* Main Table Stage (Right detail panel portaled into unified left menu when target provided) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Table: Discovered Existing-Term Connections */}
        <div
          className={`flex-1 overflow-y-auto ${
            detailPortalTarget ? '' : 'border-r border-[var(--border-subtle)]'
          }`}
        >
          <div className="sticky top-0 z-10 grid grid-cols-12 gap-2 px-4 py-2 text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
            <div className="col-span-3">Component link</div>
            <div className="col-span-2">Mechanism</div>
            <div className="col-span-4">Evidence / mediator</div>
            <div className="col-span-1 text-right">Spec</div>
            <div className="col-span-2 text-right">Status</div>
          </div>

          {filteredLinks.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--text-muted)]">
              No discovered connections match the current filter.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredLinks.map((link) => {
                const meta = DISCOVERY_MECHANISM_META[link.mechanism];
                const isSelected = activeLink?.id === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => setSelectedLinkId(link.id)}
                    className={`w-full text-left grid grid-cols-12 gap-2 px-4 py-2.5 items-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)]'
                        : 'hover:bg-[var(--bg-surface-alt)]'
                    }`}
                  >
                    <div className="col-span-3 min-w-0 font-mono text-xs truncate">
                      <span className="font-semibold text-[var(--accent-text)]">{link.source}</span>
                      <span className="text-[var(--text-muted)] mx-1">→</span>
                      <span className="font-semibold text-[var(--text-primary)]">{link.target}</span>
                    </div>

                    <div
                      className="col-span-2 text-[11px] truncate"
                      style={{ color: readableColor(meta.color) }}
                    >
                      {meta.shortLabel}
                    </div>

                    <div className="col-span-4 text-[11px] text-[var(--text-secondary)] truncate">
                      {link.relationSummary}
                    </div>

                    <div className="col-span-1 text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
                      {Math.round(link.specificityGain * 100)}%
                    </div>

                    <div className="col-span-2 text-right font-mono text-[11px]">
                      {link.alreadyWoven ? (
                        <span style={{ color: 'var(--tone-emerald)' }}>Woven</span>
                      ) : (
                        <span className="text-[var(--text-muted)]">
                          Score {Math.round(link.score * 100)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Inspector + Complex Question Launcher (portaled to left menu when target provided) */}
        {(() => {
          const detailNode = (
        <aside
          className={
            detailPortalTarget
              ? 'w-full flex-1 min-h-0 overflow-y-auto bg-[var(--bg-surface)] p-4 space-y-4'
              : 'w-[410px] shrink-0 overflow-y-auto bg-[var(--bg-surface)] p-5 space-y-5 hidden md:block'
          }
        >
          {activeLink ? (
            <>
              <div className="space-y-2 pb-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span style={{ color: readableColor(DISCOVERY_MECHANISM_META[activeLink.mechanism].color) }}>
                    {DISCOVERY_MECHANISM_META[activeLink.mechanism].label}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {MESH_LABELS[activeLink.meshId]}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-lg font-mono font-semibold">
                  <button
                    type="button"
                    onClick={() => onInspectInMesh(activeLink.meshId, activeLink.source)}
                    className="text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    {activeLink.source}
                  </button>
                  <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <button
                    type="button"
                    onClick={() => onInspectInMesh(activeLink.meshId, activeLink.target)}
                    className="text-[var(--text-primary)] hover:underline cursor-pointer"
                  >
                    {activeLink.target}
                  </button>
                </div>

                <div className="text-xs text-[var(--text-muted)] font-mono">
                  {activeLink.sourcePos} → {activeLink.targetPos} ·{' '}
                  {ASPECT_META[activeLink.aspect]?.label.split(' / ')[0] ?? activeLink.aspect} ·{' '}
                  {Math.round(activeLink.score * 100)}% strength
                </div>

                <div className="pt-1 flex items-center gap-2">
                  {activeLink.alreadyWoven ? (
                    <div
                      className="text-xs font-medium flex items-center gap-1.5"
                      style={{ color: 'var(--tone-emerald)' }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Active inside live {MESH_LABELS[activeLink.meshId]} mesh</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onWeaveLinks([activeLink])}
                      className="theme-btn-primary px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Weave this connection</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onAskComplexQuestion(
                        `How do ${activeLink.source} and ${activeLink.target} work together${
                          activeLink.mediators[0] ? ` through ${activeLink.mediators[0]}` : ''
                        }, and what changes without ${activeLink.source}?`
                      )
                    }
                    className="theme-btn-secondary px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask in Chat</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[11px] font-semibold text-[var(--text-muted)]">
                  How these components work together
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {activeLink.howTheyWorkTogether}
                </p>
              </div>

              {(activeLink.mediators.length > 0 || activeLink.sharedTerms.length > 0) && (
                <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
                  <h3 className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Supporting existing nodes
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
                    {[...activeLink.mediators, ...activeLink.sharedTerms].map((w, idx) => (
                      <React.Fragment key={`${w}-${idx}`}>
                        {idx > 0 && <span className="text-[var(--text-muted)]">·</span>}
                        <button
                          type="button"
                          onClick={() => onInspectInMesh(activeLink.meshId, w)}
                          className="text-[var(--accent-text)] hover:underline cursor-pointer"
                        >
                          {w}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
                <div>
                  <div className="text-[11px] font-mono text-[var(--accent-text)] mb-1">
                    {activeLink.source} definition
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {activeLink.sourceDefinition}
                  </p>
                </div>
                <div>
                  <div className="text-[11px] font-mono text-[var(--text-primary)] mb-1">
                    {activeLink.target} definition
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {activeLink.targetDefinition}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-[var(--text-muted)]">
              Select a connection to inspect its definitional evidence.
            </div>
          )}

          {/* Complex Questions Enabled by Connectivity */}
          {selectedMesh === 'definitional' && generatedQuestions.length > 0 && (
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>Complex questions unlocked by this connectivity</span>
              </div>
              <div className="space-y-2">
                {generatedQuestions.map((gq) => (
                  <button
                    key={gq.id}
                    type="button"
                    onClick={() => onAskComplexQuestion(gq.question)}
                    className="w-full text-left p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors cursor-pointer space-y-1"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="text-[10px] font-mono text-[var(--accent-text)]">
                      {gq.focusLabel} · {gq.kind.replace('_', ' ')}
                    </div>
                    <div className="text-xs text-[var(--text-primary)] leading-snug">
                      {gq.question}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
          );
          return detailPortalTarget ? createPortal(detailNode, detailPortalTarget) : detailNode;
        })()}
      </div>
    </div>
  );
};
