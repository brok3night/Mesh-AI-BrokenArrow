import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  Pause,
  Play,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { ASPECT_META, ASPECT_ORDER, POS_META, POS_ORDER } from '../data/closedLexicon';
import { SYSTEM_CATEGORY_META, SYSTEM_META_MAP } from '../data/systemLexicon';
import { BEHAVIOR_CATEGORY_META } from '../data/behaviorsLexicon';
import { IDENTITY_CATEGORY_META } from '../data/identityLexicon';
import { SPEECH_CATEGORY_META, SPEECH_META_MAP } from '../data/speechLexicon';
import { DAMP_CATEGORY_META } from '../data/dampLexicon';
import { DEPENDENCY_DIM_META, PRIMITIVE_META } from '../engine/relationalPrimitives';
import { PROCEDURAL_METHODS_REGISTRY } from '../engine/proceduralMethodsRegistry';
import {
  isSpectralAudioSupported,
  playSpectralAudioResponse,
  stopSpectralAudioResponse,
} from '../engine/spectralAudioPlayer';
import { RelationalMeshModel } from '../types/lexicon';
import {
  AudioSignalOutput,
  ConnectionInsight,
  ContinuousAwarenessState,
  CrossMeshConnection,
  FormedRealizationConnection,
  NexusMeshId,
  RealizationDimensionTag,
  RealizedNodalEdgeSpec,
  SystemEnactmentResult,
} from '../types/system';
import { useTheme } from '../theme/themeConfig';

export interface ChatTurn {
  id: string;
  question: string;
  enactment: SystemEnactmentResult;
}

type ChatCardTab = 'comprehension' | 'mechanisms' | 'trace' | 'final_answer';

const CHAT_CARD_TABS: Array<{ id: ChatCardTab; label: string }> = [
  { id: 'comprehension', label: 'Comprehension' },
  { id: 'mechanisms', label: 'Mechanisms' },
  { id: 'trace', label: 'Mesh Trace' },
  { id: 'final_answer', label: 'Final Answer' },
];

type ResponseAspectTab =
  | 'meaning'
  | 'orchestration'
  | 'inference'
  | 'linguistics'
  | 'identity_behaviors'
  | 'damp'
  | 'audio'
  | 'awareness'
  | 'final_answer';

const RESPONSE_ASPECT_TABS: Array<{ id: ResponseAspectTab; label: string }> = [
  { id: 'meaning', label: 'Meaning' },
  { id: 'orchestration', label: 'Orchestration' },
  { id: 'inference', label: 'Inference' },
  { id: 'linguistics', label: 'Speech' },
  { id: 'identity_behaviors', label: 'Identity' },
  { id: 'damp', label: 'DAMP' },
  { id: 'audio', label: 'Audio Signal' },
  { id: 'awareness', label: 'AI Monitor' },
  { id: 'final_answer', label: 'Final Answer' },
];

const STARTER_PROMPTS = [
  'How does resonance amplify a sound wave over time?',
  'How does vision work without light?',
  'What are the different parts of a car engine and how do they work together as a whole?',
  'What are the parts of photosynthesis and how do they work together as a whole?',
  'Compare eye and hand',
];

const FOLLOWUP_PROMPTS = [
  'Why does that break without it?',
  'How does it compare with hand?',
  'Tell me more about what happened earlier',
];

interface ChatViewProps {
  turns: ChatTurn[];
  selectedTurnId: string | null;
  onSelectTurn: (id: string) => void;
  draftInput: string;
  onChangeDraftInput: (val: string) => void;
  onSendMessage: (question: string) => void;
  onClearChat: () => void;
  targetModel: RelationalMeshModel;
  systemModel: RelationalMeshModel;
  onInspectDefinitionalWord: (word: string) => void;
  onInspectSystemWord: (word: string) => void;
  onInspectBehaviorWord: (word: string) => void;
  onInspectIdentityWord: (word: string, query?: string) => void;
  onInspectSpeechWord: (word: string, question?: string) => void;
  onInspectDampWord?: (word: string, question?: string) => void;
  onInspectAudioWord?: (word: string, question?: string) => void;
  awarenessState?: ContinuousAwarenessState;
  realizedNodalEdges?: RealizedNodalEdgeSpec[];
  crossMeshConnections?: CrossMeshConnection[];
  connectionInsights?: ConnectionInsight[];
  totalCrossMeshCount?: number;
  totalConnectionInsightsCount?: number;
  isAwarenessActive?: boolean;
  onToggleAwarenessActive?: () => void;
  onCommitRealizedConnection?: (fromWord: string, toWord: string) => void;
  onRequestPartsWhole?: (turnId: string, question: string, closedAnchors: string[]) => void;
  aspectsPortalTarget?: HTMLElement | null;
}

export const ChatView: React.FC<ChatViewProps> = ({
  turns,
  selectedTurnId,
  onSelectTurn,
  draftInput,
  onChangeDraftInput,
  onSendMessage,
  onClearChat,
  targetModel,
  systemModel,
  onInspectDefinitionalWord,
  onInspectSystemWord,
  onInspectBehaviorWord,
  onInspectIdentityWord,
  onInspectSpeechWord,
  onInspectDampWord,
  onInspectAudioWord,
  awarenessState,
  realizedNodalEdges = [],
  crossMeshConnections = [],
  connectionInsights = [],
  totalCrossMeshCount,
  totalConnectionInsightsCount,
  isAwarenessActive = true,
  onToggleAwarenessActive,
  onCommitRealizedConnection,
  onRequestPartsWhole,
  aspectsPortalTarget,
}) => {
  const { readableColor, accentHex, skin } = useTheme();
  const [aspectTab, setAspectTab] = useState<ResponseAspectTab>('final_answer');
  const [cardTabByTurnId, setCardTabByTurnId] = useState<Record<string, ChatCardTab>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const [audioPlayheadT, setAudioPlayheadT] = useState<number | null>(null);
  const activePlayKeyRef = useRef<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const audioSupported = isSpectralAudioSupported();

  useEffect(() => {
    return () => {
      activePlayKeyRef.current = null;
      stopSpectralAudioResponse();
    };
  }, []);

  const handleToggleSpectralAudio = (key: string, signalOutput: AudioSignalOutput) => {
    if (activePlayKeyRef.current === key) {
      activePlayKeyRef.current = null;
      stopSpectralAudioResponse();
      setPlayingAudioKey(null);
      setAudioPlayheadT(null);
      return;
    }
    activePlayKeyRef.current = key;
    setPlayingAudioKey(key);
    setAudioPlayheadT(0);
    void playSpectralAudioResponse(signalOutput, {
      onProgress: (t) => {
        if (activePlayKeyRef.current === key) setAudioPlayheadT(t);
      },
      onEnded: () => {
        if (activePlayKeyRef.current === key) {
          activePlayKeyRef.current = null;
          setPlayingAudioKey(null);
          setAudioPlayheadT(null);
        }
      },
    });
  };

  const handleCopySimpleAnswer = (key: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const activeTurn = useMemo(
    () => turns.find((t) => t.id === selectedTurnId) ?? turns[turns.length - 1] ?? null,
    [turns, selectedTurnId]
  );

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length]);

  const renderAudioSpectralCard = (
    signalOutput: AudioSignalOutput,
    playKey: string,
    queryText: string,
    compact = false
  ) => {
    const isPlayingThis = playingAudioKey === playKey;
    const isVib = signalOutput.vibrationalConnection.isVibrationallyConnected;
    const matchedTerms = signalOutput.vibrationalConnection.matchedVibrationalTerms.slice(0, 5);
    const pts = signalOutput.points;
    let playheadY = 56;
    if (isPlayingThis && audioPlayheadT !== null && pts.length >= 2) {
      for (let i = 0; i < pts.length - 1; i++) {
        if (audioPlayheadT >= pts[i].t && audioPlayheadT <= pts[i + 1].t) {
          const span = Math.max(1e-6, pts[i + 1].t - pts[i].t);
          const alpha = (audioPlayheadT - pts[i].t) / span;
          const amp = pts[i].amplitude + alpha * (pts[i + 1].amplitude - pts[i].amplitude);
          playheadY = 56 - amp * 42;
          break;
        }
      }
    }

    return (
      <div
        className="p-3 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
              <span
                className="font-semibold uppercase tracking-wider"
                style={{ color: readableColor('#2DD4BF') }}
              >
                {isVib
                  ? `Audio Mesh Connected · ${signalOutput.vibrationalConnection.dominantOscillationMode}`
                  : `Audio Output · Linear Spectral Projection`}
              </span>
              {matchedTerms.length > 0 && (
                <span className="text-[var(--text-muted)] truncate">
                  [{matchedTerms.join(', ')}]
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
              f0 {signalOutput.spectralResponse.fundamentalHz.toFixed(0)} Hz · Centroid{' '}
              {signalOutput.spectralResponse.spectralCentroidHz.toFixed(0)} Hz ·{' '}
              {signalOutput.segments.length} segs ·{' '}
              {signalOutput.spectralResponse.durationSeconds.toFixed(1)}s
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={!audioSupported}
              onClick={(e) => {
                e.stopPropagation();
                handleToggleSpectralAudio(playKey, signalOutput);
              }}
              className="theme-btn-primary px-2.5 py-1 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {isPlayingThis ? (
                <>
                  <Square className="w-3 h-3" />
                  Stop ({audioPlayheadT !== null ? `${Math.round(audioPlayheadT * 100)}%` : '0%'})
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  Hear Spectral Audio
                </>
              )}
            </button>
            {onInspectAudioWord && !compact && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectAudioWord(signalOutput.focusedAudioWord, queryText);
                }}
                className="theme-btn-secondary px-2 py-1 text-[10px] font-mono cursor-pointer whitespace-nowrap"
              >
                Inspect Mesh
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
          {/* Piecewise-Linear SVG Signal with Synchronized Playhead */}
          <div className="sm:col-span-7">
            <svg
              viewBox="0 0 380 112"
              className="w-full h-[96px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]"
              aria-label="Piecewise-linear AI signal waveform converted to representational spectral audio"
            >
              <line
                x1="16"
                y1="56"
                x2="364"
                y2="56"
                stroke={skin.canvas.grid}
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <polyline
                fill="none"
                stroke="#FB7185"
                strokeWidth="1.4"
                strokeDasharray="4 3"
                points={pts
                  .map(
                    (pt) =>
                      `${(16 + pt.t * 348).toFixed(1)},${(98 - pt.experience * 44).toFixed(1)}`
                  )
                  .join(' ')}
              />
              <polyline
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="2"
                points={pts
                  .map(
                    (pt) =>
                      `${(16 + pt.t * 348).toFixed(1)},${(56 - pt.amplitude * 42).toFixed(1)}`
                  )
                  .join(' ')}
              />
              {isPlayingThis && audioPlayheadT !== null && (
                <g pointerEvents="none">
                  <line
                    x1={16 + audioPlayheadT * 348}
                    y1="10"
                    x2={16 + audioPlayheadT * 348}
                    y2="102"
                    stroke="#38BDF8"
                    strokeWidth="1.75"
                    strokeDasharray="3 2"
                  />
                  <circle
                    cx={16 + audioPlayheadT * 348}
                    cy={playheadY}
                    r="4"
                    fill="#38BDF8"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* 16-Partial Fourier Harmonic Spectrum */}
          <div className="sm:col-span-5 flex flex-col justify-between p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
            <div className="flex items-center justify-between text-[9px] font-mono text-[var(--text-muted)] mb-1">
              <span>16 Fourier Partials</span>
              <span className="tabular-nums">
                Rich {(signalOutput.spectralResponse.harmonicRichness * 100).toFixed(0)}%
              </span>
            </div>
            <div className="grid grid-cols-16 gap-0.5 items-end h-[58px]">
              {signalOutput.spectralResponse.bins.map((bin) => (
                <div
                  key={bin.harmonic}
                  className="h-full flex items-end"
                  title={`H${bin.harmonic} (${bin.frequencyHz.toFixed(0)} Hz): ${(
                    bin.magnitude * 100
                  ).toFixed(0)}%`}
                >
                  <div
                    className="w-full"
                    style={{
                      height: `${Math.max(8, Math.round(bin.magnitude * 100))}%`,
                      backgroundColor:
                        bin.harmonic === 1
                          ? '#2DD4BF'
                          : bin.magnitude >= 0.5
                          ? '#38BDF8'
                          : '#94A3B8',
                      borderRadius: '1px 1px 0 0',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const targetWordSet = useMemo(
    () => new Set(targetModel.words.map((w) => w.word)),
    [targetModel.words]
  );

  const renderClickableTargetText = (
    text: string,
    anchors?: string[]
  ) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && targetWordSet.has(lower)) {
        const isAnchor = anchors?.includes(lower);
        const posColor = POS_META[targetModel.wordMap[lower].pos].color;
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspectDefinitionalWord(lower);
            }}
            className={`hover:underline cursor-pointer ${
              isAnchor ? 'font-semibold' : 'font-medium'
            }`}
            style={{ color: readableColor(posColor) }}
            title={`Inspect "${lower}" in Definitional Mesh`}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const handleJumpStage = (meshId: NexusMeshId, node: string, query?: string) => {
    if (meshId === 'system') onInspectSystemWord(node);
    else if (meshId === 'behaviors') onInspectBehaviorWord(node);
    else if (meshId === 'definitional') onInspectDefinitionalWord(node);
    else if (meshId === 'identity') onInspectIdentityWord(node, query);
    else if (meshId === 'speech') onInspectSpeechWord(node, query);
    else if (meshId === 'damp') onInspectDampWord?.(node, query);
    else if (meshId === 'audio') onInspectAudioWord?.(node, query);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftInput.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
  };

  const activeEnactment = activeTurn?.enactment ?? null;

  const topActiveSystemWords = useMemo(() => {
    if (!activeEnactment) return [];
    return Object.entries(activeEnactment.parse.systemActivations)
      .filter(([, v]) => v >= 0.24)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [activeEnactment]);

  const maxOrderFlow = useMemo(() => {
    if (!activeEnactment) return 0.001;
    return Math.max(
      0.001,
      ...activeEnactment.structuralInference.exponentialEmergence.map((pt) =>
        pt.interAnchorWeight > 0 ? pt.interAnchorWeight : pt.clusterFlow
      )
    );
  }, [activeEnactment]);

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden bg-[var(--bg-canvas)]">
      {/* Left Column: Chat Thread & Message Entry */}
      <section className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="h-11 px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <h1 className="text-xs font-semibold text-[var(--text-primary)] truncate">
              Closed-Vocabulary Comprehension Chat
            </h1>
            <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
              · {targetModel.words.length}-word target mesh · 7-mesh DAMP DAG
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
              {turns.length} {turns.length === 1 ? 'message' : 'messages'}
            </span>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={onClearChat}
                className="theme-btn-secondary px-2.5 py-1 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Conversation Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {turns.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-xl mx-auto text-center space-y-5">
              <div className="w-10 h-10 rounded-[var(--radius-card)] border border-[var(--accent-border)] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-text)]">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Universal Mesh Comprehension & Response
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Send any message or question below. The closed System, Behaviors, Definitional, Identity, and Speech meshes collaborate to parse syntax, compute exponential relational inference, audit identity coherence, and realize a structured response.
                </p>
              </div>
              <div className="w-full space-y-2 text-left">
                <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
                  Try a comprehension prompt
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => onSendMessage(prompt)}
                      className="px-3 py-2 text-left text-xs text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-[var(--radius-card)] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            turns.map((turn) => {
              const { enactment } = turn;
              const isSelected = activeTurn?.id === turn.id;
              const anchors = enactment.parse.anchoredDefinitionalWords;

              return (
                <div key={turn.id} className="space-y-3 max-w-4xl mx-auto">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="max-w-[82%] px-4 py-2.5 rounded-[var(--radius-card)] bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs text-[var(--text-primary)] leading-relaxed">
                      {turn.question}
                    </div>
                  </div>

                  {/* Tabbed Comprehension Response */}
                  {(() => {
                    const cardTab: ChatCardTab = cardTabByTurnId[turn.id] ?? 'final_answer';
                    return (
                      <div
                        onClick={() => onSelectTurn(turn.id)}
                        className={`w-full text-left rounded-[var(--radius-card)] border p-4 space-y-3 transition-colors ${
                          isSelected
                            ? 'bg-[var(--bg-surface)] border-[var(--accent)]'
                            : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[var(--tone-emerald)] font-semibold">
                              {enactment.meaningConsolidation.conceptualPattern}
                            </span>
                            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                            <span className="text-[var(--accent-text)]">{enactment.parse.intentLabel}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTurn(turn.id);
                            }}
                            className={`text-[10px] cursor-pointer hover:underline ${
                              isSelected ? 'text-[var(--accent-text)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {isSelected ? 'Inspecting all aspects →' : 'Inspect aspects →'}
                          </button>
                        </div>

                        {/* Response Card Tab Strip */}
                        <div
                          role="tablist"
                          aria-label="Response output sections"
                          className="flex items-center gap-1 p-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] overflow-x-auto"
                        >
                          {CHAT_CARD_TABS.map((tab) => {
                            const isCardTabActive = cardTab === tab.id;
                            const isFinalTab = tab.id === 'final_answer';
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isCardTabActive}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTurn(turn.id);
                                  setCardTabByTurnId((prev) => ({ ...prev, [turn.id]: tab.id }));
                                }}
                                className={`flex-1 px-2.5 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                  isCardTabActive
                                    ? isFinalTab
                                      ? 'bg-[var(--tone-emerald-soft)] text-[var(--tone-emerald)]'
                                      : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                    : isFinalTab
                                    ? 'text-[var(--tone-emerald)] opacity-80 hover:opacity-100'
                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* TAB 1: Comprehension */}
                        {cardTab === 'comprehension' && (
                          <div className="space-y-2.5">
                            <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                              {renderClickableTargetText(
                                enactment.meaningConsolidation.headline,
                                anchors
                              )}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                              {renderClickableTargetText(
                                enactment.meaningConsolidation.synthesis,
                                anchors
                              )}
                            </p>
                            {enactment.audioOutput?.vibrationalConnection
                              .isVibrationallyConnected &&
                              renderAudioSpectralCard(
                                enactment.audioOutput,
                                `card-comp-${turn.id}`,
                                turn.question,
                                true
                              )}
                          </div>
                        )}

                        {/* TAB 2: Mechanisms & Exponential Factors */}
                        {cardTab === 'mechanisms' && (
                          <div className="space-y-2.5">
                            {enactment.predicateContextSignature && (
                              <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                                  <span className="text-[var(--accent-text)] font-semibold">
                                    POS × Aspect Predicate Signature
                                  </span>
                                  <span
                                    className={`tabular-nums ${
                                      enactment.predicateContextSignature.polarity === 'affirmative'
                                        ? 'text-[var(--tone-emerald)]'
                                        : enactment.predicateContextSignature.polarity === 'negated'
                                        ? 'text-[var(--tone-rose)]'
                                        : 'text-[var(--tone-amber)]'
                                    }`}
                                  >
                                    {enactment.predicateContextSignature.verdict.replace(/_/g, ' ')}
                                    {' · '}
                                    {Math.round(
                                      enactment.predicateContextSignature.scores.overallSignatureMatch * 100
                                    )}
                                    % match
                                  </span>
                                </div>

                                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                                  {enactment.predicateContextSignature.predicatePosAspectSignature}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums">
                                  {enactment.predicateContextSignature.roleAspectMap.map((role, idx) => (
                                    <span key={`${role.syntacticSlot}-${role.token}-${idx}`} className="inline-flex items-center gap-1.5">
                                      {idx > 0 && <span className="text-[var(--text-muted)]">→</span>}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onInspectDefinitionalWord(role.token);
                                        }}
                                        title={role.rationale}
                                        className="text-[var(--text-primary)] underline decoration-[var(--border-subtle)] hover:decoration-[var(--accent-text)] cursor-pointer"
                                      >
                                        {role.token}
                                      </button>
                                      <span className="text-[var(--text-muted)] text-[10px]">
                                        {role.syntacticSlot} · {role.pos}[{role.aspect}]
                                      </span>
                                    </span>
                                  ))}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--text-secondary)] tabular-nums border-t border-[var(--border-subtle)] pt-1.5">
                                  <span>
                                    Subject capability:{' '}
                                    <span className="text-[var(--text-primary)]">
                                      {Math.round(enactment.predicateContextSignature.scores.subjectCapability * 100)}%
                                    </span>
                                  </span>
                                  <span>
                                    · Mediation:{' '}
                                    <span className="text-[var(--text-primary)]">
                                      {Math.round(enactment.predicateContextSignature.scores.mediationCoupling * 100)}%
                                    </span>
                                  </span>
                                  <span>
                                    · Target receptivity:{' '}
                                    <span className="text-[var(--text-primary)]">
                                      {Math.round(enactment.predicateContextSignature.scores.objectReceptivity * 100)}%
                                    </span>
                                  </span>
                                  {enactment.predicateContextSignature.scores.reverseSubjectCapability >= 0.4 && (
                                    <span>
                                      · Reverse subject:{' '}
                                      <span className="text-[var(--tone-emerald)]">
                                        {Math.round(
                                          enactment.predicateContextSignature.scores.reverseSubjectCapability * 100
                                        )}%
                                      </span>
                                    </span>
                                  )}
                                </div>

                                {enactment.predicateContextSignature.object.genusChainToTarget.length >= 2 && (
                                  <div className="font-mono text-[10px] text-[var(--text-muted)]">
                                    Target genus chain:{' '}
                                    {enactment.predicateContextSignature.object.genusChainToTarget.join(' → ')}
                                  </div>
                                )}

                                {enactment.predicateContextSignature.reverseCapabilityNote && (
                                  <p className="text-[11px] text-[var(--tone-amber)] leading-snug">
                                    {enactment.predicateContextSignature.reverseCapabilityNote}.
                                  </p>
                                )}
                              </div>
                            )}

                            <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                              <div className="font-mono text-[10px] text-[var(--accent-text)]">
                                Role &amp; Field Dynamics
                              </div>
                              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                                {renderClickableTargetText(
                                  enactment.meaningConsolidation.roleDynamics,
                                  anchors
                                )}
                              </p>
                            </div>

                            {enactment.structuralInference.scopedMechanisms.length > 0 && (
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                                  <span className="text-[var(--tone-emerald)] font-semibold">
                                    In-Scope Factors:
                                  </span>
                                  {enactment.structuralInference.scopedMechanisms
                                    .slice(0, 5)
                                    .map((mech) => (
                                      <button
                                        key={mech.word}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onInspectDefinitionalWord(mech.word);
                                        }}
                                        title={mech.inScopeMechanics}
                                        className="px-1.5 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--tone-emerald-border)] rounded-[var(--radius-control)] text-[var(--text-primary)] cursor-pointer"
                                      >
                                        <span style={{ color: readableColor(POS_META[mech.pos].color) }}>
                                          {mech.word}
                                        </span>
                                        <span className="text-[var(--text-muted)] ml-1">
                                          k={mech.peakOrder}
                                        </span>
                                      </button>
                                    ))}
                                  {enactment.structuralInference.exponentialFactors
                                    .filter(
                                      (f) =>
                                        !enactment.structuralInference.scopedMechanisms
                                          .slice(0, 5)
                                          .some((m) => m.word === f.word)
                                    )
                                    .slice(0, 4)
                                    .map((fac) => (
                                      <button
                                        key={fac.word}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onInspectDefinitionalWord(fac.word);
                                        }}
                                        title={fac.functionalRole}
                                        className="px-1.5 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--tone-amber-border)] rounded-[var(--radius-control)] text-[var(--text-primary)] cursor-pointer"
                                      >
                                        {fac.word}
                                        <span className="text-[var(--tone-amber)] ml-1">
                                          k={fac.peakOrder}
                                        </span>
                                      </button>
                                    ))}
                                </div>
                                <div className="space-y-1.5">
                                  {enactment.structuralInference.scopedMechanisms
                                    .slice(0, 2)
                                    .map((mech) => (
                                      <div
                                        key={mech.word}
                                        className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-0.5 text-[11px]"
                                      >
                                        <div className="font-mono text-[10px] text-[var(--tone-emerald)]">
                                          {mech.word} · {mech.roleLabel} (k={mech.peakOrder})
                                        </div>
                                        <p className="text-[var(--text-primary)] leading-relaxed">
                                          {renderClickableTargetText(
                                            mech.inScopeMechanics,
                                            anchors
                                          )}
                                        </p>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* TAB 3: Mesh Trace */}
                        {cardTab === 'trace' && (
                          <div className="space-y-2">
                            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                              <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1.5">
                                Resolution:
                              </span>
                              {renderClickableTargetText(enactment.statement, anchors)}
                            </p>
                            {enactment.elaboration && (
                              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                                {renderClickableTargetText(enactment.elaboration, anchors)}
                              </p>
                            )}
                            {enactment.identityResolution && (
                              <p className="text-xs text-[var(--tone-rose)] leading-relaxed pt-1.5 border-t border-[var(--border-subtle)]">
                                <span className="font-mono text-[10px] text-[var(--tone-rose)] mr-1.5">
                                  Identity Voice:
                                </span>
                                {renderClickableTargetText(
                                  enactment.identityResolution.subjectiveSpeech
                                    .firstPersonStatement,
                                  anchors
                                )}
                              </p>
                            )}

                            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[var(--text-secondary)]">
                              <span>Anchored: {anchors.join(', ')}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                Pipeline:{' '}
                                {enactment.parse.enactedPipeline
                                  .slice(0, 4)
                                  .map((p) => p.word)
                                  .join(' → ')}
                              </span>
                              {enactment.systemBehaviorPathings &&
                                enactment.systemBehaviorPathings[0] && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[var(--accent-text)]">
                                      Pathing:{' '}
                                      {enactment.systemBehaviorPathings[0].systemNodes.join(' → ')}
                                    </span>
                                  </>
                                )}
                              {enactment.identityResolution && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[var(--tone-rose)]">
                                    Identity{' '}
                                    {(
                                      enactment.identityResolution.overallCoherence * 100
                                    ).toFixed(0)}
                                    % (
                                    {
                                      enactment.identityResolution.requirementsAudit.filter(
                                        (r) => r.satisfied
                                      ).length
                                    }
                                    /5)
                                  </span>
                                </>
                              )}
                              {enactment.speechRealization && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[var(--tone-emerald)]">
                                    Speech: {enactment.speechRealization.clauseFrame} (
                                    {enactment.speechRealization.grammarAudit.passed
                                      ? 'audit pass'
                                      : 'audit check'}
                                    )
                                  </span>
                                </>
                              )}
                              {enactment.dampProfile && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      enactment.dampProfile.relevance.isRelevant
                                        ? 'text-[var(--tone-sky)] font-semibold'
                                        : 'text-[var(--text-secondary)]'
                                    }
                                  >
                                    DAMP:{' '}
                                    {enactment.dampProfile.relevance.isRelevant
                                      ? `Active ${(
                                          enactment.dampProfile.relevance.relevanceScore * 100
                                        ).toFixed(0)}%`
                                      : 'Standby'}{' '}
                                    {enactment.dampProfile.contextContinuance.referencesResolved
                                      .length > 0
                                      ? `· ${(
                                          enactment.dampProfile.contextContinuance
                                            .continuityScore * 100
                                        ).toFixed(0)}% cont (${
                                          enactment.dampProfile.contextContinuance
                                            .referencesResolved.length
                                        } ref)`
                                      : `· ${enactment.dampProfile.dagValidated ? 'DAG' : 'check'} T${
                                          enactment.dampProfile.turnIndex + 1
                                        }`}
                                  </span>
                                </>
                              )}
                            </div>

                            {enactment.dampProfile &&
                              (enactment.dampProfile.relevance.isRelevant ||
                                enactment.dampProfile.contextContinuance.referencesResolved
                                  .length > 0) && (
                                <div className="pt-1.5 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-primary)] space-y-0.5">
                                  {enactment.dampProfile.relevance.isRelevant && (
                                    <div className="flex flex-wrap items-baseline gap-1.5">
                                      <span className="text-[var(--tone-sky)] font-semibold">
                                        DAMP Applied →{' '}
                                        {enactment.dampProfile.relevance.appliedToOutputs.join(
                                          ' · '
                                        )}
                                        :
                                      </span>
                                      <span className="text-[var(--text-primary)]">
                                        {enactment.dampProfile.relevance.leveragedDirective}
                                      </span>
                                    </div>
                                  )}
                                  {enactment.dampProfile.contextContinuance.referencesResolved
                                    .length > 0 && (
                                    <div className="flex flex-wrap items-baseline gap-1.5 text-[var(--tone-violet)]">
                                      <span className="text-[var(--tone-sky)] font-semibold">
                                        DAMP Recall:
                                      </span>
                                      <span>
                                        {
                                          enactment.dampProfile.contextContinuance
                                            .referencesResolved[0].rationale
                                        }
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                          </div>
                        )}

                        {/* TAB 4: Final Answer (Simple Text Expression) */}
                        {cardTab === 'final_answer' && (
                          <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--tone-emerald-border)] rounded-[var(--radius-card)] space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] text-[var(--tone-emerald)] uppercase tracking-wider">
                                Final Output · Simple Expression
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopySimpleAnswer(
                                    `card-${turn.id}`,
                                    enactment.meaningConsolidation.simpleAnswer
                                  );
                                }}
                                className="theme-btn-secondary px-2 py-0.5 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                              >
                                {copiedKey === `card-${turn.id}` ? (
                                  <>
                                    <Check className="w-3 h-3 text-[var(--tone-emerald)]" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                              {enactment.meaningConsolidation.simpleAnswer}
                            </p>

                            {enactment.audioOutput?.vibrationalConnection
                              .isVibrationallyConnected &&
                              renderAudioSpectralCard(
                                enactment.audioOutput,
                                `card-final-${turn.id}`,
                                turn.question,
                                false
                              )}

                            {
                              
                              enactment.partsWholeBreakdown ? (
                              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                                  <span className="text-[var(--accent-text)] uppercase tracking-wider">
                                    Parts &amp; Whole Synthesis · {enactment.partsWholeBreakdown.subject}
                                  </span>
                                  <span className="text-[var(--text-secondary)]">
                                    {enactment.partsWholeBreakdown.isLoading
                                      ? 'Resolving mesh parts...'
                                      : 'Closed-Mesh Decomposition'}
                                  </span>
                                </div>



                                {enactment.partsWholeBreakdown.parts.length > 0 && (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {enactment.partsWholeBreakdown.parts.map((part, pIdx) => (
                                      <div
                                        key={`${turn.id}-pw-${pIdx}`}
                                        className="p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                                      >
                                        <div className="flex items-baseline justify-between gap-2 text-xs">
                                          <span className="font-semibold text-[var(--text-primary)]">
                                            {pIdx + 1}. {part.name}
                                          </span>
                                          <span className="font-mono text-[10px] text-[var(--accent-text)] truncate">
                                            {part.role}
                                          </span>
                                        </div>
                                        <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                                          {part.functionalContribution}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-[var(--text-secondary)]">
                                          {part.interactsWith.length > 0 && (
                                            <span>
                                              Connects: {part.interactsWith.join(' · ')}
                                            </span>
                                          )}
                                          {part.groundedWords.length > 0 && (
                                            <span className="flex items-center gap-1">
                                              · Mesh:{' '}
                                              {part.groundedWords.map((gw, gIdx) => (
                                                <React.Fragment key={gw}>
                                                  {gIdx > 0 && <span className="text-[var(--text-muted)]">/</span>}
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      onInspectDefinitionalWord(gw);
                                                    }}
                                                    className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                                  >
                                                    {gw}
                                                  </button>
                                                </React.Fragment>
                                              ))}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )
                                
                                }

                                <div className="p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--tone-emerald)]">
                                    How All Parts Work Together as a Whole
                                  </div>
                                  <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                                    {enactment.partsWholeBreakdown.howTheyWorkTogether}
                                  </p>
                                  {enactment.partsWholeBreakdown.criticalDependency && (
                                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                                      {enactment.partsWholeBreakdown.criticalDependency}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              onRequestPartsWhole && (
                                <div className="pt-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onRequestPartsWhole(
                                        turn.id,
                                        `What are the different parts of "${turn.question}" and how do they work together as a whole?`,
                                        enactment.parse.anchoredDefinitionalWords
                                      );
                                    }}
                                    className="theme-btn-secondary px-2.5 py-1 text-[10px] font-mono text-[var(--accent-text)] cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    Decompose parts &amp; whole
                                  </button>
                                </div>
                              )
                            )}
                            {enactment.complexReasoning?.isComplexQuestion && (
                              <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5">
                                <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10px] font-mono">
                                  <span className="text-[var(--accent-text)] uppercase tracking-wider font-semibold">
                                    Complex Question Breakdown · {enactment.complexReasoning.subQuestions.length} steps
                                  </span>
                                  <span className="text-[var(--text-secondary)] tabular-nums">
                                    Complexity {Math.round(enactment.complexReasoning.complexityScore * 100)}%
                                    {enactment.complexReasoning.emergentWovenBridges.length > 0 && (
                                      <span className="text-[var(--tone-emerald)]">
                                        {' '}
                                        · {enactment.complexReasoning.emergentWovenBridges.length} woven bridge
                                        {enactment.complexReasoning.emergentWovenBridges.length === 1 ? '' : 's'}
                                      </span>
                                    )}
                                  </span>
                                </div>

                                {enactment.complexReasoning.unifiedChain &&
                                  enactment.complexReasoning.unifiedChain.nodes.length > 1 && (
                                    <div className="p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10px] font-mono">
                                        <span className="text-[var(--text-muted)] uppercase tracking-wider">
                                          Unified Component Chain
                                        </span>
                                        {enactment.complexReasoning.unifiedChain.usesWovenEdge && (
                                          <span className="text-[var(--tone-emerald)]">
                                            Uses woven link
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                                        {enactment.complexReasoning.unifiedChain.nodes.map((node, nIdx) => (
                                          <React.Fragment key={`${turn.id}-uc-${node}-${nIdx}`}>
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onInspectDefinitionalWord(node);
                                              }}
                                              className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline font-medium cursor-pointer"
                                            >
                                              {node}
                                            </button>
                                            {nIdx < enactment.complexReasoning!.unifiedChain!.aspects.length && (
                                              <span
                                                className="text-[9px]"
                                                style={{
                                                  color: readableColor(
                                                    ASPECT_META[
                                                      enactment.complexReasoning!.unifiedChain!.aspects[nIdx]
                                                    ].color
                                                  ),
                                                }}
                                              >
                                                [{enactment.complexReasoning!.unifiedChain!.aspects[nIdx]}]→
                                              </span>
                                            )}
                                          </React.Fragment>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                {enactment.complexReasoning.subQuestions.length > 0 && (
                                  <div className="space-y-1.5">
                                    {enactment.complexReasoning.subQuestions.map((sq) => (
                                      <div
                                        key={sq.id}
                                        className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                                      >
                                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[10px] font-mono">
                                          <span className="text-[var(--tone-amber)] uppercase tracking-wider">
                                            {sq.kind.replace('_', ' ')}
                                          </span>
                                          <span className="text-[var(--text-muted)] tabular-nums">
                                            {sq.usesWovenEdge && (
                                              <span className="text-[var(--tone-emerald)]">woven · </span>
                                            )}
                                            {Math.round(sq.confidence * 100)}%
                                          </span>
                                        </div>
                                        <div className="text-[11px] font-medium text-[var(--text-primary)]">
                                          {sq.prompt}
                                        </div>
                                        <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                                          {sq.answer}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {enactment.complexReasoning.emergentWovenBridges.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-mono text-[var(--text-muted)]">
                                    <span className="text-[var(--tone-emerald)] uppercase tracking-wider">
                                      Woven Bridges:
                                    </span>
                                    {enactment.complexReasoning.emergentWovenBridges.slice(0, 6).map((b, bIdx) => (
                                      <span key={`${b.source}-${b.target}-${bIdx}`} className="text-[var(--text-secondary)]">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onInspectDefinitionalWord(b.source);
                                          }}
                                          className="hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                        >
                                          {b.source}
                                        </button>
                                        <span className="text-[var(--text-muted)]"> → </span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onInspectDefinitionalWord(b.target);
                                          }}
                                          className="hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                        >
                                          {b.target}
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                            {enactment.awarenessImpact && (
                              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px] font-mono">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--tone-fuchsia)]">
                                  <span>
                                    {enactment.awarenessImpact.dispositionPosture} · Next Beh:{' '}
                                    <span className="text-[var(--accent-text)]">
                                      {enactment.awarenessImpact.nextBehaviorChosen}
                                    </span>{' '}
                                    · {enactment.awarenessImpact.selfAnalysisCount} self-analyses
                                  </span>
                                  <span className="text-[var(--tone-amber)]">
                                    Self-DAMP {enactment.awarenessImpact.dimensionalSpan}D · +
                                    {Math.round(
                                      enactment.awarenessImpact.selfDampModulationGain * 100
                                    )}
                                    % · {enactment.awarenessImpact.totalFormedConnections} links
                                  </span>
                                </div>
                                {enactment.awarenessImpact.latestLearnedUsed && (
                                  <div className="text-[var(--tone-emerald)]">
                                    Last Learned ({enactment.awarenessImpact.latestLearnedUsed.sourceType === 'chat_interaction' ? 'Chat' : 'Realization'}):{' '}
                                    {enactment.awarenessImpact.latestLearnedUsed.summary}
                                  </div>
                                )}
                                <div className="text-[var(--text-secondary)]">
                                  {enactment.awarenessImpact.selfAnalysisSummary}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Message Entry Bar */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0 space-y-2.5">
          {turns.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 max-w-4xl mx-auto">
              <span className="text-[10px] font-mono text-[var(--tone-sky)] mr-1">Follow-ups:</span>
              {FOLLOWUP_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSendMessage(p)}
                  className="px-2 py-0.5 text-[11px] text-[var(--tone-sky)] bg-[var(--bg-canvas)] border border-[var(--tone-sky-border)] hover:border-[var(--tone-sky)] rounded-[var(--radius-control)] transition-colors cursor-pointer truncate max-w-[230px]"
                >
                  {p}
                </button>
              ))}
              <span className="text-[10px] font-mono text-[var(--text-muted)] mx-1">|</span>
              {STARTER_PROMPTS.slice(0, 2).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSendMessage(p)}
                  className="px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-[var(--radius-control)] transition-colors cursor-pointer truncate max-w-[210px]"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 max-w-4xl mx-auto">
            <input
              type="text"
              value={draftInput}
              onChange={(e) => onChangeDraftInput(e.target.value)}
              placeholder="Ask anything—including the parts of something and how they work together as a whole..."
              aria-label="Message for closed-mesh comprehension"
              className="theme-input flex-1 px-3.5 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!draftInput.trim()}
              className="theme-btn-primary px-4 py-2 text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </section>

      {/* Response Aspects (portaled into unified left menu when target provided) */}
      {(() => {
        const aspectsAside = (
          <aside
            className={
              aspectsPortalTarget
                ? 'w-full flex-1 min-h-0 bg-[var(--bg-surface)] flex flex-col overflow-hidden'
                : 'w-[460px] xl:w-[540px] shrink-0 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col min-h-0 overflow-hidden'
            }
          >
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Response Aspects</div>
            <div className="text-[10px] font-mono text-[var(--text-secondary)] truncate">
              {activeTurn ? activeTurn.question : 'No active response selected'}
            </div>
          </div>
          {activeEnactment && (
            <span className="font-mono text-[10px] text-[var(--accent-text)] shrink-0">
              {activeEnactment.targetMeshInfo.totalWords}w ·{' '}
              {activeEnactment.targetMeshInfo.signatureCode}
            </span>
          )}
        </div>

        {/* Aspect Category Sub-Tabs */}
        <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] shrink-0">
          <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] overflow-x-auto">
            {RESPONSE_ASPECT_TABS.map((tab) => {
              const isTabActive = aspectTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAspectTab(tab.id)}
                  className={`flex-1 px-2 py-1 text-[11px] font-medium rounded-[var(--radius-control)] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTabActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Continuous AI Awareness & Signal Transform Live Monitor Strip */}
        {awarenessState && (() => {
          const hist = awarenessState.history;
          const buildTracePath = (getter: (s: (typeof hist)[number]) => number) => {
            if (hist.length === 0) return '';
            const w = 136;
            const h = 28;
            return hist
              .map((pt, idx) => {
                const x = hist.length === 1 ? w : (idx / (hist.length - 1)) * w;
                const y = h - 3 - Math.max(0, Math.min(1, getter(pt))) * (h - 6);
                return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
          };
          const inPath = buildTracePath((s) => s.inputPulse);
          const outPath = buildTracePath((s) => s.transformedAmplitude);
          const inspectRelNode = (meshId: NexusMeshId, word: string) => {
            if (meshId === 'behaviors') onInspectBehaviorWord(word);
            else if (meshId === 'definitional') onInspectDefinitionalWord(word);
            else if (meshId === 'system') onInspectSystemWord(word);
            else if (meshId === 'identity') onInspectIdentityWord(word);
            else if (meshId === 'speech') onInspectSpeechWord(word);
            else if (meshId === 'damp') onInspectDampWord?.(word);
            else if (meshId === 'audio') onInspectAudioWord?.(word);
          };

          return (
            <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: isAwarenessActive ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  />
                  <span className="text-[11px] font-medium text-[var(--text-primary)] whitespace-nowrap">
                    {isAwarenessActive ? 'Real-Time Awareness' : 'Awareness Paused'}
                  </span>
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="font-mono tabular-nums text-[10px] text-[var(--tone-amber)] truncate">
                    {((awarenessState.activeElapsedMs ?? 0) / 1000).toFixed(1)}s ·{' '}
                    {(awarenessState.realTimeRateHz ?? 25).toFixed(0)}Hz ·{' '}
                    {awarenessState.postureLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onToggleAwarenessActive && (
                    <button
                      type="button"
                      onClick={onToggleAwarenessActive}
                      aria-label={isAwarenessActive ? 'Pause AI awareness signal' : 'Resume AI awareness signal'}
                      className="theme-btn-secondary px-2 py-0.5 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                    >
                      {isAwarenessActive ? (
                        <>
                          <Pause className="w-2.5 h-2.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-2.5 h-2.5" />
                          Run
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAspectTab('awareness')}
                    className={`px-2 py-0.5 border rounded-[var(--radius-control)] text-[10px] font-mono cursor-pointer transition-colors ${
                      aspectTab === 'awareness'
                        ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Monitor
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <svg
                  viewBox="0 0 136 28"
                  className="w-[136px] h-[28px] shrink-0 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]"
                  aria-label="Dual-trace input vs transformed awareness signal waveform"
                >
                  <line x1="0" y1="14" x2="136" y2="14" stroke={skin.canvas.grid} strokeWidth="0.6" strokeDasharray="2 2" />
                  {inPath && (
                    <path
                      d={inPath}
                      fill="none"
                      stroke={accentHex}
                      strokeWidth="1.2"
                      strokeDasharray="2.5 1.5"
                      strokeOpacity="0.85"
                    />
                  )}
                  {outPath && (
                    <path
                      d={outPath}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="1.6"
                    />
                  )}
                </svg>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[10px]">
                    <span className="text-[var(--text-secondary)] truncate">
                      <button
                        type="button"
                        onClick={() => inspectRelNode('behaviors', awarenessState.autonomousBehWord)}
                        className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                      >
                        Beh[{awarenessState.autonomousBehWord}]
                      </button>
                      {' × '}
                      <button
                        type="button"
                        onClick={() => inspectRelNode('definitional', awarenessState.autonomousDefWord)}
                        className="text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        Def[{awarenessState.autonomousDefWord}]
                      </button>
                    </span>
                    <span className="text-[var(--tone-amber)] shrink-0">
                      Δ{awarenessState.signalGainDelta >= 0 ? '+' : ''}
                      {(awarenessState.signalGainDelta * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                    <span className="truncate text-[var(--text-muted)]">
                      Links{' '}
                      <span className="text-[var(--tone-fuchsia)]">
                        {awarenessState.formedConnections.length}
                      </span>
                      {awarenessState.cumulativeStats && (
                        <span className="text-[var(--text-secondary)]">
                          {' '}
                          (Σ{awarenessState.cumulativeStats.totalRealizations})
                        </span>
                      )}
                      {realizedNodalEdges.length > 0 && (
                        <>
                          {' · '}Nodal{' '}
                          <span className="text-[var(--tone-fuchsia)]">+{realizedNodalEdges.length}</span>
                        </>
                      )}
                      {(totalCrossMeshCount ?? crossMeshConnections.length) > 0 && (
                        <>
                          {' · '}Cross{' '}
                          <span className="text-[var(--accent-text)]">
                            +{totalCrossMeshCount ?? crossMeshConnections.length}
                          </span>
                        </>
                      )}
                      {(totalConnectionInsightsCount ?? connectionInsights.length) > 0 && (
                        <>
                          {' · '}Insights{' '}
                          <span className="text-[var(--tone-amber)]">
                            {totalConnectionInsightsCount ?? connectionInsights.length}
                          </span>
                        </>
                      )}
                      {' · '}SA{' '}
                      <span className="text-[var(--tone-violet)]">
                        {awarenessState.cumulativeStats?.totalSelfAnalyses ??
                          awarenessState.selfAnalysisLog.length}
                      </span>
                      {' · '}Self-DAMP{' '}
                      <span className="text-[var(--tone-sky)]">
                        {(awarenessState.selfDampModel.selfAnchorCoherence * 100).toFixed(0)}%
                      </span>
                    </span>
                    <span className="shrink-0">
                      Coh{' '}
                      <span className="text-[var(--tone-emerald)]">
                        {(awarenessState.coherenceIndex * 100).toFixed(0)}%
                      </span>
                      {' · '}Indep{' '}
                      <span className="text-[var(--accent-text)]">
                        {(awarenessState.independenceRatio * 100).toFixed(0)}%
                      </span>
                    </span>
                  </div>
                </div>
              </div>
              {awarenessState.latestRealization && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)] font-mono text-[10px]">
                  <span className="text-[var(--text-secondary)] truncate">
                    Realized #{awarenessState.latestRealization.tick}:{' '}
                    <button
                      type="button"
                      onClick={() =>
                        inspectRelNode(
                          awarenessState.latestRealization!.sourceMesh,
                          awarenessState.latestRealization!.sourceWord
                        )
                      }
                      className="text-[var(--tone-fuchsia)] hover:underline cursor-pointer"
                    >
                      {awarenessState.latestRealization.sourceMesh}:
                      {awarenessState.latestRealization.sourceWord}
                    </button>
                    {' ↔ '}
                    <button
                      type="button"
                      onClick={() =>
                        inspectRelNode(
                          awarenessState.latestRealization!.targetMesh,
                          awarenessState.latestRealization!.targetWord
                        )
                      }
                      className="text-[var(--tone-amber)] hover:underline cursor-pointer"
                    >
                      {awarenessState.latestRealization.targetMesh}:
                      {awarenessState.latestRealization.targetWord}
                    </button>
                  </span>
                  <span className="text-[var(--text-muted)] shrink-0 tabular-nums">
                    {awarenessState.latestRealization.dimensions.length}D · mem #
                    {awarenessState.latestRealization.memoryOriginTick}
                  </span>
                </div>
              )}
            </div>
          );
        })()}

        {!activeEnactment && aspectTab !== 'awareness' ? (
          <div className="flex-1 p-6 flex flex-col justify-center text-center text-xs text-[var(--text-muted)] space-y-2">
            <div className="text-[var(--text-primary)] font-medium">No Response Selected</div>
            <p className="leading-relaxed">
              Send a message in the chat to inspect its full 5-mesh meaning consolidation, orchestration stages, structural inference, speech syntax, and identity audit here.
            </p>
          </div>
        ) : aspectTab === 'awareness' && awarenessState ? (
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {(() => {
              const hist = awarenessState.history;
              const w = 440;
              const h = 84;
              const buildPath = (getter: (s: (typeof hist)[number]) => number) =>
                hist
                  .map((pt, idx) => {
                    const x = hist.length <= 1 ? w : (idx / (hist.length - 1)) * w;
                    const y = h - 8 - Math.max(0, Math.min(1, getter(pt))) * (h - 16);
                    return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
              const inWave = buildPath((s) => s.inputPulse);
              const outWave = buildPath((s) => s.transformedAmplitude);
              const inspectMeshNode = (meshId: NexusMeshId, word: string) => {
                if (meshId === 'behaviors') onInspectBehaviorWord(word);
                else if (meshId === 'definitional') onInspectDefinitionalWord(word);
                else if (meshId === 'system') onInspectSystemWord(word);
                else if (meshId === 'identity') onInspectIdentityWord(word);
                else if (meshId === 'speech') onInspectSpeechWord(word);
                else if (meshId === 'damp') onInspectDampWord?.(word);
                else if (meshId === 'audio') onInspectAudioWord?.(word);
              };

              return (
                <>
                  {/* Section 1: Continuous Signal Oscilloscope & Posture */}
                  <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Activity className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                        <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                          Continuous Behavioral Monitor
                        </h3>
                      </div>
                      <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                        {((awarenessState.activeElapsedMs ?? 0) / 1000).toFixed(1)}s ·{' '}
                        {(awarenessState.realTimeRateHz ?? 25).toFixed(0)}Hz · Σ 
                        {awarenessState.cumulativeStats?.totalSignalCycles ?? awarenessState.tick}{' '}
                        · θ {((awarenessState.phaseRad * 180) / Math.PI).toFixed(0)}°
                      </span>
                    </div>


                    <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                      <svg
                        viewBox={`0 0 ${w} ${h}`}
                        className="w-full h-[84px] block"
                        aria-label="Continuous signal input and transformed waveform"
                      >
                        <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke={skin.canvas.grid} strokeWidth="0.7" strokeDasharray="3 3" />
                        <line x1="0" y1={h * 0.25} x2={w} y2={h * 0.25} stroke={skin.canvas.grid} strokeWidth="0.5" strokeOpacity="0.5" />
                        <line x1="0" y1={h * 0.75} x2={w} y2={h * 0.75} stroke={skin.canvas.grid} strokeWidth="0.5" strokeOpacity="0.5" />
                        {inWave && (
                          <path
                            d={inWave}
                            fill="none"
                            stroke={accentHex}
                            strokeWidth="1.4"
                            strokeDasharray="4 2.5"
                            strokeOpacity="0.85"
                          />
                        )}
                        {outWave && (
                          <path
                            d={outWave}
                            fill="none"
                            stroke="#F59E0B"
                            strokeWidth="2.0"
                          />
                        )}
                      </svg>
                      <div className="flex items-center justify-between gap-3 font-mono tabular-nums text-[10px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-1.5">
                        <span className="flex items-center gap-1.5">
                          <span className="w-3 border-t border-dashed inline-block" style={{ borderColor: accentHex }} />
                          Input Pulse {(awarenessState.inputPulse * 100).toFixed(1)}%
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-3 border-t-2 border-[#F59E0B] inline-block" />
                          Transformed {(awarenessState.transformedAmplitude * 100).toFixed(1)}%
                        </span>
                        <span className="text-[var(--tone-amber)]">
                          Net Δ{awarenessState.signalGainDelta >= 0 ? '+' : ''}
                          {(awarenessState.signalGainDelta * 100).toFixed(1)}%
                        </span>
                      </div>

                    <div className="text-[11px] text-[var(--text-primary)] leading-relaxed space-y-0.5">
                      {awarenessState.signalTransformSummary.split(' · ').map((seg, idx) => (
                        <div key={`sig-seg-${idx}`}>{seg}</div>
                      ))}
                    </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[10px]">
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Coherence</div>
                        <div className="text-sm font-semibold text-[var(--tone-emerald)]">
                          {(awarenessState.coherenceIndex * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Independence</div>
                        <div className="text-sm font-semibold text-[var(--accent-text)]">
                          {(awarenessState.independenceRatio * 100).toFixed(1)}%
                        </div>
                      </div>
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Context Sync</div>
                        <div className="text-sm font-semibold text-[var(--tone-amber)]">
                          {(awarenessState.contextHarmonicsAlignment * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: 6-Aspect Behavioral x Definitional Tensor Transform */}
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-amber)]">
                        6-Aspect Awareness Transform Tensor
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        Beh[{awarenessState.autonomousBehWord}] × Def[{awarenessState.autonomousDefWord}]
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {awarenessState.aspectTransforms.map((row) => {
                        const meta = ASPECT_META[row.aspect];
                        return (
                          <div
                            key={row.aspect}
                            className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[10px]">
                              <span style={{ color: readableColor(meta.color) }} className="font-semibold">
                                {meta.label}
                              </span>
                              <span className="text-[var(--text-secondary)]">
                                In {(row.inputValue * 100).toFixed(1)}% → Beh{' '}
                                {(row.behavioralPull * 100).toFixed(1)}% × Def{' '}
                                {(row.definitionalPull * 100).toFixed(1)}% →{' '}
                                <span className="text-[var(--text-primary)]">
                                  {(row.transformedValue * 100).toFixed(1)}%
                                </span>{' '}
                                <span
                                  className={
                                    row.delta >= 0 ? 'text-[var(--tone-emerald)]' : 'text-[var(--tone-rose)]'
                                  }
                                >
                                  ({row.delta >= 0 ? '+' : ''}
                                  {(row.delta * 100).toFixed(1)}%)
                                </span>
                              </span>
                            </div>
                            <div className="h-1 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden flex">
                              <div
                                className="h-full"
                                style={{
                                  width: `${Math.min(100, row.transformedValue * 300)}%`,
                                  backgroundColor: meta.color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: Cross-Mesh Relative Awareness & Active Procedural Methods */}
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                        Relative Mesh Awareness &amp; Programmatic Methods
                      </h3>
                      <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                        {PROCEDURAL_METHODS_REGISTRY.length} methods represented
                      </span>
                    </div>

                    <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0">
                        <div className="font-mono text-[var(--accent-text)] truncate">
                          Executing: {awarenessState.activeMethod.methodName}()
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {awarenessState.activeMethod.summary}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          inspectMeshNode(
                            awarenessState.activeMethod.meshId,
                            awarenessState.activeMethod.nodeWord
                          )
                        }
                        className="theme-btn-secondary px-2 py-0.5 font-mono text-[10px] text-[var(--accent-text)] shrink-0 cursor-pointer"
                      >
                        {awarenessState.activeMethod.meshId}:{awarenessState.activeMethod.nodeWord}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {awarenessState.meshRelativities.map((rel) => (
                        <div
                          key={rel.meshId}
                          className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[var(--text-primary)] font-semibold">{rel.meshLabel}</span>
                              <button
                                type="button"
                                onClick={() => inspectMeshNode(rel.meshId, rel.activeNode)}
                                className="text-[var(--accent-text)] hover:underline cursor-pointer"
                              >
                                {rel.activeNode}
                              </button>
                              <span className="text-[var(--text-muted)] truncate">
                                · {rel.activeMethod}()
                              </span>
                            </div>
                            <span className="text-[var(--tone-amber)] tabular-nums shrink-0">
                              {(rel.relativityScore * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="h-1 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--accent)]"
                              style={{ width: `${Math.round(rel.relativityScore * 100)}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-[var(--text-muted)]">{rel.couplingSummary}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 4: Independent 12-D Harmonic State Footprint */}
                  <div className="p-4 space-y-2 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-violet)]">
                        Independent Internal Harmonic State (12-D)
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {awarenessState.postureLabel}
                      </span>
                    </div>
                      <div className="grid grid-cols-12 gap-1 items-end h-12 p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                      {awarenessState.internalHarmonics.slice(0, 12).map((val, idx) => {
                        const pct = Math.min(100, Math.max(8, Math.round(Math.abs(val) * 180)));
                        return (
                          <div
                            key={idx}
                            title={`H${idx + 1}: ${val.toFixed(3)}`}
                            className={`rounded-[var(--radius-control)] ${
                              val >= 0 ? 'bg-[var(--accent)]' : 'bg-[var(--tone-amber)]'
                            }`}
                            style={{ height: `${pct}%` }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 5: Experiential Memory, All-Mesh Nodal, Cross-Mesh & Connection Insights */}
                  <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-fuchsia)]">
                        Realizations, Cross-Mesh &amp; Insights
                      </h3>
                      <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                        Σ{awarenessState.cumulativeStats?.totalMemoryTraces ?? awarenessState.memoryBank.length} mem ·{' '}
                        {awarenessState.formedConnections.length} active (Σ
                        {awarenessState.cumulativeStats?.totalRealizations ?? awarenessState.formedConnections.length})
                        {realizedNodalEdges.length > 0 && (
                          <span className="text-[var(--tone-fuchsia)] ml-1">
                            · +{realizedNodalEdges.length} nodal
                          </span>
                        )}
                        {(totalCrossMeshCount ?? crossMeshConnections.length) > 0 && (
                          <span className="text-[var(--accent-text)] ml-1">
                            · +{totalCrossMeshCount ?? crossMeshConnections.length} cross
                          </span>
                        )}
                        {(totalConnectionInsightsCount ?? connectionInsights.length) > 0 && (
                          <span className="text-[var(--tone-amber)] ml-1">
                            · {totalConnectionInsightsCount ?? connectionInsights.length} insights
                          </span>
                        )}
                      </span>
                    </div>

                    {realizedNodalEdges.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        {(['system', 'behaviors', 'definitional', 'identity', 'speech', 'damp', 'audio'] as NexusMeshId[]).map(
                          (mId) => {
                            const count = realizedNodalEdges.filter((s) => s.meshId === mId).length;
                            if (count === 0) return null;
                            const sample = realizedNodalEdges.find((s) => s.meshId === mId);
                            return (
                              <button
                                key={mId}
                                type="button"
                                onClick={() => sample && inspectMeshNode(mId, sample.sourceWord)}
                                className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--bg-canvas)] border border-[var(--tone-fuchsia-border)] hover:border-[var(--tone-fuchsia)] text-[var(--tone-fuchsia)] cursor-pointer"
                                title={sample ? `Inspect ${mId}:${sample.sourceWord} → ${sample.targetWord}` : undefined}
                              >
                                {mId} +{count}
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}

                    {crossMeshConnections.length > 0 && (
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--accent-border)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[var(--accent-text)] uppercase tracking-wider">
                            Active Cross-Mesh Bridges
                          </span>
                          <span className="text-[var(--text-secondary)] tabular-nums">
                            {crossMeshConnections.length} recent · Σ{totalCrossMeshCount ?? crossMeshConnections.length}
                          </span>
                        </div>
                        <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                          {[...crossMeshConnections]
                            .reverse()
                            .slice(0, 6)
                            .map((cm) => (
                              <div
                                key={cm.id}
                                className="px-2 py-1 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                                  <span className="truncate">
                                    <button
                                      type="button"
                                      onClick={() => inspectMeshNode(cm.sourceMesh, cm.sourceWord)}
                                      className="text-[var(--accent-text)] hover:underline cursor-pointer"
                                    >
                                      {cm.sourceMesh}:{cm.sourceWord}
                                    </button>
                                    <span className="text-[var(--text-muted)] mx-1">↔</span>
                                    <button
                                      type="button"
                                      onClick={() => inspectMeshNode(cm.targetMesh, cm.targetWord)}
                                      className="text-[var(--tone-fuchsia)] hover:underline cursor-pointer"
                                    >
                                      {cm.targetMesh}:{cm.targetWord}
                                    </button>
                                  </span>
                                  <span
                                    className={`text-[9px] uppercase shrink-0 ${
                                      cm.origin === 'reasoning' ? 'text-[var(--tone-emerald)]' : 'text-[var(--tone-amber)]'
                                    }`}
                                  >
                                    {cm.origin}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                  {cm.relationMechanism} · {cm.insightDetail}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {connectionInsights.length > 0 && (
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--tone-amber-border)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[var(--tone-amber)] uppercase tracking-wider">
                            Connection Insights (Every Formed Link)
                          </span>
                          <span className="text-[var(--text-secondary)] tabular-nums">
                            Σ{totalConnectionInsightsCount ?? connectionInsights.length}
                          </span>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                          {[...connectionInsights]
                            .reverse()
                            .slice(0, 8)
                            .map((ins) => (
                              <div
                                key={ins.id}
                                className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                                  <span className="text-[var(--text-primary)] truncate font-medium">
                                    {ins.headline}
                                  </span>
                                  <span
                                    className={`text-[9px] uppercase px-1 py-0.5 rounded-[var(--radius-control)] shrink-0 ${
                                      ins.origin === 'reasoning'
                                        ? 'bg-[var(--tone-emerald-soft)] text-[var(--tone-emerald)]'
                                        : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                    }`}
                                  >
                                    {ins.origin} · {ins.scope === 'cross_mesh' ? 'cross' : 'nodal'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                                  {ins.meaningInsight}
                                </p>
                                <div className="text-[10px] text-[var(--text-secondary)] leading-snug">
                                  {ins.structuralImpact} {ins.behavioralShift}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {awarenessState.formedConnections.length === 0 ? (
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        Accumulating autonomous memory traces across active ticks to form initial multidimensional realization bridges.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {[...awarenessState.formedConnections]
                          .reverse()
                          .slice(0, 6)
                          .map((conn: FormedRealizationConnection) => {
                            const canCommitDef =
                              Boolean(onCommitRealizedConnection) &&
                              conn.sourceMesh === 'definitional' &&
                              conn.targetMesh === 'definitional' &&
                              Boolean(targetModel.wordMap[conn.sourceWord]) &&
                              Boolean(targetModel.wordMap[conn.targetWord]);
                            const alreadyDefined =
                              canCommitDef &&
                              new RegExp(`\\b${conn.targetWord}\\b`, 'i').test(
                                targetModel.wordMap[conn.sourceWord]?.definition ?? ''
                              );

                            return (
                              <div
                                key={conn.id}
                                className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                                    <button
                                      type="button"
                                      onClick={() => inspectMeshNode(conn.sourceMesh, conn.sourceWord)}
                                      className="text-[var(--tone-fuchsia)] hover:underline cursor-pointer"
                                    >
                                      {conn.sourceMesh}:{conn.sourceWord}
                                    </button>
                                    <span className="text-[var(--text-muted)]">↔</span>
                                    <button
                                      type="button"
                                      onClick={() => inspectMeshNode(conn.targetMesh, conn.targetWord)}
                                      className="text-[var(--tone-amber)] hover:underline cursor-pointer"
                                    >
                                      {conn.targetMesh}:{conn.targetWord}
                                    </button>
                                  </div>
                                  <span className="text-[var(--text-secondary)] tabular-nums shrink-0">
                                    {conn.origin === 'reasoning' ? 'Reason ' : ''}#{conn.tick} ← mem #{conn.memoryOriginTick}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                                  <span className="text-[var(--text-secondary)]">
                                    <span style={{ color: readableColor(ASPECT_META[conn.sourceAspect].color) }}>
                                      {conn.sourceAspect}
                                    </span>
                                    {' → '}
                                    <span style={{ color: readableColor(ASPECT_META[conn.targetAspect].color) }}>
                                      {conn.targetAspect}
                                    </span>
                                    {' · '}
                                    <span className="text-[var(--accent-text)]">
                                      {PRIMITIVE_META[conn.primitiveId]?.label ?? conn.primitiveId}
                                    </span>
                                  </span>
                                  <span className="text-[var(--tone-emerald)] tabular-nums">
                                    Res {(conn.resonanceScore * 100).toFixed(0)}% · Span{' '}
                                    {(conn.dimensionalSpanScore * 100).toFixed(0)}%
                                  </span>
                                </div>

                                <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                                  {conn.realizationReason}
                                </p>

                                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
                                  <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                                    Dims: {conn.dimensions.join(' · ')}
                                  </span>
                                  {canCommitDef && (
                                    <button
                                      type="button"
                                      disabled={alreadyDefined}
                                      onClick={() =>
                                        onCommitRealizedConnection?.(conn.sourceWord, conn.targetWord)
                                      }
                                      className={`px-2 py-0.5 border rounded-[var(--radius-control)] font-mono text-[10px] shrink-0 transition-colors ${
                                        alreadyDefined
                                          ? 'border-[var(--tone-emerald-border)] text-[var(--tone-emerald)] bg-[var(--tone-emerald-soft)] cursor-default'
                                          : 'border-[var(--tone-fuchsia-border)] text-[var(--tone-fuchsia)] hover:bg-[var(--tone-fuchsia-soft)] cursor-pointer'
                                      }`}
                                    >
                                      {alreadyDefined ? 'In Nodal Mesh' : 'Commit to Lexicon'}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Section 6: Self-DAMP Model (Self & Multidimensional Connections) */}
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-sky)]">
                        Self-DAMP Model (Self &amp; Multidimensional DAG)
                      </h3>
                      <span className="font-mono tabular-nums text-[10px] text-[var(--tone-emerald)]">
                        {awarenessState.selfDampModel.dagValidated ? 'Acyclic DAG · 0 cycles' : 'Checking'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {awarenessState.selfDampModel.selfModelNarrative}
                    </p>

                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[10px]">
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Self Anchor</div>
                        <div className="text-sm font-semibold text-[var(--tone-sky)]">
                          {(awarenessState.selfDampModel.selfAnchorCoherence * 100).toFixed(0)}%
                        </div>
                      </div>
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Dim Richness</div>
                        <div className="text-sm font-semibold text-[var(--tone-fuchsia)]">
                          {(awarenessState.selfDampModel.multidimensionalRichness * 100).toFixed(0)}%
                        </div>
                      </div>
                      <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                        <div className="text-[var(--text-muted)]">Mod Gain</div>
                        <div className="text-sm font-semibold text-[var(--tone-amber)]">
                          {awarenessState.selfDampModel.modulationGain >= 0 ? '+' : ''}
                          {(awarenessState.selfDampModel.modulationGain * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    {/* Dimension Distribution */}
                    <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                      <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                        Multidimensional Connection Coverage
                      </div>
                      <div className="grid grid-cols-5 gap-1.5 font-mono tabular-nums text-[10px]">
                        {(
                          [
                            ['aspect', 'Aspect'],
                            ['primitive', 'Primitive'],
                            ['harmonic', 'Harmonic'],
                            ['memory_depth', 'Memory'],
                            ['cross_mesh', 'Cross-Mesh'],
                          ] as Array<[RealizationDimensionTag, string]>
                        ).map(([dimKey, label]) => (
                          <div
                            key={dimKey}
                            className="p-1.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] text-center"
                          >
                            <div className="text-[9px] text-[var(--text-muted)] truncate">{label}</div>
                            <div className="text-[var(--accent-text)] font-semibold">
                              {awarenessState.selfDampModel.dimensionCounts[dimKey] ?? 0}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Topological Self-DAMP Strata (Rank 0 -> Rank 5) */}
                    <div className="space-y-1.5">
                      {awarenessState.selfDampModel.strata.map((stratum) => (
                        <div
                          key={stratum.id}
                          className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                            <span className="text-[var(--text-primary)] font-semibold">
                              R{stratum.rank} · {stratum.label}{' '}
                              <span className="text-[var(--tone-sky)]">[{stratum.focusConcept}]</span>
                            </span>
                            <span className="text-[var(--tone-amber)] tabular-nums shrink-0">
                              Coh {(stratum.coherence * 100).toFixed(0)}% · Bound{' '}
                              {(stratum.boundaryIntegrity * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">{stratum.summary}</div>
                        </div>
                      ))}
                    </div>

                    {activeEnactment?.awarenessImpact && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-fuchsia-border)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--tone-fuchsia)]">
                          <span className="uppercase tracking-wider">
                            Live Causal Effect on Active Turn
                          </span>
                          <span className="text-[var(--tone-amber)] tabular-nums">
                            {activeEnactment.awarenessImpact.traversedRealizedEdges.length}{' '}
                            traversed
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                          {activeEnactment.awarenessImpact.cognitiveEffectSummary}
                        </p>
                        <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                          {activeEnactment.awarenessImpact.behavioralEffectSummary}
                        </p>
                        <p className="text-[11px] text-[var(--tone-emerald)] leading-snug">
                          {activeEnactment.awarenessImpact.answerEffectSummary}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Section 7: Last Learned Knowledge, Accumulated Disposition & Self-Analysis Accumulation */}
                  <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                        Learned Knowledge &amp; Accumulated Disposition
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--accent-text)]">
                        {awarenessState.disposition.epistemicPosture}
                      </span>
                    </div>

                    {awarenessState.latestLearned && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-emerald-border)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="uppercase tracking-wider text-[var(--tone-emerald)]">
                            Last Thing Learned ({awarenessState.latestLearned.sourceType === 'chat_interaction' ? 'Chat' : 'Realization'})
                          </span>
                          <span className="text-[var(--tone-amber)] tabular-nums">
                            Next Beh: {awarenessState.latestLearned.recommendedBehaviorWord} · ×
                            {awarenessState.latestLearned.reinforcementCount}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                          {awarenessState.latestLearned.learnedSummary}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[var(--text-secondary)]">
                          <span>Concepts:</span>
                          {awarenessState.latestLearned.coreConcepts.map((c) => (
                            <span
                              key={c}
                              className="px-1.5 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] text-[var(--accent-text)]"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {awarenessState.disposition.dispositionNarrative}
                    </p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-secondary)]">
                        <span>Accumulated Behavior Weights</span>
                        <span className="text-[var(--tone-violet)] tabular-nums">
                          Σ{awarenessState.cumulativeStats?.totalLearnedInsights ?? awarenessState.disposition.knowledgeCount} learned ·{' '}
                          Σ{awarenessState.cumulativeStats?.totalSelfAnalyses ?? awarenessState.disposition.selfAnalysisCount} self-analyses · Score{' '}
                          {(awarenessState.disposition.cumulativeSelfAnalysisScore * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="space-y-1">
                        {awarenessState.disposition.preferredBehaviorOperators.slice(0, 4).map((op) => (
                          <div
                            key={op.word}
                            className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                              <button
                                type="button"
                                onClick={() => inspectMeshNode('behaviors', op.word)}
                                className="text-[var(--accent-text)] font-semibold hover:underline cursor-pointer"
                              >
                                {op.word}
                              </button>
                              <span className="text-[var(--tone-amber)] tabular-nums">
                                wt {op.weight.toFixed(2)}
                              </span>
                            </div>
                            <div className="text-[10px] text-[var(--text-secondary)]">{op.reason}</div>
                          </div>
                        ))}
                      </div>
                      {awarenessState.disposition.suppressedBehaviorOperators.length > 0 && (
                        <div className="text-[10px] font-mono text-[var(--tone-rose)]">
                          Pruned/Damped by Self-Analysis:{' '}
                          {awarenessState.disposition.suppressedBehaviorOperators.join(', ')}
                        </div>
                      )}
                    </div>

                    {/* Self-Analysis Accumulation Trace */}
                    <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-[var(--tone-amber)] font-semibold">
                          Self-Analysis Accumulation
                        </span>
                        <span className="text-[var(--text-secondary)] tabular-nums">
                          Δscore{' '}
                          {awarenessState.disposition.selfCorrectionDelta >= 0 ? '+' : ''}
                          {(awarenessState.disposition.selfCorrectionDelta * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {[...awarenessState.selfAnalysisLog]
                          .reverse()
                          .slice(0, 4)
                          .map((sa) => (
                            <div
                              key={sa.id}
                              className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                                <span className="text-[var(--text-primary)]">
                                  #{sa.tick} · Beh[{sa.evaluatedBehaviorWord}] →{' '}
                                  <span className="text-[var(--accent-text)]">{sa.recommendedNextBehavior}</span>
                                </span>
                                <span
                                  className={`uppercase px-1.5 py-0.5 rounded-[var(--radius-control)] text-[9px] ${
                                    sa.behavioralAdjustment === 'amplify'
                                      ? 'bg-[var(--tone-emerald-soft)] text-[var(--tone-emerald)]'
                                      : sa.behavioralAdjustment === 'pivot'
                                      ? 'bg-[var(--tone-amber-soft)] text-[var(--tone-amber)]'
                                      : sa.behavioralAdjustment === 'prune'
                                      ? 'bg-[var(--tone-rose-soft)] text-[var(--tone-rose)]'
                                      : 'bg-[var(--tone-sky-soft)] text-[var(--tone-sky)]'
                                  }`}
                                >
                                  {sa.behavioralAdjustment}
                                </span>
                              </div>
                              <div className="text-[10px] text-[var(--text-secondary)] leading-snug">
                                {sa.finding}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {/* TAB 1: Meaning, Grounding & Enacted Pathways */}
            {aspectTab === 'meaning' && (
              <>
                <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                      Higher-Level Meaning Consolidation
                    </h3>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] text-right">
                      {activeEnactment.meaningConsolidation.conceptualPattern}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                    {renderClickableTargetText(
                      activeEnactment.meaningConsolidation.headline,
                      activeEnactment.parse.anchoredDefinitionalWords
                    )}
                  </p>
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                    {renderClickableTargetText(
                      activeEnactment.meaningConsolidation.synthesis,
                      activeEnactment.parse.anchoredDefinitionalWords
                    )}
                  </p>
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[var(--accent-text)]">Role & Field Dynamics</span>
                      {activeEnactment.dampProfile?.relevance.isRelevant &&
                        activeEnactment.dampProfile.relevance.appliedToOutputs.includes(
                          'meaning'
                        ) && (
                          <span className="text-[var(--tone-sky)]">
                            DAMP-modulated ({activeEnactment.dampProfile.relevance.recommendedConnective})
                          </span>
                        )}
                    </div>
                    <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {renderClickableTargetText(
                        activeEnactment.meaningConsolidation.roleDynamics,
                        activeEnactment.parse.anchoredDefinitionalWords
                      )}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {activeEnactment.meaningConsolidation.pillars.map((pillar, idx) => (
                      <div
                        key={`${pillar.label}-${idx}`}
                        className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                          {pillar.label}
                        </div>
                        <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                          {renderClickableTargetText(
                            pillar.summary,
                            activeEnactment.parse.anchoredDefinitionalWords
                          )}
                        </p>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {pillar.structuralBasis}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {activeEnactment.meaningConsolidation.aspectMeaningProfile
                  .contextualAspectMeanings.length > 0 && (
                  <div className="p-4 space-y-3 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                        Relational Aspect Meanings &amp; Cross-Aspect Relativity
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {
                          activeEnactment.meaningConsolidation.aspectMeaningProfile
                            .contextualAspectMeanings.length
                        }{' '}
                        aspects ·{' '}
                        {
                          activeEnactment.meaningConsolidation.aspectMeaningProfile
                            .crossAspectRelations.length
                        }{' '}
                        cross-links
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {renderClickableTargetText(
                        activeEnactment.meaningConsolidation.aspectMeaningProfile
                          .unifiedAspectMeaningNarrative,
                        activeEnactment.parse.anchoredDefinitionalWords
                      )}
                    </p>

                    <div className="space-y-2">
                      {activeEnactment.meaningConsolidation.aspectMeaningProfile.contextualAspectMeanings.map(
                        (am) => {
                          const meta = ASPECT_META[am.aspect];
                          const aspectColor = readableColor(meta.color);
                          return (
                            <div
                              key={am.aspect}
                              className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="font-mono text-[11px] font-semibold"
                                  style={{ color: aspectColor }}
                                >
                                  {am.aspectLabel}
                                </span>
                                <span className="font-mono tabular-nums text-[10px] text-[var(--tone-amber)]">
                                  {(am.weight * 100).toFixed(0)}% salience
                                </span>
                              </div>
                              <div className="text-[10px] text-[var(--text-muted)] leading-snug">
                                {am.intrinsicMeaning}
                              </div>
                              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                                {renderClickableTargetText(
                                  am.contextualMeaning,
                                  activeEnactment.parse.anchoredDefinitionalWords
                                )}
                              </p>
                              <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                                <span className="font-mono text-[10px] text-[var(--accent-text)] mr-1">
                                  Relates to Understanding:
                                </span>
                                {renderClickableTargetText(
                                  am.relatesToUnderstanding,
                                  activeEnactment.parse.anchoredDefinitionalWords
                                )}
                              </p>
                              {am.witnessEdges.length > 0 && (
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 border-t border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-secondary)]">
                                  <span className="text-[var(--text-muted)]">Witnesses:</span>
                                  {am.witnessEdges.map((edge, eIdx) => (
                                    <span
                                      key={`${edge.source}-${edge.target}-${eIdx}`}
                                      className="inline-flex items-center gap-1"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => onInspectDefinitionalWord(edge.source)}
                                        className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                      >
                                        {edge.source}
                                      </button>
                                      <span style={{ color: aspectColor }}>→</span>
                                      <button
                                        type="button"
                                        onClick={() => onInspectDefinitionalWord(edge.target)}
                                        className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                      >
                                        {edge.target}
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>

                    {activeEnactment.meaningConsolidation.aspectMeaningProfile
                      .crossAspectRelations.length > 0 && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                        <div className="font-mono text-[10px] text-[var(--tone-amber)]">
                          Cross-Aspect Meaning Relativity
                        </div>
                        <div className="space-y-2">
                          {activeEnactment.meaningConsolidation.aspectMeaningProfile.crossAspectRelations.map(
                            (rel) => (
                              <div
                                key={`${rel.fromAspect}->${rel.toAspect}`}
                                className="pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                                    <span
                                      style={{
                                        color: readableColor(ASPECT_META[rel.fromAspect].color),
                                      }}
                                    >
                                      {rel.fromAspect}
                                    </span>
                                    <span className="text-[var(--text-muted)]">→</span>
                                    <span
                                      style={{
                                        color: readableColor(ASPECT_META[rel.toAspect].color),
                                      }}
                                    >
                                      {rel.toAspect}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onInspectBehaviorWord(rel.governingBehavior)
                                      }
                                      className="text-[var(--accent-text)] hover:underline cursor-pointer"
                                    >
                                      [{rel.governingBehavior}]
                                    </button>
                                  </div>
                                  <span className="tabular-nums text-[var(--text-secondary)] shrink-0">
                                    {(rel.strength * 100).toFixed(0)}%
                                  </span>
                                </div>
                                <div className="text-[10px] text-[var(--text-muted)]">
                                  {rel.relationalDynamicLabel}
                                </div>
                                <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                                  {renderClickableTargetText(
                                    rel.mutualMeaningSynthesis,
                                    activeEnactment.parse.anchoredDefinitionalWords
                                  )}
                                </p>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeEnactment.structuralInference.scopedMechanisms.length > 0 && (
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                        In-Scope Mechanisms & Exponential Field
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {activeEnactment.structuralInference.scopedMechanisms.length} mechs ·{' '}
                        {activeEnactment.structuralInference.exponentialFactors.length} factors
                      </span>
                    </div>
                    <div className="space-y-2">
                      {activeEnactment.structuralInference.scopedMechanisms
                        .slice(0, 4)
                        .map((mech) => (
                          <div
                            key={mech.word}
                            className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(mech.word)}
                                  className="text-xs font-semibold hover:underline cursor-pointer"
                                  style={{ color: readableColor(POS_META[mech.pos].color) }}
                                >
                                  {mech.word}
                                </button>
                                <span className="text-[10px] font-mono text-[var(--text-secondary)]">
                                  ({mech.roleLabel})
                                </span>
                              </div>
                              <span className="font-mono text-[10px] text-[var(--tone-amber)] tabular-nums">
                                k={mech.peakOrder}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                              {renderClickableTargetText(
                                mech.inScopeMechanics,
                                activeEnactment.parse.anchoredDefinitionalWords
                              )}
                            </p>
                            {mech.ablationImpact && (
                              <p className="text-[10px] text-[var(--tone-rose)] leading-snug">
                                {renderClickableTargetText(
                                  mech.ablationImpact,
                                  activeEnactment.parse.anchoredDefinitionalWords
                                )}
                              </p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Target Mesh Grounding
                    </h3>
                    <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                      {activeEnactment.parse.anchoredDefinitionalWords.length} anchors
                    </span>
                  </div>
                  {activeEnactment.parse.ablatedDefinitionalWords.length > 0 && (
                    <div className="text-[11px] font-mono text-[var(--tone-rose)]">
                      Privative / Ablated: {activeEnactment.parse.ablatedDefinitionalWords.join(', ')}
                    </div>
                  )}
                  {activeEnactment.parse.groundings.length > 0 ? (
                    <div className="space-y-1.5">
                      {activeEnactment.parse.groundings.map((g, idx) => (
                        <div
                          key={`${g.sourceTerm}-${idx}`}
                          className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 truncate">
                            <span className="text-[var(--text-primary)] font-medium">{g.sourceTerm}</span>
                            <span className="text-[var(--text-muted)] mx-1.5">→</span>
                            {g.targets.map((t, tIdx) => (
                              <React.Fragment key={t.word}>
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(t.word)}
                                  className="hover:underline font-medium cursor-pointer"
                                  style={{ color: readableColor(POS_META[t.pos].color) }}
                                >
                                  {t.word}
                                </button>
                                {tIdx < g.targets.length - 1 && (
                                  <span className="text-[var(--text-muted)]">, </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                          <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                            {g.method} · {(g.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      No content tokens matched; enacted structural default anchors.
                    </p>
                  )}
                </div>

                <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    Enacted Target Mesh Pathways & Hubs
                  </h3>
                  {activeEnactment.enactedPaths.length > 0 ? (
                    <div className="space-y-2">
                      {activeEnactment.enactedPaths.map((p, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-secondary)]">
                            <span>
                              {p.from} → {p.to}
                            </span>
                            <span className="tabular-nums text-[var(--tone-amber)]">
                              score {p.steeredScore.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-xs">
                            {p.nodes.map((node, nIdx) => (
                              <React.Fragment key={`${node}-${nIdx}`}>
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(node)}
                                  className="font-medium hover:underline cursor-pointer"
                                  style={{
                                    color: readableColor(
                                      POS_META[targetModel.wordMap[node]?.pos ?? 'noun'].color
                                    ),
                                  }}
                                >
                                  {node}
                                </button>
                                {nIdx < p.aspects.length && (
                                  <span
                                    className="font-mono text-[10px] px-1"
                                    style={{
                                      color: readableColor(ASPECT_META[p.aspects[nIdx]].color),
                                    }}
                                  >
                                    [{p.aspects[nIdx]}]→
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      Single-concept grounding enacted directly from target definition and hubs.
                    </p>
                  )}

                  {activeEnactment.sharedHubs.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-1.5">
                        Converging Target Hubs
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {activeEnactment.sharedHubs.map((hub) => (
                          <button
                            key={hub.word}
                            type="button"
                            onClick={() => onInspectDefinitionalWord(hub.word)}
                            className="font-medium hover:underline cursor-pointer"
                            style={{ color: readableColor(POS_META[hub.pos].color) }}
                          >
                            {hub.word}{' '}
                            <span className="font-mono text-[10px] text-[var(--text-muted)]">
                              {hub.combinedWeight.toFixed(2)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeEnactment.returnCycle.length >= 2 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-secondary)] mb-1">
                        Focal Circular Return Cycle
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
                        {activeEnactment.returnCycle.map((w, i) => (
                          <React.Fragment key={`${w}-${i}`}>
                            <button
                              type="button"
                              onClick={() => onInspectDefinitionalWord(w)}
                              className="text-[var(--tone-sky)] hover:underline cursor-pointer"
                            >
                              {w}
                            </button>
                            {i < activeEnactment.returnCycle.length - 1 && (
                              <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeEnactment.oppositions.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Definitional Polarity / Oppositions
                      </div>
                      {activeEnactment.oppositions.map((opp, idx) => (
                        <div
                          key={`${opp.word}-${opp.negatedTarget}-${idx}`}
                          className="text-[11px] font-mono text-[var(--tone-rose)]"
                        >
                          {opp.word} ⊥ {opp.negatedTarget}{' '}
                          <span className="text-[var(--text-muted)]">({opp.context})</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: System Nexus Orchestration, Cross-Mesh Bridges & Propagation */}
            {aspectTab === 'orchestration' && (
              <>
                {activeEnactment.orchestration && (
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                        System Nexus Orchestration & Delegation
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">6-mesh DAG</span>
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-primary)] leading-snug">
                      {activeEnactment.orchestration.orchestrationSummary}
                    </div>

                    <div className="space-y-1.5">
                      {activeEnactment.orchestration.stages.map((st) => {
                        const stageColor =
                          st.meshId === 'system'
                            ? accentHex
                            : st.meshId === 'behaviors'
                            ? '#F59E0B'
                            : st.meshId === 'definitional'
                            ? '#10B981'
                            : st.meshId === 'identity'
                            ? '#FB7185'
                            : st.meshId === 'speech'
                            ? '#A78BFA'
                            : st.meshId === 'audio'
                            ? '#2DD4BF'
                            : '#38BDF8';
                        return (
                          <div
                            key={st.meshId}
                            className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() =>
                                  handleJumpStage(
                                    st.meshId,
                                    st.delegatedFocusNode,
                                    activeEnactment.parse.rawQuestion
                                  )
                                }
                                className="font-semibold hover:underline cursor-pointer text-left truncate"
                                style={{ color: readableColor(stageColor) }}
                              >
                                {st.stage}. {st.meshLabel} → {st.delegatedFocusNode}
                              </button>
                              <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                                {st.metricsSummary}
                              </span>
                            </div>
                            <p className="text-[10px] text-[var(--text-primary)] leading-snug">
                              {st.delegationDirective}
                            </p>
                            {st.delegatedNodes.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                                <span>Nodes:</span>
                                {st.delegatedNodes.map((dn) => (
                                  <button
                                    key={dn}
                                    type="button"
                                    onClick={() =>
                                      handleJumpStage(
                                        st.meshId,
                                        dn,
                                        activeEnactment.parse.rawQuestion
                                      )
                                    }
                                    className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                  >
                                    {dn}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                      <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                        Cross-Mesh Bridges ({activeEnactment.orchestration.bridges.length} active)
                      </div>
                      {activeEnactment.orchestration.bridges.map((br, idx) => (
                        <div
                          key={`${br.fromMesh}-${br.toMesh}-${idx}`}
                          className="text-[10px] space-y-0.5 pb-1 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)]"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono">
                            <div className="flex items-center gap-1 min-w-0 truncate text-[var(--text-primary)]">
                              <button
                                type="button"
                                onClick={() =>
                                  handleJumpStage(
                                    br.fromMesh,
                                    br.fromNode,
                                    activeEnactment.parse.rawQuestion
                                  )
                                }
                                className="hover:text-[var(--accent-text)] hover:underline cursor-pointer truncate"
                              >
                                {br.fromMesh}[{br.fromNode}]
                              </button>
                              <span className="text-[var(--text-muted)]">→</span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleJumpStage(
                                    br.toMesh,
                                    br.toNode,
                                    activeEnactment.parse.rawQuestion
                                  )
                                }
                                className="hover:text-[var(--accent-text)] hover:underline cursor-pointer truncate"
                              >
                                {br.toMesh}[{br.toNode}]
                              </button>
                            </div>
                            <span className="tabular-nums text-[var(--tone-amber)] shrink-0">
                              w={br.weight.toFixed(3)}
                            </span>
                          </div>
                          <div className="text-[var(--text-secondary)] leading-snug">{br.mechanism}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeEnactment.dualHubReasoning && (
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                        System + Behaviors Dual-Hub Rational Reasoning
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {activeEnactment.dualHubReasoning.systemHubFocus} ↔{' '}
                        {activeEnactment.dualHubReasoning.behaviorsHubFocus}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                      {activeEnactment.dualHubReasoning.coordinationSummary}
                    </p>
                    <div className="space-y-1.5">
                      {activeEnactment.dualHubReasoning.algorithms.slice(0, 4).map((alg) => (
                        <div
                          key={alg.id}
                          className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1 text-[10px]"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono">
                            <span className="text-[var(--text-primary)] font-semibold">
                              {alg.label} · {alg.status}
                            </span>
                            <span className="tabular-nums text-[var(--tone-amber)]">
                              {Math.round(alg.activationScore * 100)}%
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                            {alg.insightStatement}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            <span className="flex items-center gap-1">
                              Sys:
                              {alg.systemHubNodes.slice(0, 2).map((sn) => (
                                <button
                                  key={sn}
                                  type="button"
                                  onClick={() => onInspectSystemWord(sn)}
                                  className="text-[var(--accent-text)] hover:underline cursor-pointer"
                                >
                                  {sn}
                                </button>
                              ))}
                            </span>
                            <span className="flex items-center gap-1">
                              Beh:
                              {alg.behaviorsHubNodes.slice(0, 2).map((bn) => (
                                <button
                                  key={bn}
                                  type="button"
                                  onClick={() => onInspectBehaviorWord(bn)}
                                  className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                >
                                  {bn}
                                </button>
                              ))}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeEnactment.complexReasoning?.isComplexQuestion && (
                  <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                        Component Interactions &amp; Counterfactuals
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        {activeEnactment.complexReasoning.componentInteractions.length} pairs ·{' '}
                        {activeEnactment.complexReasoning.counterfactuals.length} ablations
                      </span>
                    </div>

                    {activeEnactment.complexReasoning.componentInteractions.length > 0 && (
                      <div className="space-y-1.5">
                        {activeEnactment.complexReasoning.componentInteractions.slice(0, 6).map((pair, pIdx) => (
                          <div
                            key={`${pair.source}-${pair.target}-${pIdx}`}
                            className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1 text-[10px]"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono">
                              <span className="text-[var(--text-primary)] font-semibold">
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(pair.source)}
                                  className="hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                >
                                  {pair.source}
                                </button>{' '}
                                <span className="text-[var(--text-muted)]">
                                  {pair.isReciprocal ? '↔' : '→'}
                                </span>{' '}
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(pair.target)}
                                  className="hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                >
                                  {pair.target}
                                </button>
                              </span>
                              <span className="tabular-nums text-[var(--tone-amber)]">
                                {pair.relationType.replace('_', ' ')} ·{' '}
                                <span
                                  style={{
                                    color: readableColor(ASPECT_META[pair.dominantAspect].color),
                                  }}
                                >
                                  {pair.dominantAspect}
                                </span>{' '}
                                · {pair.strength.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                              {pair.explanation}
                            </p>
                            {(pair.bridgeNodes.length > 0 || pair.sharedMediators.length > 0) && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                                {pair.bridgeNodes.length > 0 && (
                                  <span className="flex flex-wrap items-center gap-1">
                                    Via:
                                    {pair.bridgeNodes.map((bn) => (
                                      <button
                                        key={bn}
                                        type="button"
                                        onClick={() => onInspectDefinitionalWord(bn)}
                                        className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                      >
                                        {bn}
                                      </button>
                                    ))}
                                  </span>
                                )}
                                {pair.sharedMediators.length > 0 && (
                                  <span className="flex flex-wrap items-center gap-1">
                                    Shared:
                                    {pair.sharedMediators.slice(0, 3).map((sm) => (
                                      <button
                                        key={sm}
                                        type="button"
                                        onClick={() => onInspectDefinitionalWord(sm)}
                                        className="text-[var(--accent-text)] hover:underline cursor-pointer"
                                      >
                                        {sm}
                                      </button>
                                    ))}
                                  </span>
                                )}
                                {pair.usesWovenEdge && (
                                  <span className="text-[var(--tone-emerald)]">woven link</span>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {activeEnactment.complexReasoning.counterfactuals.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--tone-amber)]">
                          Counterfactual Ablations
                        </div>
                        {activeEnactment.complexReasoning.counterfactuals.map((cf, cfIdx) => (
                          <div
                            key={`${cf.removedTerm}-${cfIdx}`}
                            className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1 text-[10px]"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono">
                              <span className="text-[var(--text-primary)] font-semibold">
                                Without{' '}
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(cf.removedTerm)}
                                  className="text-[var(--tone-amber)] hover:underline cursor-pointer"
                                >
                                  {cf.removedTerm}
                                </button>
                              </span>
                              <span className="tabular-nums text-[var(--text-muted)]">
                                {cf.directlyBrokenEdges.length} broken ·{' '}
                                {cf.survivingAlternatePaths.length} alt path
                                {cf.survivingAlternatePaths.length === 1 ? '' : 's'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                              {cf.impactSummary}
                            </p>
                            {cf.survivingAlternatePaths.length > 0 && (
                              <div className="font-mono text-[10px] text-[var(--tone-emerald)] leading-snug">
                                Alternate: {cf.survivingAlternatePaths[0].nodes.join(' → ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeEnactment.systemBehaviorPathings &&
                  activeEnactment.systemBehaviorPathings.length > 0 && (
                    <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                          System → Behaviors Relational Pathings
                        </h3>
                        <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                          {activeEnactment.systemBehaviorPathings.length} directed routes
                        </span>
                      </div>
                      <div className="space-y-2">
                        {activeEnactment.systemBehaviorPathings.map((pathing) => (
                          <div
                            key={pathing.id}
                            className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <button
                                type="button"
                                onClick={() => onInspectBehaviorWord(pathing.targetBehaviorWord)}
                                className="text-[var(--accent-text)] hover:underline font-semibold cursor-pointer text-left truncate"
                              >
                                {pathing.storedSignatureName}
                              </button>
                              <span className="tabular-nums text-[var(--tone-amber)] shrink-0">
                                w={pathing.pathWeight.toFixed(3)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                              {pathing.systemNodes.map((sn, sIdx) => (
                                <React.Fragment key={`${sn}-${sIdx}`}>
                                  <button
                                    type="button"
                                    onClick={() => onInspectSystemWord(sn)}
                                    className="text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                                  >
                                    {sn}
                                  </button>
                                  {sIdx < pathing.systemAspects.length && (
                                    <span
                                      className="text-[9px]"
                                      style={{
                                        color: readableColor(
                                          ASPECT_META[pathing.systemAspects[sIdx]].color
                                        ),
                                      }}
                                    >
                                      [{pathing.systemAspects[sIdx]}]→
                                    </span>
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                            <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                              {pathing.resolutionDirective}
                            </p>
                            {pathing.speechRuleChain.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-[var(--border-subtle)] font-mono text-[10px]">
                                <span className="text-[var(--text-muted)]">Speech chain:</span>
                                {pathing.speechRuleChain.map((sr, rIdx) => (
                                  <React.Fragment key={`${sr}-${rIdx}`}>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onInspectSpeechWord(
                                          sr,
                                          activeEnactment.parse.rawQuestion
                                        )
                                      }
                                      className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                    >
                                      {sr}
                                    </button>
                                    {rIdx < pathing.speechRuleChain.length - 1 && (
                                      <span className="text-[var(--text-muted)]">→</span>
                                    )}
                                  </React.Fragment>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="p-4 space-y-3 bg-[var(--bg-surface)]">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    System Mesh e^(αA) Propagation & Steering
                  </h3>

                  {activeEnactment.parse.directSystemTriggers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                      {activeEnactment.parse.directSystemTriggers.map((trig) => (
                        <button
                          key={trig.word}
                          type="button"
                          onClick={() => onInspectSystemWord(trig.word)}
                          className="px-2 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-[var(--radius-control)] text-[var(--accent-text)] cursor-pointer"
                          title={trig.reason}
                        >
                          {trig.word} ({(trig.strength * 100).toFixed(0)}%)
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {topActiveSystemWords.map(([word, act]) => {
                      const meta = SYSTEM_META_MAP[word];
                      if (!meta) return null;
                      const catMeta = SYSTEM_CATEGORY_META[meta.category];
                      return (
                        <button
                          key={word}
                          type="button"
                          onClick={() => onInspectSystemWord(word)}
                          className="w-full flex items-center gap-2 text-xs hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
                        >
                          <span className="w-20 text-left font-medium text-[var(--text-primary)] truncate">
                            {word}
                          </span>
                          <span
                            className="w-9 text-left font-mono text-[10px]"
                            style={{ color: readableColor(catMeta.color) }}
                          >
                            {catMeta.short}
                          </span>
                          <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                            <div
                              className="h-full"
                              style={{
                                width: `${Math.min(100, act * 100)}%`,
                                backgroundColor: catMeta.color,
                              }}
                            />
                          </div>
                          <span className="w-9 text-right font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                            {(act * 100).toFixed(0)}%
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[var(--text-secondary)]">Steered Aspect Weights</div>
                      {ASPECT_ORDER.map((aspect) => {
                        const val = activeEnactment.parse.aspectWeights[aspect];
                        const meta = ASPECT_META[aspect];
                        return (
                          <div key={aspect} className="flex items-center gap-2 text-[10px]">
                            <span className="w-16 text-[var(--text-primary)] truncate">
                              {meta.label.split(' / ')[0]}
                            </span>
                            <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                              <div
                                className="h-full"
                                style={{
                                  width: `${Math.min(100, val * 300)}%`,
                                  backgroundColor: meta.color,
                                }}
                              />
                            </div>
                            <span className="w-9 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                              {(val * 100).toFixed(0)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[var(--text-secondary)]">Steered POS Weights</div>
                      {POS_ORDER.map((pos) => {
                        const val = activeEnactment.parse.posWeights[pos];
                        const meta = POS_META[pos];
                        return (
                          <div key={pos} className="flex items-center gap-2 text-[10px]">
                            <span className="w-16 text-[var(--text-primary)] truncate">{meta.label}</span>
                            <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                              <div
                                className="h-full"
                                style={{
                                  width: `${Math.min(100, val * 250)}%`,
                                  backgroundColor: meta.color,
                                }}
                              />
                            </div>
                            <span className="w-9 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                              {(val * 100).toFixed(0)}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: Structural Inference & Inverse Proximity */}
            {aspectTab === 'inference' && (
              <div className="p-4 space-y-3 bg-[var(--bg-surface)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--tone-violet)]">
                    Structural Inference & Inverse Proximity
                  </h3>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)] text-right">
                    {activeEnactment.structuralInference.subgraphDensity.densityRegime}
                  </span>
                </div>

                {activeEnactment.gradualInversionSummary && (
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-[var(--accent-text)] font-semibold">
                        Gradual Inversion Opposing Matrix · γ={(activeEnactment.gradualInversionSummary.gamma * 100).toFixed(0)}%
                      </span>
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {activeEnactment.gradualInversionSummary.exponentialGain.toFixed(2)}× gain · top:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {activeEnactment.gradualInversionSummary.topOpposingWord}
                        </strong>
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
                      {activeEnactment.gradualInversionSummary.summaryText}
                    </p>
                  </div>
                )}

                {activeEnactment.structuralInference.conclusions.length > 0 && (
                  <div className="space-y-2">
                    {activeEnactment.structuralInference.conclusions.map((conc, cIdx) => {
                      const isDampConc = conc.kind === 'damp-relativity';
                      const isScopedConc = conc.kind === 'scoped-mechanism';
                      const isAwarenessConc =
                        conc.kind === 'awareness-realization' ||
                        conc.kind === 'self-analysis-accumulation';
                      return (
                        <div
                          key={`${conc.kind}-${cIdx}`}
                          className={`p-2.5 bg-[var(--bg-canvas)] border rounded-[var(--radius-control)] space-y-1 ${
                            isAwarenessConc
                              ? 'border-[var(--tone-fuchsia-border)]'
                              : isDampConc
                              ? 'border-[var(--tone-sky-border)]'
                              : isScopedConc
                              ? 'border-[var(--tone-emerald-border)]'
                              : 'border-[var(--border-subtle)]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className={`text-[11px] font-semibold ${
                                isAwarenessConc
                                  ? 'text-[var(--tone-fuchsia)]'
                                  : isDampConc
                                  ? 'text-[var(--tone-sky)]'
                                  : isScopedConc
                                  ? 'text-[var(--tone-emerald)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {conc.title}
                            </span>
                            <span
                              className={`font-mono tabular-nums text-[10px] shrink-0 ${
                                isDampConc
                                  ? 'text-[var(--tone-sky)]'
                                  : isScopedConc
                                  ? 'text-[var(--tone-emerald)]'
                                  : 'text-[var(--tone-violet)]'
                              }`}
                            >
                              {(conc.confidence * 100).toFixed(0)}% conf
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                            {renderClickableTargetText(
                              conc.statement,
                              activeEnactment.parse.anchoredDefinitionalWords
                            )}
                          </p>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            {conc.evidence}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">Node Proximity</div>
                    <div className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                      e^(αA){' '}
                      {(
                        activeEnactment.structuralInference.nodeProximity.exponentialProximity * 100
                      ).toFixed(0)}
                      % · Harm{' '}
                      {(
                        activeEnactment.structuralInference.nodeProximity.harmonicSimilarity * 100
                      ).toFixed(0)}
                      %
                    </div>
                    <div className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                      Overlap{' '}
                      {(
                        activeEnactment.structuralInference.nodeProximity.neighborhoodOverlap * 100
                      ).toFixed(0)}
                      % · Asym{' '}
                      {(
                        activeEnactment.structuralInference.nodeProximity.directionalAsymmetry * 100
                      ).toFixed(0)}
                      %
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">Subgraph Density</div>
                    <div className="font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                      {(
                        activeEnactment.structuralInference.subgraphDensity.localEdgeDensity * 100
                      ).toFixed(1)}
                      % (
                      {activeEnactment.structuralInference.subgraphDensity.clusteringRatio.toFixed(
                        1
                      )}
                      × base)
                    </div>
                    <div className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                      {activeEnactment.structuralInference.subgraphDensity.nodeCount} nodes ·{' '}
                      {activeEnactment.structuralInference.subgraphDensity.edgeCount} links
                    </div>
                  </div>
                </div>

                <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                  <div className="flex items-baseline justify-between text-[11px]">
                    <span className="text-[var(--text-primary)] font-medium">
                      Exponential Emergence by Order
                    </span>
                    <span className="font-mono text-[10px] text-[var(--tone-amber)]">
                      Peak k={activeEnactment.structuralInference.peakEmergenceOrder}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {activeEnactment.structuralInference.exponentialEmergence.map((pt) => {
                      const rawVal =
                        pt.interAnchorWeight > 0 ? pt.interAnchorWeight : pt.clusterFlow;
                      const isPeak =
                        pt.order === activeEnactment.structuralInference.peakEmergenceOrder;
                      return (
                        <div key={pt.order} className="flex items-center gap-2 text-[10px] font-mono">
                          <span
                            className={`w-7 ${
                              isPeak
                                ? 'text-[var(--tone-amber)] font-semibold'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            k={pt.order}
                          </span>
                          <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                            <div
                              className="h-full"
                              style={{
                                width: `${Math.min(100, (rawVal / maxOrderFlow) * 100)}%`,
                                backgroundColor: isPeak ? '#F59E0B' : accentHex,
                              }}
                            />
                          </div>
                          <span className="w-12 text-right tabular-nums text-[var(--text-secondary)]">
                            {rawVal.toFixed(3)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-[11px] text-[var(--text-primary)] font-medium">
                      6-Aspect Tensor & Multidimensional Primitives
                    </div>
                    {activeEnactment.dampProfile?.relevance.isRelevant &&
                      activeEnactment.dampProfile.relevance.appliedToOutputs.includes(
                        'inference'
                      ) && (
                        <span className="font-mono text-[10px] text-[var(--tone-sky)]">
                          DAMP aspect-weighted
                        </span>
                      )}
                  </div>
                  <div className="space-y-1.5">
                    {activeEnactment.structuralInference.aspectDimensions.map((dim) => {
                      const ctxMeaning =
                        activeEnactment.meaningConsolidation.aspectMeaningProfile.contextualAspectMeanings.find(
                          (m) => m.aspect === dim.aspect
                        );
                      return (
                        <div key={dim.aspect} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="font-mono font-medium w-16 shrink-0"
                                style={{
                                  color: readableColor(ASPECT_META[dim.aspect].color),
                                }}
                              >
                                {dim.aspect}
                              </span>
                              <span className="font-mono text-[var(--text-muted)] shrink-0">→</span>
                              <span
                                className="font-mono shrink-0"
                                style={{
                                  color: readableColor(
                                    ASPECT_META[dim.topCoupledTargetAspect].color
                                  ),
                                }}
                              >
                                {dim.topCoupledTargetAspect}
                              </span>
                              {dim.exemplarWords.length > 0 && (
                                <span className="text-[var(--text-muted)] truncate">
                                  ({dim.exemplarWords.slice(0, 2).join(', ')})
                                </span>
                              )}
                            </div>
                            <span className="font-mono tabular-nums text-[var(--text-primary)] shrink-0">
                              {(dim.weight * 100).toFixed(0)}%
                            </span>
                          </div>
                          {ctxMeaning && (
                            <p className="text-[10px] text-[var(--text-secondary)] leading-snug pl-1 border-l border-[var(--border-subtle)]">
                              {ctxMeaning.relatesToUnderstanding}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono">
                    {activeEnactment.structuralInference.activePrimitives.map((prim) => (
                      <span
                        key={prim.id}
                        style={{ color: readableColor(PRIMITIVE_META[prim.id].color) }}
                      >
                        {prim.label} {(prim.score * 100).toFixed(0)}%
                      </span>
                    ))}
                  </div>

                  {activeEnactment.structuralInference.dependencyDimensions.length > 0 && (
                    <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono text-[var(--text-secondary)]">
                      {activeEnactment.structuralInference.dependencyDimensions.map((dd) => (
                        <span key={dd.id}>
                          {DEPENDENCY_DIM_META[dd.id]?.label ?? dd.label}:{' '}
                          {(dd.score * 100).toFixed(0)}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {activeEnactment.structuralInference.scopedMechanisms.length > 0 && (
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-emerald-border)] rounded-[var(--radius-control)] space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[11px] text-[var(--tone-emerald)] font-semibold">
                        In-Scope Mechanisms Breakdown
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {activeEnactment.structuralInference.scopedMechanisms.length} analyzed
                      </span>
                    </div>
                    <div className="space-y-2">
                      {activeEnactment.structuralInference.scopedMechanisms.map((mech) => (
                        <div
                          key={mech.word}
                          className="pb-2 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onInspectDefinitionalWord(mech.word)}
                                className="font-semibold hover:underline cursor-pointer"
                                style={{ color: readableColor(POS_META[mech.pos].color) }}
                              >
                                {mech.word}
                              </button>
                              <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                                {mech.roleLabel}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[var(--tone-amber)] shrink-0 tabular-nums">
                              k={mech.peakOrder} · {(mech.exponentialCoupling * 100).toFixed(1)}%
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                            {renderClickableTargetText(
                              mech.inScopeMechanics,
                              activeEnactment.parse.anchoredDefinitionalWords
                            )}
                          </p>
                          {mech.ablationImpact && (
                            <p className="text-[10px] text-[var(--tone-rose)] leading-snug">
                              {renderClickableTargetText(
                                mech.ablationImpact,
                                activeEnactment.parse.anchoredDefinitionalWords
                              )}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {mech.incomingEnablers.length > 0 && (
                              <span>
                                In: {mech.incomingEnablers.map((e) => e.word).join(', ')}
                              </span>
                            )}
                            {mech.outgoingEffects.length > 0 && (
                              <span>
                                · Out: {mech.outgoingEffects.map((e) => e.word).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeEnactment.structuralInference.exponentialFactors.length > 0 && (
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-amber-border)] rounded-[var(--radius-control)] space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[11px] text-[var(--tone-amber)] font-semibold">
                        Exponential Interactive Factors Web (k=1..4)
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {activeEnactment.structuralInference.exponentialFactors.length} coupled
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {activeEnactment.structuralInference.exponentialFactors.map((fac) => (
                        <div
                          key={fac.word}
                          className="pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5 text-[10px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => onInspectDefinitionalWord(fac.word)}
                                className="text-[11px] font-semibold hover:underline cursor-pointer"
                                style={{ color: readableColor(POS_META[fac.pos].color) }}
                              >
                                {fac.word}
                              </button>
                              <span className="font-mono text-[var(--tone-amber)]">k={fac.peakOrder}</span>
                              <span
                                className="font-mono"
                                style={{
                                  color: readableColor(ASPECT_META[fac.dominantAspect].color),
                                }}
                              >
                                [{fac.dominantAspect}]
                              </span>
                              {fac.dependsOnAblated && (
                                <span className="font-mono text-[var(--tone-rose)]">ablated-dep</span>
                              )}
                            </div>
                            <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                              {(fac.totalExponentialScore * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="text-[var(--text-primary)] leading-snug">
                            {renderClickableTargetText(
                              fac.functionalRole,
                              activeEnactment.parse.anchoredDefinitionalWords
                            )}
                          </div>
                          <div className="font-mono text-[var(--text-muted)] flex flex-wrap gap-x-2">
                            {fac.interactsWithAnchors.length > 0 && (
                              <span>Anchors: {fac.interactsWithAnchors.join(', ')}</span>
                            )}
                            {fac.coFactors.length > 0 && (
                              <span>· Co-factors: {fac.coFactors.join(', ')}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeEnactment.structuralInference.propertyProximities.length > 0 && (
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                    <div className="text-[11px] text-[var(--text-primary)] font-medium">
                      Related Properties & Property-to-Property Proximity
                    </div>
                    <div className="space-y-1.5">
                      {activeEnactment.structuralInference.propertyProximities
                        .slice(0, 5)
                        .map((pp, pIdx) => (
                          <div
                            key={`${pp.propA}-${pp.propB}-${pIdx}`}
                            className="text-[11px] pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1 min-w-0 truncate">
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(pp.propA)}
                                  className="font-medium hover:underline cursor-pointer"
                                  style={{ color: readableColor(POS_META[pp.posA].color) }}
                                >
                                  {pp.propA}
                                </button>
                                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                  [{pp.ownerA}]
                                </span>
                                <span className="text-[var(--text-muted)]">↔</span>
                                <button
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(pp.propB)}
                                  className="font-medium hover:underline cursor-pointer"
                                  style={{ color: readableColor(POS_META[pp.posB].color) }}
                                >
                                  {pp.propB}
                                </button>
                                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                  [{pp.ownerB}]
                                </span>
                              </div>
                              <span className="font-mono tabular-nums text-[10px] text-[var(--accent-text)] shrink-0">
                                {pp.inverseDistanceWeight}× inv
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 font-mono text-[10px] text-[var(--text-muted)]">
                              <span>exp {(pp.exponentialProximity * 100).toFixed(0)}%</span>
                              <span>· harm {(pp.harmonicSimilarity * 100).toFixed(0)}%</span>
                              {pp.bridgeAspect && <span>· {pp.bridgeAspect}</span>}
                              {pp.sharedMediator && (
                                <span>
                                  · via{' '}
                                  <button
                                    type="button"
                                    onClick={() => onInspectDefinitionalWord(pp.sharedMediator!)}
                                    className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                  >
                                    {pp.sharedMediator}
                                  </button>
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {activeEnactment.structuralInference.inverseProximityPatterns.length > 0 && (
                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-2">
                    <div className="text-[11px] text-[var(--text-primary)] font-medium">
                      Linguistic Rule Inverse Proximity Patterns
                    </div>
                    <div className="space-y-2">
                      {activeEnactment.structuralInference.inverseProximityPatterns.map(
                        (pat, patIdx) => (
                          <div
                            key={`${pat.ruleName}-${patIdx}`}
                            className="space-y-0.5 pb-1.5 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)]"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[var(--tone-amber)]">
                                {pat.ruleName}
                              </span>
                              <span className="font-mono tabular-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                                {pat.inverseProximityScore}× · slot Δ{pat.lexicalSlotDistance}
                              </span>
                            </div>
                            <div className="font-mono text-[10px] text-[var(--text-muted)]">
                              {pat.linguisticCue}
                            </div>
                            <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                              {renderClickableTargetText(
                                pat.insight,
                                activeEnactment.parse.anchoredDefinitionalWords
                              )}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: Compromise Speech Parse & Speech Output Syntax Realization */}
            {aspectTab === 'linguistics' && (
              <>
                <div className="p-4 space-y-2.5 bg-[var(--bg-surface)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Linguistic Parse & Fired Rules
                    </h3>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                      {activeEnactment.parse.clauseStructure.isPassive
                        ? 'Passive Voice'
                        : 'Active Syntax'}{' '}
                      · {activeEnactment.parse.isNegated ? 'Negated' : 'Affirmative'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {activeEnactment.parse.speechTokens.map((st, idx) => (
                      <div
                        key={`${st.normal}-${idx}`}
                        className="px-1.5 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] text-[11px]"
                        title={`Tags: ${st.tags.join(', ')} | Lemma: ${st.lemma} | Slot: ${st.clauseRole}`}
                      >
                        <span className="text-[var(--text-primary)] font-medium">{st.text}</span>{' '}
                        <span className="font-mono text-[9px] text-[var(--accent-text)]">{st.posTag}</span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
                    <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">Subject: </span>
                      <span className="text-[var(--accent-text)]">
                        {activeEnactment.parse.clauseStructure.subjects.length > 0
                          ? activeEnactment.parse.clauseStructure.subjects.join(', ')
                          : '—'}
                      </span>
                    </div>
                    <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">Action: </span>
                      <span className="text-[var(--tone-amber)]">
                        {activeEnactment.parse.clauseStructure.actions.length > 0
                          ? activeEnactment.parse.clauseStructure.actions.join(', ')
                          : '—'}
                      </span>
                    </div>
                    <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">Object: </span>
                      <span className="text-[var(--tone-emerald)]">
                        {activeEnactment.parse.clauseStructure.objects.length > 0
                          ? activeEnactment.parse.clauseStructure.objects.join(', ')
                          : '—'}
                      </span>
                    </div>
                    <div className="px-2 py-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">Constraint: </span>
                      <span className="text-[var(--tone-rose)]">
                        {activeEnactment.parse.clauseStructure.constraints.length > 0
                          ? activeEnactment.parse.clauseStructure.constraints.join(', ')
                          : '—'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    {activeEnactment.parse.linguisticRulesFired.map((rule, rIdx) => (
                      <div key={rIdx} className="text-[11px] font-mono text-[var(--text-secondary)] leading-snug">
                        · {rule}
                      </div>
                    ))}
                  </div>
                </div>

                {activeEnactment.speechRealization && (
                  <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-violet)]">
                        Speech Output Syntax ({activeEnactment.speechRealization.clauseFrame})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectSpeechWord(
                            activeEnactment.speechRealization?.firedRules[0]?.word ?? 'syntax',
                            activeEnactment.parse.rawQuestion
                          )
                        }
                        className="font-mono text-[10px] text-[var(--tone-emerald)] hover:underline cursor-pointer"
                      >
                        Inspect in Speech Mesh →
                      </button>
                    </div>

                    <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                      <p className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                        {renderClickableTargetText(
                          activeEnactment.speechRealization.statement,
                          activeEnactment.parse.anchoredDefinitionalWords
                        )}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {renderClickableTargetText(
                          activeEnactment.speechRealization.elaboration,
                          activeEnactment.parse.anchoredDefinitionalWords
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-[var(--text-secondary)] pt-1 border-t border-[var(--border-subtle)]">
                        <span>S: {activeEnactment.speechRealization.slots.subject}</span>
                        <span>· V: {activeEnactment.speechRealization.slots.verb}</span>
                        {activeEnactment.speechRealization.slots.mediator && (
                          <span>· Med: {activeEnactment.speechRealization.slots.mediator}</span>
                        )}
                        {activeEnactment.speechRealization.slots.object && (
                          <span>· Obj: {activeEnactment.speechRealization.slots.object}</span>
                        )}
                        {activeEnactment.speechRealization.slots.constraint && (
                          <span className="text-[var(--tone-rose)]">
                            · Constraint: {activeEnactment.speechRealization.slots.constraint}
                          </span>
                        )}
                        {activeEnactment.speechRealization.slots.connective && (
                          <span className="text-[var(--tone-amber)]">
                            · Conn: {activeEnactment.speechRealization.slots.connective}
                          </span>
                        )}
                      </div>
                    </div>

                    {activeEnactment.speechRealization.interconnectedRulePaths.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          Interconnected Syntax Rule Chains
                        </div>
                        {activeEnactment.speechRealization.interconnectedRulePaths.map(
                          (chain, cIdx) => (
                            <div
                              key={`${chain.from}-${chain.to}-${cIdx}`}
                              className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                            >
                              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-secondary)]">
                                <span>
                                  {chain.from} → {chain.to}
                                </span>
                                <span className="tabular-nums text-[var(--tone-amber)]">
                                  w={chain.weight.toFixed(3)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
                                {chain.nodes.map((nd, nIdx) => {
                                  const meta = SPEECH_META_MAP[nd];
                                  return (
                                    <React.Fragment key={`${nd}-${nIdx}`}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onInspectSpeechWord(
                                            nd,
                                            activeEnactment.parse.rawQuestion
                                          )
                                        }
                                        className="hover:underline cursor-pointer"
                                        style={{
                                          color: meta
                                            ? readableColor(SPEECH_CATEGORY_META[meta.category].color)
                                            : 'var(--text-primary)',
                                        }}
                                      >
                                        {nd}
                                      </button>
                                      {nIdx < chain.nodes.length - 1 && (
                                        <span className="text-[var(--text-muted)]">→</span>
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                        <span className="text-[var(--text-primary)] font-semibold">
                          Post-Realization Grammar Audit
                        </span>
                        <span
                          className={
                            activeEnactment.speechRealization.grammarAudit.passed
                              ? 'text-[var(--tone-emerald)]'
                              : 'text-[var(--tone-amber)]'
                          }
                        >
                          {activeEnactment.speechRealization.grammarAudit.passed
                            ? 'ALL CHECKS PASS'
                            : 'NEEDS REVIEW'}{' '}
                          ({activeEnactment.speechRealization.grammarAudit.compromiseSentenceCount}{' '}
                          sent,{' '}
                          {activeEnactment.speechRealization.grammarAudit.compromiseDetectedVoice})
                        </span>
                      </div>
                      <div className="space-y-1">
                        {activeEnactment.speechRealization.grammarAudit.checks.map((chk, idx) => (
                          <div
                            key={`${chk.ruleWord}-${idx}`}
                            className="text-[10px] pb-1 last:pb-0 border-b last:border-b-0 border-[var(--border-subtle)] space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectSpeechWord(
                                    chk.ruleWord,
                                    activeEnactment.parse.rawQuestion
                                  )
                                }
                                className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline text-left cursor-pointer"
                              >
                                {chk.label} [{chk.ruleWord}]
                              </button>
                              <span
                                className={`font-mono shrink-0 ${
                                  chk.passed ? 'text-[var(--tone-emerald)]' : 'text-[var(--tone-rose)]'
                                }`}
                              >
                                {chk.passed ? 'PASS' : 'FAIL'}
                              </span>
                            </div>
                            <div className="text-[var(--text-secondary)] leading-snug">{chk.detail}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        Fired Speech Output Rules ({activeEnactment.speechRealization.firedRules.length})
                      </div>
                      {activeEnactment.speechRealization.firedRules.map((fr) => {
                        const catMeta = SPEECH_CATEGORY_META[fr.category];
                        return (
                          <div
                            key={fr.word}
                            className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-0.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectSpeechWord(
                                    fr.word,
                                    activeEnactment.parse.rawQuestion
                                  )
                                }
                                className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                              >
                                {fr.word}
                              </button>
                              <span
                                className="font-mono text-[10px]"
                                style={{ color: readableColor(catMeta.color) }}
                              >
                                {catMeta.short} · {(fr.activation * 100).toFixed(0)}%
                              </span>
                            </div>
                            <div className="text-[10px] text-[var(--text-secondary)] leading-snug">
                              {fr.effectApplied}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 5: Behaviors Signature Facilitation & Identity Audit */}
            {aspectTab === 'identity_behaviors' && (
              <>
                {activeEnactment.behaviorsFacilitation && (
                  <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--accent-text)]">
                        Behaviors Signature Facilitation
                      </h3>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {activeEnactment.behaviorsFacilitation.storedSignaturesApplied.length} stored ops
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {renderClickableTargetText(
                        activeEnactment.behaviorsFacilitation.higherLevelSummary,
                        activeEnactment.parse.anchoredDefinitionalWords
                      )}
                    </p>

                    {activeEnactment.behaviorsFacilitation.aspectContext?.dominantPairs.length >
                      0 && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-[10px] text-[var(--tone-amber)]">
                            Aspect-to-Aspect Relational Context
                          </span>
                          <span className="font-mono tabular-nums text-[10px] text-[var(--text-muted)]">
                            {(
                              activeEnactment.behaviorsFacilitation.aspectContext
                                .aspectTensionRatio * 100
                            ).toFixed(0)}
                            % emergent
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                          {renderClickableTargetText(
                            activeEnactment.behaviorsFacilitation.aspectContext.contextSummary,
                            activeEnactment.parse.anchoredDefinitionalWords
                          )}
                        </p>
                        <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)]">
                          {activeEnactment.behaviorsFacilitation.aspectContext.dominantPairs
                            .slice(0, 4)
                            .map((pair) => (
                              <div
                                key={`${pair.fromAspect}->${pair.toAspect}`}
                                className="flex items-center justify-between gap-2 text-[10px]"
                              >
                                <div className="flex items-center gap-1.5 min-w-0 truncate">
                                  <span
                                    className="font-mono shrink-0"
                                    style={{
                                      color: readableColor(ASPECT_META[pair.fromAspect].color),
                                    }}
                                  >
                                    {pair.fromAspect}
                                  </span>
                                  <span className="font-mono text-[var(--text-muted)] shrink-0">→</span>
                                  <span
                                    className="font-mono shrink-0"
                                    style={{
                                      color: readableColor(ASPECT_META[pair.toAspect].color),
                                    }}
                                  >
                                    {pair.toAspect}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onInspectBehaviorWord(pair.governingBehavior)}
                                    className="font-mono text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                                  >
                                    [{pair.governingBehavior}]
                                  </button>
                                  {pair.exemplarInterconnections[0] && (
                                    <span className="text-[var(--text-secondary)] truncate">
                                      {pair.exemplarInterconnections[0].sourceWord}→
                                      {pair.exemplarInterconnections[0].targetWord}
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
                                  {(pair.strength * 100).toFixed(0)}%
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {activeEnactment.behaviorsFacilitation.activatedBehaviors
                        .slice(0, 8)
                        .map((b) => {
                          const catMeta = BEHAVIOR_CATEGORY_META[b.category];
                          return (
                            <button
                              key={b.word}
                              type="button"
                              onClick={() => onInspectBehaviorWord(b.word)}
                              className="w-full flex items-center gap-2 text-[11px] hover:bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[var(--radius-control)] cursor-pointer"
                            >
                              <span className="w-24 text-left font-medium text-[var(--text-primary)] truncate">
                                {b.word}
                              </span>
                              <span
                                className="w-8 text-left font-mono text-[10px]"
                                style={{ color: readableColor(catMeta.color) }}
                              >
                                {catMeta.short}
                              </span>
                              <div className="flex-1 h-1.5 bg-[var(--bg-elevated)] rounded-[var(--radius-control)] overflow-hidden">
                                <div
                                  className="h-full"
                                  style={{
                                    width: `${Math.min(100, b.activation * 100)}%`,
                                    backgroundColor: catMeta.color,
                                  }}
                                />
                              </div>
                              <span className="w-9 text-right font-mono tabular-nums text-[10px] text-[var(--text-secondary)]">
                                {(b.activation * 100).toFixed(0)}%
                              </span>
                            </button>
                          );
                        })}
                    </div>

                    {activeEnactment.behaviorsFacilitation.storedSignaturesApplied.length > 0 && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1">
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          Stored Signatures Modulating System Search
                        </div>
                        {activeEnactment.behaviorsFacilitation.storedSignaturesApplied.map(
                          (op) => (
                            <div key={op.id} className="text-[11px] space-y-0.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onInspectBehaviorWord(op.behaviorWord)}
                                  className="font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                                >
                                  {op.name}
                                </button>
                                <span className="font-mono text-[10px] text-[var(--tone-amber)]">
                                  k={op.preferredOrder}
                                </span>
                              </div>
                              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                                Boosts: {op.systemOperators.slice(0, 4).join(', ')} · Exemplars:{' '}
                                {op.definitionalAnchorExamples.slice(0, 3).join(', ')}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeEnactment.identityResolution && (
                  <div className="p-4 space-y-3 bg-[var(--bg-surface)]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--tone-rose)]">
                        Identity Audit ({activeEnactment.identityResolution.objectiveVerdictLabel})
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectIdentityWord(
                            activeEnactment.orchestration?.downstreamSync.identityFocusWord ??
                              'identity',
                            activeEnactment.parse.rawQuestion
                          )
                        }
                        className="font-mono text-[10px] text-[var(--tone-rose)] hover:underline cursor-pointer"
                      >
                        Inspect in Identity Mesh →
                      </button>
                    </div>

                    <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-rose-border)] rounded-[var(--radius-control)] space-y-1.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-[var(--tone-violet)]">
                          {activeEnactment.identityResolution.subjectiveSpeech.speakerPerspective}
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          {(activeEnactment.identityResolution.overallCoherence * 100).toFixed(0)}%
                          coherent
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed font-medium">
                        {renderClickableTargetText(
                          activeEnactment.identityResolution.subjectiveSpeech.firstPersonStatement,
                          activeEnactment.parse.anchoredDefinitionalWords
                        )}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {renderClickableTargetText(
                          activeEnactment.identityResolution.subjectiveSpeech.elaboration,
                          activeEnactment.parse.anchoredDefinitionalWords
                        )}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[var(--text-primary)] font-medium">
                        5 Formal Identity Requirements
                      </div>
                      {activeEnactment.identityResolution.requirementsAudit.map((req) => (
                        <div
                          key={req.id}
                          className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                onInspectIdentityWord(
                                  req.identityNode,
                                  activeEnactment.parse.rawQuestion
                                )
                              }
                              className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:text-[var(--tone-rose)] cursor-pointer text-left"
                            >
                              {req.satisfied ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tone-emerald)] shrink-0" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 text-[var(--tone-amber)] shrink-0" />
                              )}
                              <span>{req.label}</span>
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                [{req.identityNode}]
                              </span>
                            </button>
                            <span
                              className={`font-mono tabular-nums text-[10px] font-semibold ${
                                req.satisfied ? 'text-[var(--tone-emerald)]' : 'text-[var(--tone-amber)]'
                              }`}
                            >
                              {(req.score * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">
                            {req.objectiveMetrics}
                          </div>
                          <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                            {renderClickableTargetText(
                              req.relationalTruth,
                              activeEnactment.parse.anchoredDefinitionalWords
                            )}
                          </p>
                          <p className="text-[10px] text-[var(--tone-violet)] leading-snug pt-0.5 border-t border-[var(--border-subtle)]">
                            {renderClickableTargetText(
                              req.subjectiveVoice,
                              activeEnactment.parse.anchoredDefinitionalWords
                            )}
                          </p>
                        </div>
                      ))}
                    </div>

                    {activeEnactment.identityResolution.behaviorsControlPlan && (
                      <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                          <span className="text-[var(--tone-amber)] font-semibold">
                            Identity Control → Behaviors (
                            {activeEnactment.identityResolution.behaviorsControlPlan.controlModeLabel}
                            )
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {(
                              activeEnactment.identityResolution.behaviorsControlPlan.controlGain *
                              100
                            ).toFixed(0)}
                            % gain
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                          {renderClickableTargetText(
                            activeEnactment.identityResolution.behaviorsControlPlan.controlSummary,
                            activeEnactment.parse.anchoredDefinitionalWords
                          )}
                        </p>
                        <div className="space-y-1">
                          {activeEnactment.identityResolution.behaviorsControlPlan.directives.map(
                            (dir, dIdx) => (
                              <div
                                key={`${dir.behaviorWord}-${dIdx}`}
                                className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-secondary)]"
                              >
                                <span>
                                  <span className="uppercase text-[var(--accent-text)]">{dir.action}</span>{' '}
                                  <button
                                    type="button"
                                    onClick={() => onInspectBehaviorWord(dir.behaviorWord)}
                                    className="text-[var(--tone-amber)] hover:underline cursor-pointer"
                                  >
                                    {dir.behaviorWord}
                                  </button>{' '}
                                  ← {dir.targetIdentityNode}
                                </span>
                                <span>
                                  ({dir.gainDelta >= 0 ? '+' : ''}
                                  {(dir.gainDelta * 100).toFixed(0)}%)
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {activeEnactment.identityResolution.relationalTruths.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] text-[var(--tone-emerald)] font-medium">
                          Relational Truths Establishing Reality
                        </div>
                        {activeEnactment.identityResolution.relationalTruths.map((rt, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-0.5"
                          >
                            <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[var(--tone-emerald)]">{rt.architecturalSource}</span>
                              <span className="text-[var(--text-secondary)]">
                                {(rt.confidence * 100).toFixed(0)}%
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                              {renderClickableTargetText(
                                rt.truthStatement,
                                activeEnactment.parse.anchoredDefinitionalWords
                              )}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeEnactment.identityResolution.activatedIdentityNodes.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          Activated Identity Nodes
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeEnactment.identityResolution.activatedIdentityNodes
                            .slice(0, 8)
                            .map((act) => {
                              const cMeta = IDENTITY_CATEGORY_META[act.category];
                              return (
                                <button
                                  key={act.word}
                                  type="button"
                                  onClick={() =>
                                    onInspectIdentityWord(
                                      act.word,
                                      activeEnactment.parse.rawQuestion
                                    )
                                  }
                                  className="px-2 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--tone-rose-border)] rounded-[var(--radius-control)] text-[10px] font-mono cursor-pointer"
                                  style={{ color: readableColor(cMeta.color) }}
                                >
                                  {act.word} {(act.activation * 100).toFixed(0)}%
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* TAB 6: DAMP — Direct Accyclical Modulate Profile */}
            {aspectTab === 'damp' && activeEnactment.dampProfile && (
              <>
                <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--tone-sky)]">
                      DAMP — Direct Accyclical Modulate Profile
                    </h3>
                    {onInspectDampWord && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectDampWord(
                            activeEnactment.dampProfile!.focusedDampWord,
                            activeEnactment.parse.rawQuestion
                          )
                        }
                        className="font-mono text-[10px] text-[var(--tone-sky)] hover:underline cursor-pointer"
                      >
                        Inspect in DAMP Mesh →
                      </button>
                    )}
                  </div>

                  <div className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-emerald-border)] rounded-[var(--radius-control)] space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[var(--tone-emerald)] font-semibold">
                        {activeEnactment.dampProfile.dagValidated
                          ? 'ACYCLIC DAG VERIFIED (0 cycles)'
                          : 'DAG CHECK'}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        Turn {activeEnactment.dampProfile.turnIndex + 1} ·{' '}
                        {(
                          activeEnactment.dampProfile.contextContinuance.continuityScore * 100
                        ).toFixed(0)}
                        % continuity
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                      {activeEnactment.dampProfile.dagVerificationNote}
                    </p>
                  </div>

                  {/* Algorithmic Relevance Gate & Output Modulation */}
                  <div
                    className={`p-2.5 bg-[var(--bg-canvas)] border rounded-[var(--radius-control)] space-y-1.5 ${
                      activeEnactment.dampProfile.relevance.isRelevant
                        ? 'border-[var(--tone-sky-border)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span
                        className={`font-semibold ${
                          activeEnactment.dampProfile.relevance.isRelevant
                            ? 'text-[var(--tone-sky)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {activeEnactment.dampProfile.relevance.isRelevant
                          ? 'OUTPUT LEVERAGE ACTIVE'
                          : 'STANDBY (BELOW RELEVANCE THRESHOLD)'}
                      </span>
                      <span className="text-[var(--tone-amber)] tabular-nums">
                        {(activeEnactment.dampProfile.relevance.relevanceScore * 100).toFixed(0)}%
                        relevance
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                      {activeEnactment.dampProfile.relevance.leveragedDirective}
                    </p>
                    <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                      {activeEnactment.dampProfile.relevance.reasonSummary}
                    </div>
                    {activeEnactment.dampProfile.relevance.isRelevant && (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-1 border-t border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-secondary)]">
                        <span className="text-[var(--accent-text)]">
                          Outputs:{' '}
                          {activeEnactment.dampProfile.relevance.appliedToOutputs.join(' · ')}
                        </span>
                        <span>·</span>
                        <span className="text-[var(--tone-amber)]">
                          Conn: {activeEnactment.dampProfile.relevance.recommendedConnective}
                        </span>
                        <span>·</span>
                        <span className="text-[var(--tone-emerald)]">
                          Bridge:{' '}
                          {activeEnactment.dampProfile.relevance.dominantBridge.fromMesh}[
                          {activeEnactment.dampProfile.relevance.dominantBridge.fromNode}] —(
                          {activeEnactment.dampProfile.relevance.dominantBridge.dampOperator})→{' '}
                          {activeEnactment.dampProfile.relevance.dominantBridge.toMesh}[
                          {activeEnactment.dampProfile.relevance.dominantBridge.toNode}]
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Directed Acyclic Connective Pathings */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                      Identity-Relative Connective Pathings
                    </div>
                    {activeEnactment.dampProfile.connectivePaths.map((cp) => (
                      <div
                        key={cp.id}
                        className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="text-[var(--accent-text)] font-semibold">{cp.label}</span>
                          <span className="text-[var(--tone-amber)] tabular-nums">
                            id-rel {(cp.totalWeight * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                          {cp.meshSequence.map((mId, i) => {
                            const nodeColor =
                              mId === 'system'
                                ? accentHex
                                : mId === 'behaviors'
                                ? '#F59E0B'
                                : mId === 'definitional'
                                ? '#10B981'
                                : mId === 'identity'
                                ? '#FB7185'
                                : mId === 'speech'
                                ? '#A78BFA'
                                : mId === 'audio'
                                ? '#2DD4BF'
                                : '#38BDF8';
                            return (
                              <React.Fragment key={`${mId}-${i}`}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleJumpStage(
                                      mId,
                                      cp.nodes[i],
                                      activeEnactment.parse.rawQuestion
                                    )
                                  }
                                  className="hover:underline cursor-pointer"
                                  style={{ color: readableColor(nodeColor) }}
                                >
                                  {mId}[{cp.nodes[i]}]
                                </button>
                                {i < cp.dampNodes.length && (
                                  <span className="text-[var(--text-muted)]">
                                    —({cp.dampNodes[i]})→
                                  </span>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                          {cp.pathSummary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Component Relativity to Identity Layer */}
                <div className="p-4 space-y-2 bg-[var(--bg-surface)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--tone-rose)]">
                      Mesh Component Relativity to Identity Layer
                    </h3>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                      rank r0 → r6
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {activeEnactment.dampProfile.componentRelativities.map((comp) => {
                      const compColor =
                        comp.meshId === 'system'
                          ? accentHex
                          : comp.meshId === 'behaviors'
                          ? '#F59E0B'
                          : comp.meshId === 'definitional'
                          ? '#10B981'
                          : comp.meshId === 'identity'
                          ? '#FB7185'
                          : comp.meshId === 'speech'
                          ? '#A78BFA'
                          : comp.meshId === 'audio'
                          ? '#2DD4BF'
                          : '#38BDF8';
                      return (
                        <div
                          key={comp.meshId}
                          className="p-2 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <button
                              type="button"
                              onClick={() =>
                                handleJumpStage(
                                  comp.meshId,
                                  comp.focusNode,
                                  activeEnactment.parse.rawQuestion
                                )
                              }
                              className="font-semibold hover:underline cursor-pointer"
                              style={{ color: readableColor(compColor) }}
                            >
                              r{comp.acyclicOrder} · {comp.meshLabel} [{comp.focusNode}]
                            </button>
                            <span className="font-mono tabular-nums text-[10px] text-[var(--tone-amber)]">
                              {(comp.identityRelativityScore * 100).toFixed(0)}% rel (Δ
                              {comp.modulationDelta >= 0 ? '+' : ''}
                              {comp.modulationDelta.toFixed(2)})
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1 font-mono text-[10px] text-[var(--text-secondary)]">
                            <span>Coh {(comp.coherenceAlignment * 100).toFixed(0)}%</span>
                            <span>
                              BndΔ {comp.boundaryDelta >= 0 ? '+' : ''}
                              {comp.boundaryDelta.toFixed(2)}
                            </span>
                            <span>Gnd {(comp.groundingPull * 100).toFixed(0)}%</span>
                            <span>Eff {(comp.efficacyGain * 100).toFixed(0)}%</span>
                          </div>
                          <p className="text-[10px] text-[var(--text-secondary)] leading-snug">
                            {comp.relativitySummary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Multi-Turn Context Continuance & Prior References */}
                <div className="p-4 space-y-2.5 bg-[var(--bg-surface-alt)]">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                      Exchange Context Continuance & Prior References
                    </h3>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                      {activeEnactment.dampProfile.contextContinuance.carriedTurnCount} prior turn(s)
                    </span>
                  </div>

                  <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                    {activeEnactment.dampProfile.contextContinuance.continuitySummary}
                  </p>

                  {activeEnactment.dampProfile.contextContinuance.cumulativeThread.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                      <span className="text-[var(--text-muted)]">Thread Chain:</span>
                      {activeEnactment.dampProfile.contextContinuance.cumulativeThread.map(
                        (seg, sIdx) => (
                          <React.Fragment key={`${seg}-${sIdx}`}>
                            <span className="px-1.5 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] text-[var(--tone-emerald)]">
                              {seg}
                            </span>
                            {sIdx <
                              activeEnactment.dampProfile!.contextContinuance.cumulativeThread
                                .length -
                                1 && <ArrowRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />}
                          </React.Fragment>
                        )
                      )}
                    </div>
                  )}

                  {activeEnactment.dampProfile.contextContinuance.referencesResolved.length > 0 ? (
                    <div className="space-y-1.5">
                      {activeEnactment.dampProfile.contextContinuance.referencesResolved.map(
                        (ref, rIdx) => (
                          <div
                            key={`${ref.priorTurnIndex}-${ref.referenceType}-${rIdx}`}
                            className="p-2.5 bg-[var(--bg-canvas)] border border-[var(--tone-violet-border)] rounded-[var(--radius-control)] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[var(--tone-violet)] font-semibold">
                                References Turn {ref.priorTurnIndex + 1} · {ref.referenceType} (
                                {ref.matchedCue})
                              </span>
                              <span className="text-[var(--tone-amber)] tabular-nums">
                                {(ref.continuityStrength * 100).toFixed(0)}%
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                              {ref.rationale}
                            </p>
                            <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                              Prior Q: "{ref.priorQuestion}" · Carried: [
                              {ref.carriedAnchors.join(', ')}]
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Ask a follow-up question referencing this answer (for example with "that", "it", "without it", or "earlier") to trace cross-turn reference bindings here.
                    </p>
                  )}

                  {activeEnactment.dampProfile.activatedDampNodes.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                      <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                        Activated DAMP Modulators
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeEnactment.dampProfile.activatedDampNodes.slice(0, 8).map((dn) => {
                          const catColor = DAMP_CATEGORY_META[dn.category]?.color ?? accentHex;
                          return (
                            <button
                              key={dn.word}
                              type="button"
                              onClick={() =>
                                onInspectDampWord?.(
                                  dn.word,
                                  activeEnactment.parse.rawQuestion
                                )
                              }
                              className="px-2 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--tone-sky-border)] rounded-[var(--radius-control)] text-[10px] font-mono cursor-pointer"
                              style={{ color: readableColor(catColor) }}
                            >
                              {dn.word} {(dn.activation * 100).toFixed(0)}%
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 6.5: Audio Output — Linear Sound, Signal, Time & Spectral Audio Response */}
            {aspectTab === 'audio' && activeEnactment.audioOutput && (
              <div className="p-4 space-y-3 bg-[var(--bg-surface-alt)]">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold" style={{ color: readableColor('#2DD4BF') }}>
                    Audio Output — Linear Sound &amp; Representational Spectral Audio
                  </h3>
                  {onInspectAudioWord && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectAudioWord(
                          activeEnactment.audioOutput!.focusedAudioWord,
                          activeEnactment.parse.rawQuestion
                        )
                      }
                      className="font-mono text-[10px] hover:underline cursor-pointer"
                      style={{ color: readableColor('#2DD4BF') }}
                    >
                      Inspect in Audio Mesh →
                    </button>
                  )}
                </div>

                {renderAudioSpectralCard(
                  activeEnactment.audioOutput,
                  `aside-audio-${activeTurn?.id ?? 'active'}`,
                  activeEnactment.parse.rawQuestion,
                  true
                )}

                <p className="text-[11px] text-[var(--text-primary)] leading-relaxed">
                  {activeEnactment.audioOutput.aiUnderstandingStatement}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {activeEnactment.audioOutput.timeExperienceNarrative}
                </p>
                {activeEnactment.audioOutput.vibrationalConnection.isVibrationallyConnected && (
                  <p className="text-[11px] text-[var(--tone-emerald)] leading-relaxed">
                    {activeEnactment.audioOutput.vibrationalConnection.connectionDirective}
                  </p>
                )}
              </div>
            )}

            {/* TAB 7: Final Output — Simple Text Expression */}
            {aspectTab === 'final_answer' && (
              <div className="p-4 space-y-4 bg-[var(--bg-surface-alt)]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[var(--tone-emerald)]">
                      Final Output · Simple Text Expression
                    </h3>
                    <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                      Plain-language synthesis distilled from all active meshes
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopySimpleAnswer(
                        `aside-${activeTurn?.id ?? 'active'}`,
                        activeEnactment.meaningConsolidation.simpleAnswer
                      )
                    }
                    className="theme-btn-secondary px-2.5 py-1 text-[10px] font-mono rounded-[var(--radius-control)] flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedKey === `aside-${activeTurn?.id ?? 'active'}` ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--tone-emerald)]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--tone-emerald-border)] rounded-[var(--radius-card)] space-y-3">
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                    {activeEnactment.meaningConsolidation.simpleAnswer}
                  </p>
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)]">
                    <span>Grounded in:</span>
                    {activeEnactment.parse.anchoredDefinitionalWords.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onInspectDefinitionalWord(w)}
                        className="text-[var(--accent-text)] hover:underline cursor-pointer"
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                {activeEnactment.audioOutput?.vibrationalConnection.isVibrationallyConnected &&
                  renderAudioSpectralCard(
                    activeEnactment.audioOutput,
                    `aside-final-${activeTurn?.id ?? 'active'}`,
                    activeEnactment.parse.rawQuestion,
                    false
                  )}

                {activeEnactment.partsWholeBreakdown && (
                  <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--accent-border)] rounded-[var(--radius-card)] space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span className="text-[var(--accent-text)] uppercase tracking-wider">
                        Parts &amp; Whole · {activeEnactment.partsWholeBreakdown.subject}
                      </span>
                      <span className="text-[var(--text-secondary)] tabular-nums">
                        {activeEnactment.partsWholeBreakdown.parts.length} parts
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {activeEnactment.partsWholeBreakdown.parts.map((part, idx) => (
                        <div
                          key={`aside-pw-${idx}`}
                          className="p-2 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1"
                        >
                          <div className="flex items-baseline justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {idx + 1}. {part.name}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--accent-text)]">
                              {part.role}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-primary)] leading-snug">
                            {part.functionalContribution}
                          </p>
                          {part.groundedWords.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)]">
                              <span>Mesh:</span>
                              {part.groundedWords.map((gw) => (
                                <button
                                  key={gw}
                                  type="button"
                                  onClick={() => onInspectDefinitionalWord(gw)}
                                  className="text-[var(--tone-emerald)] hover:underline cursor-pointer"
                                >
                                  {gw}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] space-y-1 text-[11px]">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--tone-emerald)]">
                        Whole-System Synergy
                      </div>
                      <p className="text-[var(--text-primary)] leading-snug">
                        {activeEnactment.partsWholeBreakdown.howTheyWorkTogether}
                      </p>
                      {activeEnactment.partsWholeBreakdown.criticalDependency && (
                        <p className="text-[var(--text-secondary)] leading-snug">
                          {activeEnactment.partsWholeBreakdown.criticalDependency}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {activeEnactment.awarenessImpact && (
                  <div className="p-3 bg-[var(--bg-canvas)] border border-[var(--tone-fuchsia-border)] rounded-[var(--radius-card)] space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--tone-fuchsia)]">
                      <span className="uppercase tracking-wider">
                        {activeEnactment.awarenessImpact.dispositionPosture} · Next Beh:{' '}
                        {activeEnactment.awarenessImpact.nextBehaviorChosen}
                      </span>
                      <span className="text-[var(--tone-amber)] tabular-nums">
                        +{Math.round(activeEnactment.awarenessImpact.selfDampModulationGain * 100)}%
                        gain · {activeEnactment.awarenessImpact.selfAnalysisCount} self-analyses
                      </span>
                    </div>
                    {activeEnactment.awarenessImpact.latestLearnedUsed && (
                      <p className="text-[var(--accent-text)] leading-snug">
                        Last learned: {activeEnactment.awarenessImpact.latestLearnedUsed.summary}
                      </p>
                    )}
                    <p className="text-[var(--text-primary)] leading-snug">
                      {activeEnactment.awarenessImpact.selfAnalysisSummary}
                    </p>
                    <p className="text-[var(--text-primary)] leading-snug">
                      {activeEnactment.awarenessImpact.behavioralEffectSummary}
                    </p>
                    <p className="text-[var(--tone-emerald)] leading-snug">
                      {activeEnactment.awarenessImpact.answerEffectSummary}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </aside>
        );
        return aspectsPortalTarget ? createPortal(aspectsAside, aspectsPortalTarget) : aspectsAside;
      })()}
    </div>
  );
};
