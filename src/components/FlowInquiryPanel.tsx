import React, { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { ASPECT_META, POS_META, POS_ORDER } from '../data/closedLexicon';
import { findExponentialPaths } from '../engine/relationalMath';
import { DEPENDENCY_DIM_META, PRIMITIVE_META } from '../engine/relationalPrimitives';
import { useTheme } from '../theme/themeConfig';
import { AspectType, RelationalMeshModel } from '../types/lexicon';

interface FlowMessage {
  id: string;
  word: string;
  question: string;
  answer?: string;
}

interface FlowInquiryPanelProps {
  model: RelationalMeshModel;
  selectedWord: string;
  onSelectWord: (word: string) => void;
  maxOrder: number;
  alpha: number;
}

export const FlowInquiryPanel: React.FC<FlowInquiryPanelProps> = ({
  model,
  selectedWord,
  onSelectWord,
  maxOrder,
  alpha,
}) => {
  const { readableColor } = useTheme();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<FlowMessage[]>([]);

  const wordObj = model.wordMap[selectedWord];
  const sig = model.signatures[selectedWord];

  const wordSet = useMemo(() => new Set(model.words.map((w) => w.word)), [model.words]);

  const suggestedPrompts = useMemo(() => {
    if (!sig) return [];
    const neighbor = sig.nearestNeighborFundamental;
    return [
      `Trace "${selectedWord}" across its relational primitives and witness nodes.`,
      `How does "${selectedWord}" route flow across Nouns, Verbs, Adjectives, and Relators?`,
      `Compare exponential separation between "${selectedWord}" and "${neighbor}".`,
    ];
  }, [selectedWord, sig]);

  const synthesizeLocalMeshFlowAnswer = (rawQuestion: string): string => {
    if (!wordObj || !sig) return '';
    const tokens = rawQuestion
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((t) => t.length >= 2);
    const tokenSet = new Set(tokens);

    const directAspectEdges = model.edges
      .filter((e) => e.source === selectedWord)
      .sort((a, b) => {
        const hitDiff = Number(tokenSet.has(b.target) || tokenSet.has(b.aspect)) - Number(tokenSet.has(a.target) || tokenSet.has(a.aspect));
        return hitDiff !== 0 ? hitDiff : b.normalizedWeight - a.normalizedWeight;
      });

    const posPairCouplings = POS_ORDER.flatMap((srcPos) =>
      POS_ORDER.map((tgtPos) => ({
        pair: `${POS_META[srcPos].label} -> ${POS_META[tgtPos].label}`,
        weight: sig.posPairCoupling[`${srcPos}->${tgtPos}`] ?? 0,
      }))
    )
      .filter((p) => p.weight > 0)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 5);

    const multiHopTargets = Array.from(
      new Set([
        ...tokens.filter((t) => wordSet.has(t) && t !== selectedWord),
        ...sig.reliantPrimitives.filter((r) => r.shortestHops >= 2).slice(0, 3).map((r) => r.word),
      ])
    ).slice(0, 4);

    const multiHopPaths = multiHopTargets.flatMap((tgt) =>
      findExponentialPaths(model, selectedWord, tgt, Infinity, 1).map((p) => ({
        target: tgt,
        chain: p.nodes
          .map((n, idx) =>
            idx < p.aspects.length ? `${n} --[${p.aspects[idx]}]-->` : n
          )
          .join(' '),
        totalWeight: p.totalWeight,
      }))
    );

    const rankedPrimitives = sig.primitiveExpansion.rankedPrimitives
      .map((pId) => ({
        id: pId,
        label: PRIMITIVE_META[pId].label,
        data: sig.primitiveExpansion.primitives[pId],
        matched: tokenSet.has(pId) || tokenSet.has(PRIMITIVE_META[pId].label.toLowerCase()),
      }))
      .sort((a, b) => Number(b.matched) - Number(a.matched) || b.data.score - a.data.score)
      .slice(0, 4);

    const activeChannels = sig.aspectChannels
      .filter((ch) => ch.fundamentalOut > 0 || ch.exponentialOut > 0.005)
      .sort((a, b) => b.exponentialOut - a.exponentialOut)
      .slice(0, 3);

    const neighborWord =
      tokens.find((t) => wordSet.has(t) && t !== selectedWord) ?? sig.nearestNeighborFundamental;
    const neighborDef = model.wordMap[neighborWord]?.definition;

    const edgeTriples = directAspectEdges
      .slice(0, 5)
      .map(
        (e) =>
          `${selectedWord} --[${e.aspect}:${ASPECT_META[e.aspect as AspectType]?.label ?? e.aspect}]--> ${e.target} (${e.normalizedWeight.toFixed(2)})`
      )
      .join('; ');

    const channelLine = activeChannels
      .map(
        (ch) =>
          `${ch.aspect}(F=${ch.fundamentalOut.toFixed(2)}, e^aT=${ch.exponentialOut.toFixed(3)} -> ${ch.topTargets
            .slice(0, 2)
            .map((t) => `${t.targetWord}:${t.targetAspect}`)
            .join(', ')})`
      )
      .join(' | ');

    const primitiveLine = rankedPrimitives
      .map((p) => {
        const wts = p.data.witnesses.slice(0, 2).map((w) => w.word).join('/');
        return `${p.label} ${(p.data.score * 100).toFixed(0)}% (p${p.data.percentile}${wts ? `: ${wts}` : ''})`;
      })
      .join('; ');

    const blocks: string[] = [
      `${selectedWord} (${POS_META[wordObj.pos].label}: "${wordObj.definition}") -> [${sig.signatureCode}] | Centrality ${(sig.stationaryCentrality * 100).toFixed(2)}%, OutFlux ${sig.exponentialOutFlux.toFixed(3)}, InReliance ${sig.exponentialInReliance.toFixed(3)}.`,
      edgeTriples ? `k=1 aspect links: ${edgeTriples}.` : '',
      channelLine ? `e^(alpha*T) channels (k<=${maxOrder}, alpha=${alpha.toFixed(2)}): ${channelLine}.` : '',
      posPairCouplings.length
        ? `POS walk couplings: ${posPairCouplings.map((p) => `${p.pair}=${p.weight.toFixed(3)}`).join(', ')}.`
        : '',
      multiHopPaths.length
        ? `Multi-hop pathways: ${multiHopPaths.slice(0, 3).map((p) => `${p.chain} (${p.totalWeight.toFixed(3)})`).join(' | ')}.`
        : '',
      `Relational archetype ${sig.primitiveExpansion.relationalArchetype} (${DEPENDENCY_DIM_META[sig.primitiveExpansion.dominantDimension].label}): ${primitiveLine}.`,
      neighborWord
        ? `Neighbor metric: 1-hop "${sig.nearestNeighborFundamental}" (d=${sig.fundamentalSeparation.toFixed(3)}) vs overall "${sig.nearestNeighborOverall}" (d=${sig.overallSeparation.toFixed(3)})${
            neighborDef ? `; "${neighborWord}" = "${neighborDef}"` : ''
          }.`
        : '',
      sig.shortestCycle.length >= 2
        ? `Return cycle: ${sig.shortestCycle.join(' -> ')}.`
        : '',
    ];

    return blocks.filter(Boolean).join('\n\n');
  };

  const submitQuestion = (rawQ: string) => {
    const trimmed = rawQ.trim();
    if (!trimmed) return;
    const answer = synthesizeLocalMeshFlowAnswer(trimmed);
    if (!answer) return;

    const msgId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setMessages((prev) => [{ id: msgId, word: selectedWord, question: trimmed, answer }, ...prev]);
    setQuestion('');
  };

  const renderInteractiveProse = (text: string) => {
    const parts = text.split(/(\b[a-z]+\b)/gi);
    return parts.map((part, idx) => {
      const lower = part.toLowerCase();
      if (/^[a-z]+$/i.test(part) && wordSet.has(lower)) {
        const posColor = readableColor(POS_META[model.wordMap[lower].pos].color);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectWord(lower)}
            className="hover:underline font-medium cursor-pointer"
            style={{ color: posColor }}
          >
            {part}
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  if (!wordObj || !sig) return null;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
        <div>
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            Connection Flow Inquiry
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed">
            Trace how relational flow propagates through <span className="text-[var(--text-primary)] font-medium">{selectedWord}</span> across fundamental aspects, exponential cascades (k≤{maxOrder}), and return cycles.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Trace ${selectedWord}'s mesh flow...`}
            aria-label={`Trace ${selectedWord}'s connection flow across the mesh`}
            className="theme-input flex-1 px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={!question.trim()}
            className="theme-btn-primary px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            Trace
          </button>
        </form>

        <div className="space-y-1.5">
          <div className="text-[10px] font-mono text-[var(--text-muted)]">Suggested flow questions</div>
          {suggestedPrompts.map((promptText, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => submitQuestion(promptText)}
              className="w-full text-left px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              style={{ borderRadius: 'var(--radius-control)' }}
            >
              {promptText}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-xs text-[var(--text-muted)] leading-relaxed">
            Select a suggested query or enter words/primitives above to trace live closed-mesh pathways, POS couplings, and circular return dynamics.
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="p-3 theme-subcard space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-[11px] font-mono">
                <span className="text-[var(--accent-text)] font-medium">Mesh Flow: {msg.word}</span>
              </div>

              <div className="text-xs font-medium text-[var(--text-primary)]">{msg.question}</div>

              {msg.answer && (
                <div className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-line pt-2 border-t border-[var(--border-subtle)]">
                  {renderInteractiveProse(msg.answer)}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
