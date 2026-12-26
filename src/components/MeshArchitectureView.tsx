import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import {
  MESH_FUNCTION_AXIS_META,
  MESH_FUNCTION_AXIS_ORDER,
  MESH_FUNCTIONAL_ROLE_SPECS,
  MESH_ROLE_MAP,
} from '../data/meshFunctionalRoles';
import { enactOnTargetMesh } from '../engine/systemMesh';
import { useTheme } from '../theme/themeConfig';
import { RelationalMeshModel } from '../types/lexicon';
import {
  DampExchangeContext,
  LiveAwarenessCognitionContext,
  MeshFunctionAxis,
  NexusMeshId,
  RationalAlgorithmId,
  StoredOperationSignature,
} from '../types/system';

interface MeshArchitectureViewProps {
  models: Record<NexusMeshId, RelationalMeshModel>;
  defaultQuery: string;
  customStoredSignatures?: Array<Omit<StoredOperationSignature, 'definitionalAnchorExamples'>>;
  priorDampContext?: DampExchangeContext | null;
  liveAwareness?: LiveAwarenessCognitionContext | null;
  onInspectInMesh: (meshId: NexusMeshId, word: string, query?: string) => void;
}

const ALGORITHM_PRESETS: Array<{ label: string; query: string }> = [
  { label: 'Inversion', query: 'How does vision work in contrast without light?' },
  { label: 'Introspection', query: 'Verify whether our eye and light explanation has any gap or limit' },
  { label: 'Counterfactual', query: 'What breaks if you remove light from vision?' },
  { label: 'Abduction', query: 'Why does light enable sight across the eye?' },
  { label: 'Analogy', query: 'Compare eye and hand as sensing instruments' },
  { label: 'Temporal', query: 'How does resonance amplify a sound wave over time?' },
];

const COORDINATED_MESH_POSITIONS: Record<
  Exclude<NexusMeshId, 'system' | 'behaviors'>,
  { x: number; y: number }
> = {
  definitional: { x: 400, y: 50 },
  relationships: { x: 400, y: 312 },
  identity: { x: 140, y: 158 },
  speech: { x: 660, y: 158 },
  damp: { x: 185, y: 282 },
  audio: { x: 615, y: 282 },
};

const HUB_POSITIONS = {
  system: { x: 318, y: 176 },
  behaviors: { x: 482, y: 176 },
};

export const MeshArchitectureView: React.FC<MeshArchitectureViewProps> = ({
  models,
  defaultQuery,
  customStoredSignatures,
  priorDampContext,
  liveAwareness,
  onInspectInMesh,
}) => {
  const { readableColor, skin } = useTheme();
  const [draftQuery, setDraftQuery] = useState<string>(defaultQuery);
  const [committedQuery, setCommittedQuery] = useState<string>(defaultQuery);
  const [selectedAlgId, setSelectedAlgId] = useState<RationalAlgorithmId | null>(null);
  const [focusedMeshId, setFocusedMeshId] = useState<NexusMeshId>('system');
  const [activeAxisFilter, setActiveAxisFilter] = useState<MeshFunctionAxis | 'all'>('all');
  const [compareMeshA, setCompareMeshA] = useState<NexusMeshId>('system');
  const [compareMeshB, setCompareMeshB] = useState<NexusMeshId>('behaviors');

  const enactment = useMemo(
    () =>
      enactOnTargetMesh(
        committedQuery,
        models.definitional,
        models.system,
        models.behaviors,
        customStoredSignatures,
        models.speech,
        models.identity,
        priorDampContext ?? null,
        models.damp,
        liveAwareness ?? null,
        models.audio,
        models.relationships
      ),
    [committedQuery, models, customStoredSignatures, priorDampContext, liveAwareness]
  );

  const report = enactment.dualHubReasoning;

  const activeAlgorithm = useMemo(() => {
    if (!report) return null;
    if (selectedAlgId) {
      return report.algorithms.find((a) => a.id === selectedAlgId) ?? report.algorithms[0];
    }
    return report.algorithms[0];
  }, [report, selectedAlgId]);

  const liveMeshStats = useMemo(() => {
    const map = {} as Record<
      NexusMeshId,
      {
        words: number;
        edges: number;
        density: number;
        hubWord: string;
        signatureCode: string;
      }
    >;
    for (const spec of MESH_FUNCTIONAL_ROLE_SPECS) {
      const m = models[spec.meshId];
      const topCentral = [...m.words]
        .sort(
          (a, b) =>
            (m.signatures[b.word]?.stationaryCentrality ?? 0) -
            (m.signatures[a.word]?.stationaryCentrality ?? 0)
        )[0]?.word;
      const denom = Math.max(1, m.words.length * Math.max(1, m.words.length - 1));
      map[spec.meshId] = {
        words: m.words.length,
        edges: m.edges.length,
        density: m.edges.length / denom,
        hubWord: topCentral ?? spec.canonicalFocusNode,
        signatureCode: m.global.globalSignatureCode,
      };
    }
    return map;
  }, [models]);

  const focusedRole = MESH_ROLE_MAP[focusedMeshId];
  const focusedStats = liveMeshStats[focusedMeshId];
  const roleA = MESH_ROLE_MAP[compareMeshA];
  const roleB = MESH_ROLE_MAP[compareMeshB];
  const statsA = liveMeshStats[compareMeshA];
  const statsB = liveMeshStats[compareMeshB];

  const isLight = skin.polarity === 'light';
  const lineMuted = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(148, 163, 184, 0.18)';

  const handleRunQuery = (q: string) => {
    const cleaned = q.trim();
    if (!cleaned) return;
    setDraftQuery(cleaned);
    setCommittedQuery(cleaned);
    setSelectedAlgId(null);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[var(--bg-canvas)] text-[var(--text-primary)] p-5 md:p-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        {/* Header & Live Inquiry Runner */}
        <section className="theme-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl space-y-1">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">
                7 distinct closed meshes · System &amp; Behaviors dual-hub coordination
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Mesh Functional Roles &amp; Dual-Hub Rational Reasoning
              </h1>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Separates each mesh by its distinct collective, algorithmic, relational, temporal, and accumulative function—and pairs System with Behaviors as coordinating hubs executing Inversion, Introspection, Counterfactual Ablation, Abduction, Analogy, and Temporal Reconciliation across live context.
              </p>
            </div>
            {report && (
              <div className="text-right font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0 space-y-0.5">
                <div>
                  Lead: <strong className="text-[var(--accent-text)]">{report.algorithms[0]?.label}</strong>
                </div>
                <div>
                  Hubs: {report.systemHubFocus} ↔ {report.behaviorsHubFocus}
                </div>
                <div>
                  Context: {report.contextSnapshot.anchors.length} anchors · {report.contextSnapshot.carriedTurnCount} prior turn(s)
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunQuery(draftQuery);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={draftQuery}
              onChange={(e) => setDraftQuery(e.target.value)}
              placeholder="Enter an inquiry to coordinate across System and Behaviors hubs..."
              aria-label="Dual-hub reasoning inquiry"
              className="theme-input flex-1 min-w-[260px] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="theme-btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Run Dual-Hub Pass
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
            <span className="font-mono">Test algorithm:</span>
            {ALGORITHM_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleRunQuery(preset.query)}
                className={`hover:underline cursor-pointer whitespace-nowrap ${
                  committedQuery === preset.query
                    ? 'text-[var(--accent-text)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section 1: Dual-Hub Coordination Diagram + 6 Rational Reasoning Algorithms */}
        {report && activeAlgorithm && (
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left: Interactive Dual-Hub SVG Topology */}
            <div className="xl:col-span-7 theme-card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    System &amp; Behaviors Dual-Hub Interconnection Map
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Showing active coordination routes for {activeAlgorithm.label} ({Math.round(activeAlgorithm.activationScore * 100)}% activation). Click any mesh node to inspect its distinct role.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  {activeAlgorithm.connectedMeshes.length} coordinated meshes
                </span>
              </div>

              <div className="w-full overflow-x-auto flex-1 flex items-center">
                <svg
                  viewBox="0 0 800 352"
                  className="w-full h-auto min-w-[540px] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] select-none"
                  style={{ borderRadius: 'var(--radius-control)' }}
                  role="img"
                  aria-label="Dual-hub topology diagram showing System and Behaviors coordinating Definitional, Identity, Speech, DAMP, and Audio Output meshes"
                >
                  {/* Subtle central coordinating ring linking the two hubs */}
                  <ellipse
                    cx={400}
                    cy={176}
                    rx={124}
                    ry={48}
                    fill="none"
                    stroke={lineMuted}
                    strokeWidth={1.25}
                    strokeDasharray="4 4"
                  />

                  {/* Dual-Hub radiating bridges to the 5 coordinated domain meshes */}
                  {report.dualHubBridges.map((br) => {
                    const pos = COORDINATED_MESH_POSITIONS[br.targetMesh as Exclude<NexusMeshId, 'system' | 'behaviors'>];
                    if (!pos) return null;
                    const isActive = activeAlgorithm.connectedMeshes.includes(br.targetMesh);
                    const targetColor = MESH_ROLE_MAP[br.targetMesh].accentColor;
                    const strokeWidth = isActive ? 1.8 + br.weight * 1.6 : 1;
                    return (
                      <g key={br.targetMesh}>
                        <line
                          x1={HUB_POSITIONS.system.x}
                          y1={HUB_POSITIONS.system.y}
                          x2={pos.x}
                          y2={pos.y}
                          stroke={isActive ? '#38BDF8' : lineMuted}
                          strokeWidth={strokeWidth}
                          strokeOpacity={isActive ? 0.72 : 0.45}
                        />
                        <line
                          x1={HUB_POSITIONS.behaviors.x}
                          y1={HUB_POSITIONS.behaviors.y}
                          x2={pos.x}
                          y2={pos.y}
                          stroke={isActive ? targetColor : lineMuted}
                          strokeWidth={strokeWidth}
                          strokeOpacity={isActive ? 0.78 : 0.45}
                          strokeDasharray={isActive ? undefined : '3 3'}
                        />
                        {isActive && (
                          <text
                            x={(HUB_POSITIONS.behaviors.x + pos.x) / 2}
                            y={(HUB_POSITIONS.behaviors.y + pos.y) / 2 - 4}
                            textAnchor="middle"
                            fontSize={9}
                            fontFamily="IBM Plex Mono, monospace"
                            fill="var(--text-secondary)"
                          >
                            {br.governingAlgorithmLabel} · {br.weight.toFixed(2)}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Direct bidirectional coupling between System and Behaviors Hubs */}
                  <line
                    x1={HUB_POSITIONS.system.x + 48}
                    y1={HUB_POSITIONS.system.y}
                    x2={HUB_POSITIONS.behaviors.x - 48}
                    y2={HUB_POSITIONS.behaviors.y}
                    stroke="#2DD4BF"
                    strokeWidth={3}
                  />
                  <text
                    x={400}
                    y={162}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="var(--text-primary)"
                  >
                    {activeAlgorithm.shortLabel}
                  </text>
                  <text
                    x={400}
                    y={192}
                    textAnchor="middle"
                    fontSize={9}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="var(--text-muted)"
                  >
                    dual-hub sync
                  </text>

                  {/* 5 Coordinated Domain Mesh Nodes */}
                  {(['definitional', 'identity', 'speech', 'damp', 'audio'] as Array<
                    Exclude<NexusMeshId, 'system' | 'behaviors'>
                  >).map((meshId) => {
                    const spec = MESH_ROLE_MAP[meshId];
                    const pos = COORDINATED_MESH_POSITIONS[meshId];
                    const bridge = report.dualHubBridges.find((b) => b.targetMesh === meshId);
                    const isActive = activeAlgorithm.connectedMeshes.includes(meshId);
                    const isFocused = focusedMeshId === meshId;
                    const color = spec.accentColor;

                    return (
                      <g
                        key={meshId}
                        className="cursor-pointer"
                        onClick={() => setFocusedMeshId(meshId)}
                      >
                        <rect
                          x={pos.x - 70}
                          y={pos.y - 26}
                          width={140}
                          height={52}
                          rx={8}
                          fill="var(--bg-surface)"
                          stroke={isFocused || isActive ? color : 'var(--border-subtle)'}
                          strokeWidth={isFocused ? 2.25 : isActive ? 1.6 : 1}
                          opacity={isActive || isFocused ? 1 : 0.68}
                        />
                        <text
                          x={pos.x}
                          y={pos.y - 6}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight={600}
                          fontFamily="Plus Jakarta Sans, sans-serif"
                          fill="var(--text-primary)"
                        >
                          {spec.shortLabel}
                        </text>
                        <text
                          x={pos.x}
                          y={pos.y + 11}
                          textAnchor="middle"
                          fontSize={9.5}
                          fontFamily="IBM Plex Mono, monospace"
                          fill={isActive ? readableColor(color) : 'var(--text-muted)'}
                        >
                          {bridge ? `${bridge.targetFocusNode} · ${bridge.functionalAxis}` : spec.hubRoleLabel}
                        </text>
                      </g>
                    );
                  })}

                  {/* Primary Hub 1: SYSTEM */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setFocusedMeshId('system')}
                  >
                    <rect
                      x={HUB_POSITIONS.system.x - 56}
                      y={HUB_POSITIONS.system.y - 34}
                      width={112}
                      height={68}
                      rx={10}
                      fill="var(--bg-elevated)"
                      stroke="#38BDF8"
                      strokeWidth={focusedMeshId === 'system' ? 2.6 : 1.9}
                    />
                    <text
                      x={HUB_POSITIONS.system.x}
                      y={HUB_POSITIONS.system.y - 10}
                      textAnchor="middle"
                      fontSize={12.5}
                      fontWeight={700}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill="var(--text-primary)"
                    >
                      System
                    </text>
                    <text
                      x={HUB_POSITIONS.system.x}
                      y={HUB_POSITIONS.system.y + 6}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={readableColor('#38BDF8')}
                    >
                      Intent Hub
                    </text>
                    <text
                      x={HUB_POSITIONS.system.x}
                      y={HUB_POSITIONS.system.y + 21}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="var(--text-muted)"
                    >
                      {report.systemHubFocus}
                    </text>
                  </g>

                  {/* Primary Hub 2: BEHAVIORS */}
                  <g
                    className="cursor-pointer"
                    onClick={() => setFocusedMeshId('behaviors')}
                  >
                    <rect
                      x={HUB_POSITIONS.behaviors.x - 56}
                      y={HUB_POSITIONS.behaviors.y - 34}
                      width={112}
                      height={68}
                      rx={10}
                      fill="var(--bg-elevated)"
                      stroke="#10B981"
                      strokeWidth={focusedMeshId === 'behaviors' ? 2.6 : 1.9}
                    />
                    <text
                      x={HUB_POSITIONS.behaviors.x}
                      y={HUB_POSITIONS.behaviors.y - 10}
                      textAnchor="middle"
                      fontSize={12.5}
                      fontWeight={700}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill="var(--text-primary)"
                    >
                      Behaviors
                    </text>
                    <text
                      x={HUB_POSITIONS.behaviors.x}
                      y={HUB_POSITIONS.behaviors.y + 6}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={readableColor('#10B981')}
                    >
                      Strategy Hub
                    </text>
                    <text
                      x={HUB_POSITIONS.behaviors.x}
                      y={HUB_POSITIONS.behaviors.y + 21}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="var(--text-muted)"
                    >
                      {report.behaviorsHubFocus}
                    </text>
                  </g>
                </svg>
              </div>

              {/* Active Algorithm Detail Readout */}
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {activeAlgorithm.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {activeAlgorithm.familyLabel}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--accent-text)]">
                    {activeAlgorithm.status} · {Math.round(activeAlgorithm.activationScore * 100)}%
                  </span>
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {activeAlgorithm.insightStatement}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  <span className="font-semibold text-[var(--text-primary)]">Communication directive:</span>{' '}
                  {activeAlgorithm.communicationDirective}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-mono">
                  <span className="text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
                    System hub:
                    {activeAlgorithm.systemHubNodes.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onInspectInMesh('system', n, committedQuery)}
                        className="hover:underline cursor-pointer"
                        style={{ color: readableColor('#38BDF8') }}
                      >
                        {n}
                      </button>
                    ))}
                  </span>
                  <span className="text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
                    Behaviors hub:
                    {activeAlgorithm.behaviorsHubNodes.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onInspectInMesh('behaviors', n, committedQuery)}
                        className="hover:underline cursor-pointer"
                        style={{ color: readableColor('#10B981') }}
                      >
                        {n}
                      </button>
                    ))}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: 6 Rational Reasoning Algorithms Selector */}
            <div className="xl:col-span-5 theme-card p-5 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Rational Reasoning Algorithms
                </h2>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Live activation ranking
                </span>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] flex-1">
                {report.algorithms.map((alg) => {
                  const isSelected = activeAlgorithm.id === alg.id;
                  const pct = Math.round(alg.activationScore * 100);
                  return (
                    <button
                      key={alg.id}
                      type="button"
                      onClick={() => setSelectedAlgId(alg.id)}
                      className={`w-full text-left py-3 px-2.5 transition-colors cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-surface-alt)]'
                      }`}
                      style={{ borderRadius: 'var(--radius-control)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {alg.label}
                          </span>
                          <span className="ml-2 font-mono text-[10px] text-[var(--text-muted)]">
                            {alg.status}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[var(--text-primary)] shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[var(--bg-canvas)] overflow-hidden" style={{ borderRadius: 2 }}>
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              alg.status === 'primary'
                                ? '#2DD4BF'
                                : alg.status === 'supporting'
                                ? '#38BDF8'
                                : '#64748B',
                          }}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2">
                        {alg.relationalMechanism}
                      </p>
                      <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                        Context: {alg.contextUsed.join(' · ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Section 2: 7-Mesh Functional Separation Matrix */}
        <section className="theme-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Distinct Functional Purpose Matrix (7 Closed Meshes)
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Each mesh owns a non-overlapping role across collective, algorithmic, relational, temporal, and accumulative dimensions.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter functional dimension"
              className="flex flex-wrap items-center gap-1 p-1 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]"
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeAxisFilter === 'all'}
                onClick={() => setActiveAxisFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  activeAxisFilter === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
                style={{ borderRadius: 'var(--radius-control)' }}
              >
                All 5 Axes
              </button>
              {MESH_FUNCTION_AXIS_ORDER.map((axis) => (
                <button
                  key={axis}
                  type="button"
                  role="tab"
                  aria-selected={activeAxisFilter === axis}
                  onClick={() => setActiveAxisFilter(axis)}
                  className={`px-2.5 py-1 text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    activeAxisFilter === axis
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  style={{ borderRadius: 'var(--radius-control)' }}
                >
                  {MESH_FUNCTION_AXIS_META[axis].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[11px] font-mono text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 whitespace-nowrap">Mesh / Authority</th>
                  <th className="py-2.5 pr-3 text-right whitespace-nowrap">Nodes / Edges</th>
                  {(activeAxisFilter === 'all' ? MESH_FUNCTION_AXIS_ORDER : [activeAxisFilter]).map(
                    (axis) => (
                      <th key={axis} className="py-2.5 px-2.5 whitespace-nowrap">
                        {MESH_FUNCTION_AXIS_META[axis].label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {MESH_FUNCTIONAL_ROLE_SPECS.map((spec) => {
                  const st = liveMeshStats[spec.meshId];
                  const isFocused = focusedMeshId === spec.meshId;
                  return (
                    <tr
                      key={spec.meshId}
                      onClick={() => setFocusedMeshId(spec.meshId)}
                      className={`cursor-pointer transition-colors ${
                        isFocused
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--bg-surface-alt)]'
                      }`}
                    >
                      <td className="py-3 pr-4 align-top whitespace-nowrap">
                        <div
                          className="font-semibold"
                          style={{ color: readableColor(spec.accentColor) }}
                        >
                          {spec.label}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--text-muted)]">
                          {spec.hubRoleLabel}
                        </div>
                      </td>
                      <td className="py-3 pr-3 align-top text-right font-mono tabular-nums text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                        <div>{st.words}w</div>
                        <div className="text-[10px] text-[var(--text-muted)]">{st.edges}e</div>
                      </td>
                      {(activeAxisFilter === 'all'
                        ? MESH_FUNCTION_AXIS_ORDER
                        : [activeAxisFilter]
                      ).map((axis) => (
                        <td key={axis} className="py-3 px-2.5 align-top min-w-[165px]">
                          <div className="font-medium text-[var(--text-primary)] leading-snug">
                            {spec.axes[axis].headline}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                            {activeAxisFilter === 'all'
                              ? spec.axes[axis].horizonTag
                              : spec.axes[axis].detail}
                          </div>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Focused Mesh Separation Boundary Detail */}
          <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3
                  className="text-base font-semibold"
                  style={{ color: readableColor(focusedRole.accentColor) }}
                >
                  {focusedRole.label}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onInspectInMesh(focusedRole.meshId, focusedStats.hubWord, committedQuery)
                  }
                  className="text-xs font-mono text-[var(--accent-text)] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Open {focusedRole.shortLabel} ({focusedStats.hubWord})
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                {focusedRole.oneLineMandate}
              </p>
              <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
                <span className="font-semibold text-[var(--text-primary)]">Distinct separation boundary:</span>{' '}
                {focusedRole.distinctFromOthers}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                <span>Hub node: {focusedStats.hubWord}</span>
                <span>Density: {(focusedStats.density * 100).toFixed(2)}%</span>
                <span>Sig: {focusedStats.signatureCode}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
                <span>Inputs:</span>
                {focusedRole.inputsFrom.map((m, idx) => (
                  <React.Fragment key={`in-${m}`}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => setFocusedMeshId(m)}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                    >
                      {MESH_ROLE_MAP[m].shortLabel}
                    </button>
                  </React.Fragment>
                ))}
                <ArrowRight className="w-3 h-3 mx-1 opacity-60" aria-hidden="true" />
                <span>Outputs:</span>
                {focusedRole.outputsTo.map((m, idx) => (
                  <React.Fragment key={`out-${m}`}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => setFocusedMeshId(m)}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                    >
                      {MESH_ROLE_MAP[m].shortLabel}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              {MESH_FUNCTION_AXIS_ORDER.map((axis) => (
                <div
                  key={axis}
                  className="pt-2 border-t border-[var(--border-subtle)] space-y-1"
                >
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {MESH_FUNCTION_AXIS_META[axis].label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {focusedRole.axes[axis].horizonTag}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    {focusedRole.axes[axis].detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Side-by-Side Mesh Role Separation Comparator */}
        <section className="theme-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Direct Pair Separation Check
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Compare any two meshes side by side to inspect where responsibilities stay strictly separated and how System + Behaviors interconnect them.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <select
                aria-label="First mesh to compare"
                value={compareMeshA}
                onChange={(e) => setCompareMeshA(e.target.value as NexusMeshId)}
                className="theme-input px-2.5 py-1.5 font-medium"
              >
                {MESH_FUNCTIONAL_ROLE_SPECS.map((s) => (
                  <option key={s.meshId} value={s.meshId}>
                    {s.label}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[var(--text-muted)]">vs</span>
              <select
                aria-label="Second mesh to compare"
                value={compareMeshB}
                onChange={(e) => setCompareMeshB(e.target.value as NexusMeshId)}
                className="theme-input px-2.5 py-1.5 font-medium"
              >
                {MESH_FUNCTIONAL_ROLE_SPECS.map((s) => (
                  <option key={s.meshId} value={s.meshId}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)] font-mono text-[11px] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 w-32">Dimension</th>
                  <th className="py-2 px-3" style={{ color: readableColor(roleA.accentColor) }}>
                    {roleA.label} ({statsA.words}w · {statsA.edges}e)
                  </th>
                  <th className="py-2 pl-3" style={{ color: readableColor(roleB.accentColor) }}>
                    {roleB.label} ({statsB.words}w · {statsB.edges}e)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {MESH_FUNCTION_AXIS_ORDER.map((axis) => (
                  <tr key={axis}>
                    <td className="py-2.5 pr-4 align-top font-semibold text-[var(--text-primary)] whitespace-nowrap">
                      {MESH_FUNCTION_AXIS_META[axis].label}
                    </td>
                    <td className="py-2.5 px-3 align-top text-[var(--text-secondary)] leading-relaxed">
                      <div className="font-medium text-[var(--text-primary)]">
                        {roleA.axes[axis].headline}
                      </div>
                      <div className="text-[11px] mt-0.5">{roleA.axes[axis].detail}</div>
                    </td>
                    <td className="py-2.5 pl-3 align-top text-[var(--text-secondary)] leading-relaxed">
                      <div className="font-medium text-[var(--text-primary)]">
                        {roleB.axes[axis].headline}
                      </div>
                      <div className="text-[11px] mt-0.5">{roleB.axes[axis].detail}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
