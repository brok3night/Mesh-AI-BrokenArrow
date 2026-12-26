import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Maximize2, Minimize2, Minus, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { useTheme } from '../theme/themeConfig';
import { AspectType, PartOfSpeech, RelationalMeshModel } from '../types/lexicon';
import {
  ConnectionInsight,
  CrossMeshConnection,
  EnactedDefinitionalHighlight,
  FormedRealizationConnection,
  NexusMeshId,
} from '../types/system';

export type MeshLayoutMode = 'ring' | 'pos' | 'ego' | 'force';
export type MeshEntiretyScope = 'all' | 'focus';

interface MeshCanvasProps {
  model: RelationalMeshModel;
  selectedWord: string;
  compareWord: string | null;
  focusedAspect: AspectType | null;
  onSelectWord: (word: string) => void;
  onSetCompareWord: (word: string | null) => void;
  layoutMode: MeshLayoutMode;
  entiretyScope: MeshEntiretyScope;
  onChangeEntiretyScope: (scope: MeshEntiretyScope) => void;
  showAspectOrbitals: boolean;
  onToggleAspectOrbitals: () => void;
  showFundamentalEdges: boolean;
  showExponentialArcs: boolean;
  highlightCycle: boolean;
  onToggleHighlightCycle: () => void;
  maxOrder: number;
  exponentialThreshold: number;
  enactedHighlight?: EnactedDefinitionalHighlight | null;
  enactedLabel?: string;
  onDismissEnactedHighlight?: () => void;
  aiPulseNode?: string;
  aiSignalActive?: boolean;
  aiSignalReadout?: string;
  formedConnections?: FormedRealizationConnection[];
  crossMeshConnections?: CrossMeshConnection[];
  connectionInsights?: ConnectionInsight[];
  totalRealizationsCount?: number;
  activeMeshId?: NexusMeshId;
  selfDampGain?: number;
  onInspectCrossMesh?: (meshId: NexusMeshId, word: string) => void;
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
}

interface NodePos {
  x: number;
  y: number;
  pos: PartOfSpeech;
}

function computeTargetPositions(
  model: RelationalMeshModel,
  mode: MeshLayoutMode,
  selectedWord: string
): Record<string, NodePos> {
  const words = model.words;
  const positions: Record<string, NodePos> = {};

  const isDense = words.length > 220;
  const isLarge = words.length > 80;

  if (mode === 'ring') {
    const grouped = POS_ORDER.flatMap((p) => words.filter((w) => w.pos === p));
    const baseR = isDense ? 880 : isLarge ? 620 : 310;
    grouped.forEach((w, idx) => {
      const angle = (idx / Math.max(1, grouped.length)) * Math.PI * 2 - Math.PI / 2;
      const radialStagger = isDense
        ? ((idx % 3) - 1) * 34
        : isLarge
        ? idx % 2 === 0
          ? -22
          : 22
        : 0;
      const r = baseR + radialStagger;
      positions[w.word] = {
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        pos: w.pos,
      };
    });
    return positions;
  }

  if (mode === 'pos') {
    const centers: Record<PartOfSpeech, { cx: number; cy: number; r: number }> = isDense
      ? {
          noun: { cx: -410, cy: -310, r: 285 },
          verb: { cx: 410, cy: -310, r: 240 },
          adjective: { cx: 410, cy: 310, r: 215 },
          relator: { cx: -410, cy: 310, r: 145 },
        }
      : isLarge
      ? {
          noun: { cx: -305, cy: -225, r: 195 },
          verb: { cx: 305, cy: -225, r: 175 },
          adjective: { cx: 305, cy: 225, r: 155 },
          relator: { cx: -305, cy: 225, r: 118 },
        }
      : {
          noun: { cx: -210, cy: -145, r: 120 },
          verb: { cx: 210, cy: -145, r: 112 },
          adjective: { cx: 210, cy: 155, r: 95 },
          relator: { cx: -210, cy: 155, r: 85 },
        };
    POS_ORDER.forEach((pos) => {
      const group = words.filter((w) => w.pos === pos);
      const c = centers[pos];
      if (isDense && group.length > 55) {
        const innerCount = Math.max(10, Math.round(group.length * 0.18));
        const midCount = Math.max(18, Math.round(group.length * 0.35));
        const innerGroup = group.slice(0, innerCount);
        const midGroup = group.slice(innerCount, innerCount + midCount);
        const outerGroup = group.slice(innerCount + midCount);
        const innerR = Math.max(68, c.r * 0.36);
        const midR = c.r * 0.68;
        innerGroup.forEach((w, idx) => {
          const angle = (idx / Math.max(1, innerGroup.length)) * Math.PI * 2 - Math.PI / 2;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * innerR,
            y: c.cy + Math.sin(angle) * innerR,
            pos: w.pos,
          };
        });
        midGroup.forEach((w, idx) => {
          const angle = (idx / Math.max(1, midGroup.length)) * Math.PI * 2 - Math.PI / 2 + 0.09;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * midR,
            y: c.cy + Math.sin(angle) * midR,
            pos: w.pos,
          };
        });
        outerGroup.forEach((w, idx) => {
          const angle = (idx / Math.max(1, outerGroup.length)) * Math.PI * 2 - Math.PI / 2 + 0.04;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * c.r,
            y: c.cy + Math.sin(angle) * c.r,
            pos: w.pos,
          };
        });
      } else if (isLarge && group.length > 22) {
        const innerCount = Math.max(10, Math.round(group.length * 0.36));
        const innerGroup = group.slice(0, innerCount);
        const outerGroup = group.slice(innerCount);
        const innerR = Math.max(82, c.r * 0.52);
        innerGroup.forEach((w, idx) => {
          const angle = (idx / Math.max(1, innerGroup.length)) * Math.PI * 2 - Math.PI / 2;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * innerR,
            y: c.cy + Math.sin(angle) * innerR,
            pos: w.pos,
          };
        });
        outerGroup.forEach((w, idx) => {
          const angle =
            (idx / Math.max(1, outerGroup.length)) * Math.PI * 2 - Math.PI / 2 + 0.08;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * c.r,
            y: c.cy + Math.sin(angle) * c.r,
            pos: w.pos,
          };
        });
      } else {
        group.forEach((w, idx) => {
          const angle = (idx / Math.max(1, group.length)) * Math.PI * 2 - Math.PI / 2;
          positions[w.word] = {
            x: c.cx + Math.cos(angle) * c.r,
            y: c.cy + Math.sin(angle) * c.r,
            pos: w.pos,
          };
        });
      }
    });
    return positions;
  }

  if (mode === 'ego') {
    const sig = model.signatures[selectedWord];
    const directTargets = new Set<string>();
    const directSources = new Set<string>();
    model.edges.forEach((e) => {
      if (e.source === selectedWord) directTargets.add(e.target);
      if (e.target === selectedWord) directSources.add(e.source);
    });

    const ring1: string[] = [];
    const ring2: string[] = [];
    const ring3: string[] = [];

    words.forEach((w) => {
      if (w.word === selectedWord) return;
      if (directTargets.has(w.word) || directSources.has(w.word)) {
        ring1.push(w.word);
      } else if (sig?.reliantPrimitives.some((r) => r.word === w.word)) {
        ring2.push(w.word);
      } else {
        ring3.push(w.word);
      }
    });

    positions[selectedWord] = { x: 0, y: 0, pos: model.wordMap[selectedWord]?.pos ?? 'noun' };

    const placeRing = (list: string[], radius: number, offsetAngle: number, stagger = 0) => {
      list.forEach((word, idx) => {
        const angle = offsetAngle + (idx / Math.max(1, list.length)) * Math.PI * 2;
        const r =
          stagger > 0
            ? radius + (isDense ? ((idx % 3) - 1) * stagger : idx % 2 === 0 ? -stagger : stagger)
            : radius;
        positions[word] = {
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          pos: model.wordMap[word]?.pos ?? 'noun',
        };
      });
    };

    placeRing(ring1, isDense ? 225 : isLarge ? 195 : 155, -Math.PI / 2, isDense ? 14 : 0);
    placeRing(ring2, isDense ? 420 : isLarge ? 345 : 265, -Math.PI / 3);
    placeRing(ring3, isDense ? 660 : isLarge ? 520 : 360, -Math.PI / 5, isDense ? 36 : isLarge ? 26 : 0);
    return positions;
  }

  // Force-directed deterministic relaxation seeded by POS quadrants
  const simNodes = words.map((w, i) => {
    const posIdx = POS_ORDER.indexOf(w.pos);
    const baseAngle = (posIdx / 4) * Math.PI * 2 + (i % 13) * 0.11;
    const rad =
      (isDense ? 340 : isLarge ? 240 : 160) + (i % 7) * (isDense ? 56 : isLarge ? 42 : 32);
    return {
      word: w.word,
      pos: w.pos,
      x: Math.cos(baseAngle) * rad,
      y: Math.sin(baseAngle) * rad,
      vx: 0,
      vy: 0,
    };
  });
  const nodeMap: Record<string, (typeof simNodes)[number]> = {};
  simNodes.forEach((n) => (nodeMap[n.word] = n));

  for (let step = 0; step < 90; step++) {
    for (let i = 0; i < simNodes.length; i++) {
      for (let j = i + 1; j < simNodes.length; j++) {
        const a = simNodes[i];
        const b = simNodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const distSq = dx * dx + dy * dy + 0.01;
        const dist = Math.sqrt(distSq);
        const repulse = (isDense ? 9200 : isLarge ? 6500 : 4800) / distSq;
        dx /= dist;
        dy /= dist;
        a.vx -= dx * repulse;
        a.vy -= dy * repulse;
        b.vx += dx * repulse;
        b.vy += dy * repulse;
      }
    }

    model.edges.forEach((e) => {
      const a = nodeMap[e.source];
      const b = nodeMap[e.target];
      if (!a || !b) return;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) + 0.01;
      const ideal = isDense ? 230 : isLarge ? 185 : 135;
      const force = (dist - ideal) * 0.018 * e.normalizedWeight;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    });

    simNodes.forEach((n) => {
      // Gentle centering & POS sector pull
      n.vx += -n.x * 0.008;
      n.vy += -n.y * 0.008;
      n.x += n.vx * 0.45;
      n.y += n.vy * 0.45;
      n.vx *= 0.65;
      n.vy *= 0.65;
    });
  }

  simNodes.forEach((n) => {
    positions[n.word] = { x: n.x, y: n.y, pos: n.pos };
  });
  return positions;
}

function drawPosShape(
  ctx: CanvasRenderingContext2D,
  pos: PartOfSpeech,
  x: number,
  y: number,
  r: number
) {
  ctx.beginPath();
  if (pos === 'noun') {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  } else if (pos === 'verb') {
    ctx.moveTo(x, y - r * 1.18);
    ctx.lineTo(x + r * 1.18, y);
    ctx.lineTo(x, y + r * 1.18);
    ctx.lineTo(x - r * 1.18, y);
    ctx.closePath();
  } else if (pos === 'adjective') {
    const h = r * 1.25;
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h * 0.95, y + h * 0.72);
    ctx.lineTo(x - h * 0.95, y + h * 0.72);
    ctx.closePath();
  } else {
    const s = r * 0.92;
    ctx.rect(x - s, y - s, s * 2, s * 2);
  }
}

export const MeshCanvas: React.FC<MeshCanvasProps> = ({
  model,
  selectedWord,
  compareWord,
  focusedAspect,
  onSelectWord,
  onSetCompareWord,
  layoutMode,
  entiretyScope,
  onChangeEntiretyScope,
  showAspectOrbitals,
  onToggleAspectOrbitals,
  showFundamentalEdges,
  showExponentialArcs,
  highlightCycle,
  onToggleHighlightCycle,
  maxOrder,
  exponentialThreshold,
  enactedHighlight,
  enactedLabel = 'System Enactment',
  onDismissEnactedHighlight,
  aiPulseNode,
  aiSignalActive = true,
  aiSignalReadout,
  formedConnections = [],
  crossMeshConnections = [],
  connectionInsights = [],
  totalRealizationsCount,
  activeMeshId = 'definitional',
  selfDampGain = 0,
  onInspectCrossMesh,
  isExpanded = false,
  onToggleExpanded,
}) => {
  const { skin, isDark, accentHex, accentRgb, readableColor } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [zoom, setZoom] = useState(() => (model.words.length > 220 ? 0.48 : 0.65));
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredWord, setHoveredWord] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);

  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef<Record<string, { x: number; y: number }>>({});

  const targetPositions = useMemo(
    () => computeTargetPositions(model, layoutMode, selectedWord),
    [model, layoutMode, selectedWord]
  );

  // Selected cycle edge lookup
  const cycleEdges = useMemo(() => {
    const set = new Set<string>();
    if (!highlightCycle) return set;
    const cycle = model.signatures[selectedWord]?.shortestCycle ?? [];
    for (let i = 0; i < cycle.length - 1; i++) {
      set.add(`${cycle[i]}->${cycle[i + 1]}`);
    }
    return set;
  }, [highlightCycle, model, selectedWord]);

  const cycleNodes = useMemo(() => {
    if (!highlightCycle) return new Set<string>();
    return new Set(model.signatures[selectedWord]?.shortestCycle ?? []);
  }, [highlightCycle, model, selectedWord]);

  const enactedEdgeSet = useMemo(
    () => new Set(enactedHighlight?.highlightedEdges ?? []),
    [enactedHighlight]
  );

  const enactedWordSet = useMemo(
    () => new Set(enactedHighlight?.highlightedWords ?? []),
    [enactedHighlight]
  );

  const relevantRealizations = useMemo(() => {
    const base = formedConnections.filter(
      (c) => c.sourceMesh === activeMeshId || c.targetMesh === activeMeshId
    );
    const seen = new Set(
      base.map((c) => `${c.sourceMesh}:${c.sourceWord}->${c.targetMesh}:${c.targetWord}`)
    );
    const merged: FormedRealizationConnection[] = [...base];
    for (const cm of crossMeshConnections) {
      if (cm.sourceMesh !== activeMeshId && cm.targetMesh !== activeMeshId) continue;
      const key = `${cm.sourceMesh}:${cm.sourceWord}->${cm.targetMesh}:${cm.targetWord}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        id: cm.id,
        tick: cm.tick,
        timestamp: cm.timestamp,
        sourceMesh: cm.sourceMesh,
        sourceWord: cm.sourceWord,
        targetMesh: cm.targetMesh,
        targetWord: cm.targetWord,
        sourceAspect: cm.sourceAspect,
        targetAspect: cm.targetAspect,
        primitiveId: cm.primitiveId,
        dimensions: ['primitive', 'aspect', 'cross_mesh'],
        memoryTraceId: cm.id,
        memoryOriginTick: cm.tick,
        resonanceScore: cm.resonanceScore,
        dimensionalSpanScore: 0.72,
        realizationReason: cm.insightDetail,
        selfDampRankFrom: 1,
        selfDampRankTo: 4,
        origin: cm.origin,
      });
    }
    return merged;
  }, [formedConnections, crossMeshConnections, activeMeshId]);

  const latestMeshInsight = useMemo(
    () =>
      [...connectionInsights]
        .reverse()
        .find((ins) => ins.sourceMesh === activeMeshId || ins.targetMesh === activeMeshId) ??
      null,
    [connectionInsights, activeMeshId]
  );

  const realizedBridgeWords = useMemo(() => {
    const map = new Map<string, FormedRealizationConnection>();
    relevantRealizations.forEach((c) => {
      if (c.sourceMesh === activeMeshId) map.set(c.sourceWord, c);
      if (c.targetMesh === activeMeshId) map.set(c.targetWord, c);
    });
    return map;
  }, [relevantRealizations, activeMeshId]);

  const aiRealizedEdgesCount = useMemo(
    () => model.edges.reduce((acc, e) => acc + (e.isAiRealized ? 1 : 0), 0),
    [model.edges]
  );

  // Smoothly animate node coordinates & flow particles
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let startTime = performance.now();

    const render = (now: number) => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(300, rect.width);
      const height = Math.max(300, rect.height);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Interpolate positions
      model.words.forEach((w) => {
        const tgt = targetPositions[w.word] ?? { x: 0, y: 0 };
        const cur = currentPosRef.current[w.word];
        if (!cur || prefersReducedMotion) {
          currentPosRef.current[w.word] = { x: tgt.x, y: tgt.y };
        } else {
          cur.x += (tgt.x - cur.x) * 0.16;
          cur.y += (tgt.y - cur.y) * 0.16;
        }
      });

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = skin.canvas.bg;
      ctx.fillRect(0, 0, width, height);

      // Background subtle calibration grid
      ctx.strokeStyle = skin.canvas.grid;
      ctx.lineWidth = 1;
      const gridStep = 48 * zoom;
      const ox = (width / 2 + pan.x) % gridStep;
      const oy = (height / 2 + pan.y) % gridStep;
      ctx.beginPath();
      for (let gx = ox; gx < width; gx += gridStep) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
      }
      for (let gy = oy; gy < height; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      // Transform into world coordinates
      ctx.translate(width / 2 + pan.x, height / 2 + pan.y);
      ctx.scale(zoom, zoom);

      // Ring / Ego guide circles
      const isDenseMesh = model.words.length > 220;
      const isLargeMesh = model.words.length > 80;
      if (layoutMode === 'ring') {
        ctx.beginPath();
        ctx.arc(0, 0, isDenseMesh ? 880 : isLargeMesh ? 620 : 310, 0, Math.PI * 2);
        ctx.strokeStyle = skin.canvas.ringGuide;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (layoutMode === 'ego') {
        (isDenseMesh ? [225, 420, 660] : isLargeMesh ? [195, 345, 520] : [155, 265, 360]).forEach((r, idx) => {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.strokeStyle = skin.canvas.ringGuide;
          ctx.setLineDash([3, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = skin.canvas.ringLabel;
          ctx.font = '10px "IBM Plex Mono", monospace';
          ctx.fillText(idx === 0 ? 'k=1 Direct' : idx === 1 ? 'Reliant Primitives' : 'Outer Closure', 6, -r + 12);
        });
      } else if (layoutMode === 'pos') {
        const labels: Array<{ text: string; x: number; y: number; color: string }> = isDenseMesh
          ? [
              { text: 'NOUNS', x: -410, y: -625, color: readableColor(POS_META.noun.color) },
              { text: 'VERBS', x: 410, y: -625, color: readableColor(POS_META.verb.color) },
              { text: 'ADJECTIVES', x: 410, y: 625, color: readableColor(POS_META.adjective.color) },
              { text: 'RELATORS', x: -410, y: 625, color: readableColor(POS_META.relator.color) },
            ]
          : isLargeMesh
          ? [
              { text: 'NOUNS', x: -305, y: -455, color: readableColor(POS_META.noun.color) },
              { text: 'VERBS', x: 305, y: -455, color: readableColor(POS_META.verb.color) },
              { text: 'ADJECTIVES', x: 305, y: 465, color: readableColor(POS_META.adjective.color) },
              { text: 'RELATORS', x: -305, y: 465, color: readableColor(POS_META.relator.color) },
            ]
          : [
              { text: 'NOUNS', x: -210, y: -285, color: readableColor(POS_META.noun.color) },
              { text: 'VERBS', x: 210, y: -285, color: readableColor(POS_META.verb.color) },
              { text: 'ADJECTIVES', x: 210, y: 278, color: readableColor(POS_META.adjective.color) },
              { text: 'RELATORS', x: -210, y: 278, color: readableColor(POS_META.relator.color) },
            ];
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        labels.forEach((l) => {
          ctx.fillStyle = l.color;
          ctx.globalAlpha = 0.85;
          ctx.fillText(l.text, l.x, l.y);
        });
        ctx.globalAlpha = 1;
      }

      const activeFocus = hoveredWord || selectedWord;
      const tSec = (now - startTime) / 1000;

      // Precompute orbital satellite coordinates for each (word, aspect)
      const getAnchor = (word: string, aspect?: AspectType): { x: number; y: number } | null => {
        const base = currentPosRef.current[word];
        if (!base) return null;
        if (!showAspectOrbitals || !aspect) return base;
        const sig = model.signatures[word];
        const baseR = 6.5 + Math.min(7, (sig?.stationaryCentrality ?? 0.02) * 180);
        const satR = baseR + 11;
        const aIdx = ASPECT_ORDER.indexOf(aspect);
        const angle = (aIdx / ASPECT_ORDER.length) * Math.PI * 2 - Math.PI / 2;
        return {
          x: base.x + Math.cos(angle) * satR,
          y: base.y + Math.sin(angle) * satR,
        };
      };

      // 1. Exponential Relational Mappings across ALL Word-Aspects in entirety
      if (showExponentialArcs) {
        const aspectThreshold = Math.max(0.0025, exponentialThreshold * 0.35);
        const visibleAspectLinks = model.aspectInterconnections.filter((link) => {
          if (link.exponentialWeight < aspectThreshold) return false;
          if (
            focusedAspect &&
            link.sourceAspect !== focusedAspect &&
            link.targetAspect !== focusedAspect
          ) {
            return false;
          }
          if (entiretyScope === 'focus') {
            return (
              link.sourceWord === activeFocus ||
              link.targetWord === activeFocus ||
              link.sourceWord === compareWord ||
              link.targetWord === compareWord
            );
          }
          return true;
        });

        // Cap rendered background links for 60fps clarity while ensuring all focused links always render
        const bgLinks: typeof visibleAspectLinks = [];
        const fgLinks: typeof visibleAspectLinks = [];
        for (const link of visibleAspectLinks) {
          const isFg =
            link.sourceWord === activeFocus ||
            link.targetWord === activeFocus ||
            (compareWord !== null &&
              (link.sourceWord === compareWord || link.targetWord === compareWord));
          if (isFg) fgLinks.push(link);
          else if (bgLinks.length < 1100) bgLinks.push(link);
        }

        const drawAspectArc = (
          link: (typeof visibleAspectLinks)[number],
          isForeground: boolean
        ) => {
          const p1 = getAnchor(link.sourceWord, link.sourceAspect);
          const p2 = getAnchor(link.targetWord, link.targetAspect);
          if (!p1 || !p2) return;

          const isOutgoing = link.sourceWord === activeFocus;
          const isCompareLink =
            compareWord &&
            (link.sourceWord === compareWord || link.targetWord === compareWord);

          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const aspBias =
            (ASPECT_ORDER.indexOf(link.sourceAspect) - ASPECT_ORDER.indexOf(link.targetAspect)) *
            0.035;
          const bow = (isOutgoing ? 0.22 : -0.22) + aspBias;
          const cx = mx - dy * bow;
          const cy = my + dx * bow;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);

          if (!isForeground) {
            const bgAlpha = Math.min(0.24, 0.045 + link.exponentialWeight * 0.9);
            ctx.strokeStyle = ASPECT_META[link.sourceAspect].color;
            ctx.globalAlpha = bgAlpha;
            ctx.lineWidth = Math.min(1.6, 0.45 + link.exponentialWeight * 2.2);
            ctx.stroke();
            ctx.globalAlpha = 1;
            return;
          }

          const fgAlpha = Math.min(0.88, 0.22 + link.exponentialWeight * 2.2);
          if (isCompareLink && !isOutgoing && link.targetWord !== activeFocus) {
            ctx.strokeStyle = `rgba(16, 185, 129, ${fgAlpha})`;
          } else if (focusedAspect && link.sourceAspect === focusedAspect) {
            ctx.strokeStyle = ASPECT_META[link.sourceAspect].color;
            ctx.globalAlpha = fgAlpha;
          } else if (isOutgoing) {
            ctx.strokeStyle = `rgba(245, 158, 11, ${fgAlpha})`;
          } else {
            ctx.strokeStyle = `rgba(${accentRgb}, ${fgAlpha * 0.92})`;
          }
          ctx.lineWidth = Math.min(2.8, 0.75 + link.exponentialWeight * 5.2);
          ctx.stroke();
          ctx.globalAlpha = 1;

          if (!prefersReducedMotion && link.exponentialWeight >= aspectThreshold * 1.4) {
            const phase = (tSec * 0.48 + link.exponentialWeight * 7) % 1;
            const inv = 1 - phase;
            const px = inv * inv * p1.x + 2 * inv * phase * cx + phase * phase * p2.x;
            const py = inv * inv * p1.y + 2 * inv * phase * cy + phase * phase * p2.y;
            ctx.beginPath();
            ctx.arc(px, py, 2.0, 0, Math.PI * 2);
            ctx.fillStyle = isOutgoing
              ? ASPECT_META[link.sourceAspect].color
              : ASPECT_META[link.targetAspect].color;
            ctx.fill();
          }
        };

        bgLinks.forEach((l) => drawAspectArc(l, false));
        fgLinks.forEach((l) => drawAspectArc(l, true));
      }

      // 2. Fundamental 1-hop Definition Aspect Edges
      if (showFundamentalEdges) {
        model.edges.forEach((edge) => {
          const p1 = currentPosRef.current[edge.source];
          const p2 = currentPosRef.current[edge.target];
          if (!p1 || !p2) return;

          const isCycleEdge = cycleEdges.has(`${edge.source}->${edge.target}`);
          const isEnactedEdge = enactedEdgeSet.has(`${edge.source}->${edge.target}`);
          const isAiNodalEdge = Boolean(edge.isAiRealized);
          const isRelated =
            edge.source === activeFocus ||
            edge.target === activeFocus ||
            (compareWord && (edge.source === compareWord || edge.target === compareWord));

          if (highlightCycle && !isCycleEdge && !isRelated) {
            ctx.globalAlpha = 0.08;
          } else if (isEnactedEdge) {
            ctx.globalAlpha = 0.96;
          } else if (isAiNodalEdge) {
            ctx.globalAlpha = isRelated ? 0.96 : 0.72;
          } else if (!isRelated && !isCycleEdge) {
            ctx.globalAlpha = enactedWordSet.size > 0 ? 0.1 : 0.16;
          } else {
            ctx.globalAlpha = isCycleEdge ? 0.96 : 0.82;
          }

          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const cx = mx - dy * (isAiNodalEdge ? 0.16 : 0.1);
          const cy = my + dx * (isAiNodalEdge ? 0.16 : 0.1);

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
          if (isAiNodalEdge && !isEnactedEdge && !isCycleEdge) {
            ctx.setLineDash([5, 3]);
          }
          ctx.strokeStyle = isEnactedEdge
            ? '#10B981'
            : isCycleEdge
            ? '#38BDF8'
            : isAiNodalEdge
            ? '#F472B6'
            : ASPECT_META[edge.aspect].color;
          ctx.lineWidth = isEnactedEdge
            ? 2.6
            : isCycleEdge
            ? 2.4
            : isAiNodalEdge
            ? isRelated
              ? 2.3
              : 1.5
            : isRelated
            ? 1.5
            : 0.75;
          ctx.stroke();
          if (isAiNodalEdge) {
            ctx.setLineDash([]);
          }

          // Arrowhead on related, enacted, cycle, or AI-realized nodal edges
          if (isRelated || isCycleEdge || isEnactedEdge || isAiNodalEdge) {
            const t = 0.86;
            const inv = 1 - t;
            const ax = inv * inv * p1.x + 2 * inv * t * cx + t * t * p2.x;
            const ay = inv * inv * p1.y + 2 * inv * t * cy + t * t * p2.y;
            const tx = 2 * inv * (cx - p1.x) + 2 * t * (p2.x - cx);
            const ty = 2 * inv * (cy - p1.y) + 2 * t * (p2.y - cy);
            const ang = Math.atan2(ty, tx);
            const arrowLen = isCycleEdge || isEnactedEdge ? 7 : isAiNodalEdge ? 6 : 5.5;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(ax - arrowLen * Math.cos(ang - 0.42), ay - arrowLen * Math.sin(ang - 0.42));
            ctx.lineTo(ax - arrowLen * Math.cos(ang + 0.42), ay - arrowLen * Math.sin(ang + 0.42));
            ctx.closePath();
            ctx.fillStyle = isEnactedEdge
              ? '#10B981'
              : isCycleEdge
              ? '#38BDF8'
              : isAiNodalEdge
              ? '#F472B6'
              : ASPECT_META[edge.aspect].color;
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        });
      }

      // 2b. Live Memory-Formed Realization Connections (Intra-Mesh & Cross-Mesh Bridges)
      relevantRealizations.forEach((conn, idx) => {
        const isLatest = idx === relevantRealizations.length - 1;
        const isIntra =
          conn.sourceMesh === activeMeshId && conn.targetMesh === activeMeshId;

        if (isIntra) {
          const p1 = getAnchor(conn.sourceWord, conn.sourceAspect);
          const p2 = getAnchor(conn.targetWord, conn.targetAspect);
          if (!p1 || !p2) return;

          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2;
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.max(24, Math.hypot(dx, dy));
          const bow =
            conn.sourceWord === conn.targetWord
              ? 0.45
              : (idx % 2 === 0 ? 1 : -1) * (0.28 + (idx % 3) * 0.08);
          const cx =
            conn.sourceWord === conn.targetWord ? p1.x + 58 : mx - dy * bow;
          const cy =
            conn.sourceWord === conn.targetWord ? p1.y - 58 : my + dx * bow;

          ctx.save();
          // Outer violet aura glow so dashed lines pop above dense edges
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          if (conn.sourceWord === conn.targetWord) {
            ctx.bezierCurveTo(p1.x + 65, p1.y - 48, p1.x + 48, p1.y + 65, p2.x, p2.y);
          } else {
            ctx.quadraticCurveTo(cx, cy, p2.x, p2.y);
          }
          ctx.strokeStyle = isLatest
            ? 'rgba(232, 121, 249, 0.34)'
            : 'rgba(192, 132, 252, 0.22)';
          ctx.lineWidth = isLatest ? 7 : 5;
          ctx.stroke();

          // Crisp dashed realization core arc
          ctx.setLineDash([7, 4]);
          ctx.strokeStyle = isLatest ? '#F0ABFC' : '#C084FC';
          ctx.lineWidth = isLatest ? 2.6 : 1.9;
          ctx.stroke();
          ctx.setLineDash([]);

          // Directional arrowhead
          const t = 0.87;
          const inv = 1 - t;
          const ax = inv * inv * p1.x + 2 * inv * t * cx + t * t * p2.x;
          const ay = inv * inv * p1.y + 2 * inv * t * cy + t * t * p2.y;
          const tx = 2 * inv * (cx - p1.x) + 2 * t * (p2.x - cx);
          const ty = 2 * inv * (cy - p1.y) + 2 * t * (p2.y - cy);
          const ang = Math.atan2(ty, tx);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - 7.5 * Math.cos(ang - 0.42), ay - 7.5 * Math.sin(ang - 0.42));
          ctx.lineTo(ax - 7.5 * Math.cos(ang + 0.42), ay - 7.5 * Math.sin(ang + 0.42));
          ctx.closePath();
          ctx.fillStyle = '#F0ABFC';
          ctx.fill();

          // Travelling amber memory particle
          if (!prefersReducedMotion && aiSignalActive) {
            const phase = (tSec * 0.72 + idx * 0.23) % 1;
            const pinv = 1 - phase;
            const px = pinv * pinv * p1.x + 2 * pinv * phase * cx + phase * phase * p2.x;
            const py = pinv * pinv * p1.y + 2 * pinv * phase * cy + phase * phase * p2.y;
            ctx.beginPath();
            ctx.arc(px, py, isLatest ? 3.5 : 2.5, 0, Math.PI * 2);
            ctx.fillStyle = '#F59E0B';
            ctx.fill();
          }

          // Compact midpoint label badge for most recent or active-node realizations so dense cumulative webs stay crisp
          const isRecentBadge = idx >= relevantRealizations.length - 6;
          const touchesFocus =
            conn.sourceWord === selectedWord ||
            conn.targetWord === selectedWord ||
            conn.sourceWord === hoveredWord ||
            conn.targetWord === hoveredWord;
          if ((isRecentBadge || touchesFocus) && (dist > 36 || isLatest)) {
            const lx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
            const ly = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;
            const label = `${conn.sourceWord} ↔ ${conn.targetWord} · ${conn.dimensions.length}D`;
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            const tw = ctx.measureText(label).width;
            ctx.fillStyle = skin.bgSurface;
            ctx.strokeStyle = isLatest ? 'rgba(217, 70, 239, 0.75)' : 'rgba(139, 92, 246, 0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(lx - tw / 2 - 5, ly - 8, tw + 10, 16, 3);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isDark ? (isLatest ? '#F5D0FE' : '#DDD6FE') : '#701A75';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, lx, ly);
          }
          ctx.restore();
        } else {
          // Cross-mesh bridge: render directional portal beam outward from the local endpoint
          const isSourceLocal = conn.sourceMesh === activeMeshId;
          const localWord = isSourceLocal ? conn.sourceWord : conn.targetWord;
          const localAspect = isSourceLocal ? conn.sourceAspect : conn.targetAspect;
          const remoteMesh = isSourceLocal ? conn.targetMesh : conn.sourceMesh;
          const remoteWord = isSourceLocal ? conn.targetWord : conn.sourceWord;
          const pLocal = getAnchor(localWord, localAspect);
          if (!pLocal) return;

          const baseLen = Math.hypot(pLocal.x, pLocal.y);
          const baseAngle =
            baseLen > 12 ? Math.atan2(pLocal.y, pLocal.x) : (idx * 1.17) - Math.PI / 2;
          const spreadAngle = baseAngle + ((idx % 5) - 2) * 0.24;
          const beamLen = (model.words.length > 220 ? 120 : 92) + (idx % 3) * 16;
          const px = pLocal.x + Math.cos(spreadAngle) * beamLen;
          const py = pLocal.y + Math.sin(spreadAngle) * beamLen;
          const cx = (pLocal.x + px) / 2 - Math.sin(spreadAngle) * 20;
          const cy = (pLocal.y + py) / 2 + Math.cos(spreadAngle) * 20;

          ctx.save();
          // Soft glow beam
          ctx.beginPath();
          ctx.moveTo(pLocal.x, pLocal.y);
          ctx.quadraticCurveTo(cx, cy, px, py);
          ctx.strokeStyle = isLatest
            ? 'rgba(245, 158, 11, 0.28)'
            : 'rgba(192, 132, 252, 0.22)';
          ctx.lineWidth = isLatest ? 6 : 4.5;
          ctx.stroke();

          // Dashed cross-mesh beam
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = isSourceLocal ? '#E879F9' : '#38BDF8';
          ctx.lineWidth = isLatest ? 2.2 : 1.7;
          ctx.stroke();
          ctx.setLineDash([]);

          // Diamond portal terminal at external endpoint
          ctx.beginPath();
          ctx.moveTo(px, py - 5.5);
          ctx.lineTo(px + 5.5, py);
          ctx.lineTo(px, py + 5.5);
          ctx.lineTo(px - 5.5, py);
          ctx.closePath();
          ctx.fillStyle = skin.bgSurface;
          ctx.fill();
          ctx.strokeStyle = isSourceLocal ? '#F59E0B' : accentHex;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Animated transit particle
          if (!prefersReducedMotion && aiSignalActive) {
            const rawPhase = (tSec * 0.65 + idx * 0.19) % 1;
            const phase = isSourceLocal ? rawPhase : 1 - rawPhase;
            const pinv = 1 - phase;
            const txp = pinv * pinv * pLocal.x + 2 * pinv * phase * cx + phase * phase * px;
            const typ = pinv * pinv * pLocal.y + 2 * pinv * phase * cy + phase * phase * py;
            ctx.beginPath();
            ctx.arc(txp, typ, 2.7, 0, Math.PI * 2);
            ctx.fillStyle = '#FBBF24';
            ctx.fill();
          }

          // Cross-mesh bridge label badge for recent or focused portals
          const isRecentPortalBadge = idx >= relevantRealizations.length - 6;
          const portalTouchesFocus =
            localWord === selectedWord || localWord === hoveredWord;
          if (isRecentPortalBadge || portalTouchesFocus) {
            const label = `${isSourceLocal ? '→' : '←'} ${remoteMesh}:${remoteWord} · ${conn.dimensions.length}D`;
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            const tw = ctx.measureText(label).width;
            const labelY = py + (Math.sin(spreadAngle) >= 0 ? 14 : -14);
            ctx.fillStyle = skin.bgSurface;
            ctx.strokeStyle = isSourceLocal
              ? 'rgba(217, 70, 239, 0.68)'
              : `rgba(${accentRgb}, 0.68)`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(px - tw / 2 - 5, labelY - 8, tw + 10, 16, 3);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isDark
              ? (isSourceLocal ? '#F5D0FE' : '#BAE6FD')
              : (isSourceLocal ? '#86198F' : skin.textPrimary);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, px, labelY);
          }
          ctx.restore();
        }
      });

      // 3. Draw Word Nodes with POS-specific geometry & Signature Halo
      const reliantSet = new Set(
        model.signatures[selectedWord]?.reliantPrimitives.slice(0, 6).map((r) => r.word) ?? []
      );

      model.words.forEach((w) => {
        const p = currentPosRef.current[w.word];
        if (!p) return;
        const sig = model.signatures[w.word];
        const isSelected = w.word === selectedWord;
        const isCompare = w.word === compareWord;
        const isHovered = w.word === hoveredWord;
        const isReliant = reliantSet.has(w.word);
        const inCycle = cycleNodes.has(w.word);
        const isEnactedNode = enactedWordSet.has(w.word);
        const isAiPulse = Boolean(aiPulseNode && w.word === aiPulseNode);
        const realizedBridge = realizedBridgeWords.get(w.word);

        const baseR = 6.5 + Math.min(7, (sig?.stationaryCentrality ?? 0.02) * 180);
        const posColor = POS_META[w.pos].color;

        // Realized Memory Bridge halo for nodes participating in newly formed connections
        if (realizedBridge) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 7.5, 0, Math.PI * 2);
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Live autonomous AI awareness pulse halo
        if (isAiPulse) {
          const wave = !aiSignalActive || prefersReducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(tSec * 4.2);
          const pulseR = baseR + 10 + wave * 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = aiSignalActive
            ? `rgba(245, 158, 11, ${0.42 + wave * 0.46})`
            : skin.canvas.edgeNeutral;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + 14 + (1 - wave) * 6, 0, Math.PI * 2);
          ctx.strokeStyle = aiSignalActive
            ? `rgba(${accentRgb}, ${0.32 + (1 - wave) * 0.42})`
            : skin.canvas.edgeNeutralMuted;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        // Outer Overall Signature Halo ring
        if (isSelected || isCompare || isHovered || inCycle || isReliant || isEnactedNode) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, baseR + (isSelected ? 7 : 4.5), 0, Math.PI * 2);
          ctx.strokeStyle = isSelected
            ? accentHex
            : isEnactedNode
            ? '#10B981'
            : isCompare
            ? '#10B981'
            : inCycle
            ? accentHex
            : isReliant
            ? 'rgba(245, 158, 11, 0.8)'
            : readableColor(posColor);
          ctx.lineWidth = isSelected || isEnactedNode ? 2.2 : 1.35;
          ctx.stroke();
        }

        // Core POS-classified shape
        drawPosShape(ctx, w.pos, p.x, p.y, baseR);
        ctx.fillStyle = isSelected ? skin.canvas.nodeCoreSelected : skin.canvas.nodeCore;
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.5 : 1.75;
        ctx.strokeStyle = readableColor(posColor);
        ctx.stroke();

        // Aspect orbital satellites around each word
        if (showAspectOrbitals) {
          const satR = baseR + 11;
          ctx.beginPath();
          ctx.arc(p.x, p.y, satR, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected ? skin.canvas.edgeNeutral : skin.canvas.edgeNeutralMuted;
          ctx.lineWidth = 0.6;
          ctx.stroke();

          sig?.aspectChannels.forEach((ch, aIdx) => {
            const angle = (aIdx / ASPECT_ORDER.length) * Math.PI * 2 - Math.PI / 2;
            const sx = p.x + Math.cos(angle) * satR;
            const sy = p.y + Math.sin(angle) * satR;
            const hasActivity = ch.fundamentalOut > 0 || ch.exponentialIn > 0.01;
            if (!hasActivity && !isSelected) return;
            const isAspectFocus = focusedAspect === ch.aspect;
            const dotR = isAspectFocus ? 3.1 : isSelected ? 2.4 : 1.7;
            ctx.beginPath();
            ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
            ctx.fillStyle = ASPECT_META[ch.aspect].color;
            ctx.globalAlpha = isSelected || isAspectFocus ? 0.95 : 0.72;
            ctx.fill();
            ctx.globalAlpha = 1;
          });
        }

        // Inner dot proportional to exponential out-flux
        if (!isSelected) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.8, baseR * 0.34), 0, Math.PI * 2);
          ctx.fillStyle = readableColor(posColor);
          ctx.fill();
        }

        // Crisp Word Label
        const labelDim =
          highlightCycle && !inCycle && !isSelected && !isHovered;
        ctx.font = `${isSelected || isHovered || isCompare ? '600 12px' : '500 11px'} "IBM Plex Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = labelDim
          ? skin.canvas.edgeNeutral
          : isSelected
          ? skin.canvas.nodeLabelSelected
          : isCompare
          ? (isDark ? '#34D399' : '#047857')
          : skin.canvas.nodeLabel;
        ctx.fillText(w.word, p.x, p.y + baseR + (showAspectOrbitals ? 14 : 5));
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    model,
    targetPositions,
    selectedWord,
    compareWord,
    focusedAspect,
    hoveredWord,
    layoutMode,
    entiretyScope,
    showAspectOrbitals,
    zoom,
    pan,
    showFundamentalEdges,
    showExponentialArcs,
    highlightCycle,
    cycleEdges,
    cycleNodes,
    exponentialThreshold,
    enactedEdgeSet,
    enactedWordSet,
    aiPulseNode,
    aiSignalActive,
    relevantRealizations,
    realizedBridgeWords,
    activeMeshId,
    skin,
    isDark,
    accentHex,
    accentRgb,
    readableColor,
  ]);

  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - rect.width / 2 - pan.x) / zoom,
      y: (sy - rect.height / 2 - pan.y) / zoom,
    };
  };

  const findHitWord = (wx: number, wy: number): string | null => {
    let best: string | null = null;
    let bestDist = 20 / zoom;
    for (const w of model.words) {
      const p = currentPosRef.current[w.word];
      if (!p) continue;
      const d = Math.hypot(p.x - wx, p.y - wy);
      if (d < bestDist) {
        bestDist = d;
        best = w.word;
      }
    }
    return best;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    setCursorCoords({ x: Math.round(world.x), y: Math.round(world.y) });

    if (isDraggingRef.current) {
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      if (Math.hypot(dx, dy) > 3) dragMovedRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      return;
    }

    const hit = findHitWord(world.x, world.y);
    setHoveredWord(hit);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasDrag = dragMovedRef.current;
    isDraggingRef.current = false;
    if (wasDrag) return;

    const world = screenToWorld(e.clientX, e.clientY);
    const hit = findHitWord(world.x, world.y);
    if (hit) {
      if (e.shiftKey || e.altKey) {
        onSetCompareWord(hit === compareWord ? null : hit);
      } else {
        onSelectWord(hit);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((z) => Math.max(0.2, Math.min(2.4, z * factor)));
  };

  const hoveredSig = hoveredWord ? model.signatures[hoveredWord] : null;
  const hoveredDef = hoveredWord ? model.wordMap[hoveredWord] : null;

  const [showLegend, setShowLegend] = useState<boolean>(true);
  const [showEnactedBanner, setShowEnactedBanner] = useState<boolean>(true);
  const [showRealizationsHud, setShowRealizationsHud] = useState<boolean>(true);
  const [showSignalReadout, setShowSignalReadout] = useState<boolean>(true);
  const [showHoverTooltip, setShowHoverTooltip] = useState<boolean>(true);
  const [showOverlaysMenu, setShowOverlaysMenu] = useState<boolean>(false);

  const anyOverlayVisible =
    showLegend ||
    showEnactedBanner ||
    showRealizationsHud ||
    showSignalReadout ||
    showHoverTooltip;

  const toggleAllOverlays = () => {
    const next = !anyOverlayVisible;
    setShowLegend(next);
    setShowEnactedBanner(next);
    setShowRealizationsHud(next);
    setShowSignalReadout(next);
    setShowHoverTooltip(next);
  };

  return (
    <div ref={containerRef} className="relative flex-1 h-full bg-[var(--bg-canvas)] overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          isDraggingRef.current = false;
          setHoveredWord(null);
          setCursorCoords(null);
        }}
        onWheel={handleWheel}
        className="w-full h-full block cursor-crosshair"
      />

      {/* Top-Right Viewport Controls */}
      <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1.5">
        <div
          className="flex items-center gap-1.5 bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)] px-2 py-1"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <label
            htmlFor="mesh-layers-select"
            className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0"
          >
            Mesh Layers
          </label>
          <select
            id="mesh-layers-select"
            aria-label="Mesh Layers"
            value={entiretyScope}
            onChange={(e) => onChangeEntiretyScope(e.target.value as MeshEntiretyScope)}
            className="theme-input px-2 py-0.5 text-[11px] font-medium cursor-pointer"
          >
            <option value="all">All Word-Aspects</option>
            <option value="focus">Focus Word</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onToggleAspectOrbitals}
          className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showAspectOrbitals
              ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
          }`}
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          Aspect Orbitals
        </button>

        <button
          type="button"
          onClick={onToggleHighlightCycle}
          className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            highlightCycle
              ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
              : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
          }`}
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          {highlightCycle ? 'Cycle Highlight On' : 'Highlight Cycle'}
        </button>

        <div className="relative">
          <div
            className="flex items-center bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)]"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <button
              type="button"
              onClick={toggleAllOverlays}
              title={anyOverlayVisible ? 'Hide all detail overlays' : 'Show all detail overlays'}
              aria-label={anyOverlayVisible ? 'Hide all detail overlays' : 'Show all detail overlays'}
              aria-pressed={!anyOverlayVisible}
              className={`px-2 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                anyOverlayVisible
                  ? 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  : 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
              }`}
            >
              {anyOverlayVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{anyOverlayVisible ? 'Overlays' : 'Hidden'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowOverlaysMenu((v) => !v)}
              title="Choose which detail overlays are visible"
              aria-label="Configure detail overlays"
              aria-expanded={showOverlaysMenu}
              className={`p-1.5 border-l border-[var(--border-subtle)] transition-colors cursor-pointer ${
                showOverlaysMenu
                  ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          {showOverlaysMenu && (
            <div
              className="absolute right-0 mt-1.5 w-52 bg-[var(--bg-surface)] border border-[var(--border-strong)] p-2 space-y-1 z-30"
              style={{ borderRadius: 'var(--radius-control)', boxShadow: 'var(--shadow-surface)' }}
            >
              <div className="flex items-center justify-between pb-1 mb-1 border-b border-[var(--border-subtle)] text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <span>Detail Overlays</span>
                <button
                  type="button"
                  onClick={toggleAllOverlays}
                  className="text-[var(--accent-text)] hover:underline cursor-pointer normal-case"
                >
                  {anyOverlayVisible ? 'Hide all' : 'Show all'}
                </button>
              </div>
              {[
                { label: 'Legend & hints', checked: showLegend, toggle: () => setShowLegend((v) => !v) },
                { label: 'Enactment banner', checked: showEnactedBanner, toggle: () => setShowEnactedBanner((v) => !v) },
                { label: 'Realized links HUD', checked: showRealizationsHud, toggle: () => setShowRealizationsHud((v) => !v) },
                { label: 'Signal & coordinates', checked: showSignalReadout, toggle: () => setShowSignalReadout((v) => !v) },
                { label: 'Node hover tooltip', checked: showHoverTooltip, toggle: () => setShowHoverTooltip((v) => !v) },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between gap-2 px-1.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer rounded-[var(--radius-control)]"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={item.toggle}
                    className="accent-[var(--accent)] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <div
          className="flex items-center bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)]"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.2, z / 1.15))}
            aria-label="Zoom out"
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-mono tabular-nums text-[11px] text-[var(--text-secondary)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, z * 1.15))}
            aria-label="Zoom in"
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(model.words.length > 220 ? 0.48 : 0.65);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset zoom and pan"
            className="p-1.5 border-l border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {onToggleExpanded && (
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={isExpanded ? 'Exit full screen mesh' : 'Expand mesh full screen'}
            title={isExpanded ? 'Exit full expand (Esc)' : 'Expand mesh view full screen'}
            className={`px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              isExpanded
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-surface)]/95 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isExpanded ? 'Exit Full' : 'Expand'}</span>
          </button>
        )}
      </div>

      {/* Bottom-Left Legend & Instruction */}
      {showLegend && (
      <div
        className="absolute bottom-3 left-3 bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-muted)] flex flex-wrap items-center gap-x-4 gap-y-1"
        style={{ borderRadius: 'var(--radius-control)' }}
      >
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-[var(--tone-sky)] inline-block" />
          Noun
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45 border-2 border-[var(--tone-amber)] inline-block" />
          Verb
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-[var(--tone-emerald)] inline-block" />
          Adjective
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 border-2 border-[var(--tone-violet)] inline-block" />
          Relator
        </span>
        {aiRealizedEdgesCount > 0 && (
          <span className="flex items-center gap-1.5" style={{ color: 'var(--tone-rose)' }}>
            <span className="w-3.5 border-t-2 border-dashed border-[var(--tone-rose)] inline-block" />
            AI Nodal ({aiRealizedEdgesCount})
          </span>
        )}
        {relevantRealizations.length > 0 && (
          <span className="flex items-center gap-1.5" style={{ color: 'var(--tone-fuchsia)' }}>
            <span className="w-3.5 border-t-2 border-dashed border-[var(--tone-fuchsia)] inline-block" />
            Realized Links ({relevantRealizations.length}
            {totalRealizationsCount !== undefined &&
            totalRealizationsCount > relevantRealizations.length
              ? ` · Σ${totalRealizationsCount}`
              : ''}
            )
          </span>
        )}
        <span className="text-[var(--border-strong)]">·</span>
        <span>Unbounded paths · Matrix k≤{maxOrder} · Shift+Click node to compare</span>
      </div>
      )}

      {/* Bottom-Right Live Crosshair Coordinate & Active Signal Readout */}
      {showSignalReadout && (
      <div className="absolute bottom-3 right-3 flex items-center gap-2">
        {aiSignalReadout && (
          <div
            className="bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono tabular-nums text-[11px] text-[var(--text-secondary)] flex items-center gap-2"
            style={{ borderRadius: 'var(--radius-control)' }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{
                backgroundColor: aiSignalActive ? 'var(--tone-amber)' : 'var(--text-muted)',
              }}
            />
            <span className="truncate max-w-[330px]">{aiSignalReadout}</span>
          </div>
        )}
        <div
          className="bg-[var(--bg-surface)]/95 border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono tabular-nums text-[11px] text-[var(--text-muted)] flex items-center gap-2"
          style={{ borderRadius: 'var(--radius-control)' }}
        >
          <Maximize2 className="w-3 h-3" />
          <span>
            {cursorCoords ? `(${cursorCoords.x}, ${cursorCoords.y})` : '(--, --)'}
          </span>
        </div>
      </div>
      )}

      {/* Active System Enactment Overlay Banner */}
      {showEnactedBanner && enactedHighlight && (
        <div
          className="absolute top-3 left-3 max-w-md bg-[var(--bg-surface)]/95 px-3 py-2 space-y-1 border"
          style={{
            borderColor: 'var(--tone-emerald-border)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-mono" style={{ color: 'var(--tone-emerald)' }}>
              {enactedLabel}: {enactedHighlight.highlightedWords.join(' · ')}
            </span>
            {onDismissEnactedHighlight && (
              <button
                type="button"
                onClick={onDismissEnactedHighlight}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--text-primary)] leading-snug line-clamp-2">
            {enactedHighlight.statement}
          </p>
        </div>
      )}

      {/* Realized Memory Connections Interactive HUD */}
      {showRealizationsHud && relevantRealizations.length > 0 && (
        <div
          className={`absolute left-3 w-72 bg-[var(--bg-surface)]/95 border p-2 space-y-1.5 ${
            showEnactedBanner && enactedHighlight ? 'top-24' : 'top-3'
          }`}
          style={{
            borderColor: 'var(--tone-fuchsia-border)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <div
            className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider"
            style={{ color: 'var(--tone-fuchsia)' }}
          >
            <span>
              Formed Connections ({relevantRealizations.length}
              {totalRealizationsCount !== undefined &&
              totalRealizationsCount > relevantRealizations.length
                ? ` · Σ${totalRealizationsCount}`
                : ''}
              )
            </span>
            <span className="tabular-nums" style={{ color: 'var(--tone-amber)' }}>
              Gain {(selfDampGain * 100).toFixed(0)}%
            </span>
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
            {relevantRealizations
              .slice(-4)
              .reverse()
              .map((conn) => {
                const isIntra =
                  conn.sourceMesh === activeMeshId && conn.targetMesh === activeMeshId;
                const localWord =
                  conn.sourceMesh === activeMeshId ? conn.sourceWord : conn.targetWord;
                const remoteMesh =
                  conn.sourceMesh === activeMeshId ? conn.targetMesh : conn.sourceMesh;
                const remoteWord =
                  conn.sourceMesh === activeMeshId ? conn.targetWord : conn.sourceWord;
                return (
                  <button
                    key={conn.id}
                    type="button"
                    onClick={() => {
                      if (isIntra) {
                        onSelectWord(conn.sourceWord);
                        onSetCompareWord(
                          conn.targetWord === conn.sourceWord ? null : conn.targetWord
                        );
                      } else if (onInspectCrossMesh) {
                        onInspectCrossMesh(remoteMesh, remoteWord);
                      } else {
                        onSelectWord(localWord);
                      }
                    }}
                    className="w-full text-left px-2 py-1 bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
                    style={{ borderRadius: 'var(--radius-control)' }}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-mono tabular-nums">
                      <span className="text-[var(--text-primary)] truncate">
                        {isIntra
                          ? `${conn.sourceWord} ↔ ${conn.targetWord}`
                          : `${localWord} → ${remoteMesh}:${remoteWord}`}
                      </span>
                      <span className="shrink-0" style={{ color: 'var(--tone-fuchsia)' }}>
                        {conn.dimensions.length}D · {(conn.resonanceScore * 100).toFixed(0)}%
                      </span>
                    </div>
                  </button>
                );
              })}
          </div>
          {latestMeshInsight && (
            <div className="pt-1.5 border-t border-[var(--border-subtle)] space-y-0.5">
              <div className="text-[10px] font-mono truncate" style={{ color: 'var(--tone-amber)' }}>
                Insight: {latestMeshInsight.headline}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] leading-snug line-clamp-2">
                {latestMeshInsight.meaningInsight}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hovered Node Floating Inspector Tooltip */}
      {showHoverTooltip && hoveredWord && hoveredSig && hoveredDef && (
        <div
          className={`absolute left-3 max-w-xs bg-[var(--bg-surface)]/95 border border-[var(--border-strong)] p-3 pointer-events-none ${
            showEnactedBanner && enactedHighlight && showRealizationsHud && relevantRealizations.length > 0
              ? 'top-68'
              : (showEnactedBanner && enactedHighlight) || (showRealizationsHud && relevantRealizations.length > 0)
              ? 'top-48'
              : 'top-3'
          }`}
          style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-surface)' }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm font-semibold text-[var(--text-primary)]">{hoveredWord}</span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {POS_META[hoveredDef.pos].label} · {hoveredSig.signatureCode}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-snug">
            “{hoveredDef.definition}”
          </p>
          <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
            <span>Out Σ: {hoveredSig.exponentialOutFlux.toFixed(3)}</span>
            <span>Reliant Σ: {hoveredSig.exponentialInReliance.toFixed(3)}</span>
            <span>Cycle: {Math.max(0, hoveredSig.shortestCycle.length - 1)}</span>
          </div>
        </div>
      )}
    </div>
  );
};
