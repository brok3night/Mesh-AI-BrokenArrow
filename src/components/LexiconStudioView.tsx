import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { POS_META, POS_ORDER } from '../data/closedLexicon';
import { tokenizeDefinition } from '../engine/relationalMath';
import { useTheme } from '../theme/themeConfig';
import { LexiconWord, PartOfSpeech, RelationalMeshModel } from '../types/lexicon';

interface LexiconStudioViewProps {
  words: LexiconWord[];
  model: RelationalMeshModel;
  onUpdateDefinition: (word: string, newDef: string) => void;
  onAddWord: (word: string, pos: PartOfSpeech, definition: string) => void;
  onResetLexicon: () => void;
  onInspectInMesh: (word: string) => void;
}

export const LexiconStudioView: React.FC<LexiconStudioViewProps> = ({
  words,
  model,
  onUpdateDefinition,
  onAddWord,
  onResetLexicon,
  onInspectInMesh,
}) => {
  const { readableColor } = useTheme();
  const [editingWord, setEditingWord] = useState<string>(words[0]?.word ?? 'thing');
  const [draftDef, setDraftDef] = useState<string>(words[0]?.definition ?? '');

  const [newWordText, setNewWordText] = useState('');
  const [newWordPos, setNewWordPos] = useState<PartOfSpeech>('noun');
  const [newWordDef, setNewWordDef] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const wordSet = useMemo(() => new Set(words.map((w) => w.word)), [words]);

  const draftTokens = useMemo(() => tokenizeDefinition(draftDef), [draftDef]);
  const draftUnresolved = useMemo(
    () => draftTokens.filter((t) => !wordSet.has(t)),
    [draftTokens, wordSet]
  );

  const handleSelectEditWord = (w: LexiconWord) => {
    setEditingWord(w.word);
    setDraftDef(w.definition);
  };

  const handleSaveEdit = () => {
    if (draftTokens.length === 0) return;
    onUpdateDefinition(editingWord, draftTokens.join(' '));
  };

  const handleCreateWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newWordText.trim().toLowerCase().replace(/[^a-z]/g, '');
    const defTokens = tokenizeDefinition(newWordDef);
    if (!clean) {
      setFormError('Enter a single alphabetic word.');
      return;
    }
    if (wordSet.has(clean)) {
      setFormError(`"${clean}" already exists in the closed word set.`);
      return;
    }
    if (defTokens.length === 0) {
      setFormError('Provide a definition composed of closed-set words.');
      return;
    }
    setFormError(null);
    onAddWord(clean, newWordPos, defTokens.join(' '));
    setEditingWord(clean);
    setDraftDef(defTokens.join(' '));
    setNewWordText('');
    setNewWordDef('');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[var(--bg-canvas)] p-6">
      <div className="max-w-[1360px] mx-auto space-y-6">
        <div className="theme-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Circular Closed-Vocabulary Studio
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Edit definitions or extend the closed word ring and observe live recomputation of fundamental, exponential, and global overall signatures.
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className="font-mono tabular-nums text-xs text-right">
              <div className="text-[var(--text-muted)]">Closure Verification</div>
              <div
                className="font-semibold"
                style={{
                  color:
                    model.closure.closurePercent === 100
                      ? 'var(--tone-emerald)'
                      : 'var(--tone-amber)',
                }}
              >
                {model.closure.closurePercent.toFixed(1)}% ({model.closure.resolvedTokens}/{model.closure.totalTokens} tokens)
              </div>
            </div>
            <button
              type="button"
              onClick={onResetLexicon}
              className="theme-btn-secondary px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore 350-Word Core
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 theme-card overflow-hidden flex flex-col max-h-[620px]">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Closed Defining Words ({words.length})
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Click any row to edit definition
              </span>
            </div>

            <div className="overflow-y-auto flex-1">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] text-left">
                  <tr>
                    <th className="py-2 px-4 font-medium">Word</th>
                    <th className="py-2 px-2 font-medium">Class</th>
                    <th className="py-2 px-3 font-medium">Circular Definition</th>
                    <th className="py-2 px-3 font-medium text-right">Sig Code</th>
                    <th className="py-2 px-4 font-medium text-right">Cycle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {words.map((w) => {
                    const sig = model.signatures[w.word];
                    const isEditing = editingWord === w.word;
                    return (
                      <tr
                        key={w.word}
                        onClick={() => handleSelectEditWord(w)}
                        className={`cursor-pointer transition-colors ${
                          isEditing ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <td className="py-2 px-4 font-semibold text-[var(--text-primary)]">{w.word}</td>
                        <td className="py-2 px-2 font-mono text-[11px]" style={{ color: readableColor(POS_META[w.pos].color) }}>
                          {POS_META[w.pos].short}
                        </td>
                        <td className="py-2 px-3 text-[var(--text-secondary)]">{w.definition}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--text-muted)]">
                          {sig?.signatureCode}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                          {sig && sig.shortestCycle.length >= 2 ? `${sig.shortestCycle.length - 1}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="theme-card p-5">
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Edit Definition: “{editingWord}”
                </h3>
                <button
                  type="button"
                  onClick={() => onInspectInMesh(editingWord)}
                  className="text-xs text-[var(--accent-text)] hover:underline cursor-pointer"
                >
                  Open in Mesh
                </button>
              </div>

              <textarea
                rows={3}
                value={draftDef}
                onChange={(e) => setDraftDef(e.target.value)}
                aria-label="Edit circular definition"
                className="theme-input w-full p-2.5 text-sm"
              />

              <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
                {draftTokens.map((tok, idx) => (
                  <span
                    key={`${tok}-${idx}`}
                    className={`font-mono ${wordSet.has(tok) ? '' : 'underline'}`}
                    style={{
                      color: wordSet.has(tok) ? 'var(--tone-emerald)' : 'var(--tone-rose)',
                    }}
                  >
                    {tok}
                  </span>
                ))}
              </div>

              {draftUnresolved.length > 0 && (
                <p className="mt-2 text-xs" style={{ color: 'var(--tone-amber)' }}>
                  Out-of-set tokens ({draftUnresolved.join(', ')}) reduce circular closure below 100%.
                </p>
              )}

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  {draftTokens.length - draftUnresolved.length}/{draftTokens.length} closed tokens
                </span>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="theme-btn-primary px-4 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Apply Definition
                </button>
              </div>
            </div>

            <form
              onSubmit={handleCreateWord}
              className="theme-card p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Add Word to Closed Ring
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-word-input" className="block text-[11px] text-[var(--text-muted)] mb-1">
                    Word
                  </label>
                  <input
                    id="new-word-input"
                    type="text"
                    value={newWordText}
                    onChange={(e) => setNewWordText(e.target.value)}
                    placeholder="e.g. light"
                    className="theme-input w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="new-pos-select" className="block text-[11px] text-[var(--text-muted)] mb-1">
                    Grammatical Class
                  </label>
                  <select
                    id="new-pos-select"
                    value={newWordPos}
                    onChange={(e) => setNewWordPos(e.target.value as PartOfSpeech)}
                    className="theme-input w-full px-2.5 py-1.5 text-xs"
                  >
                    {POS_ORDER.map((pos) => (
                      <option key={pos} value={pos}>
                        {POS_META[pos].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-def-input" className="block text-[11px] text-[var(--text-muted)] mb-1">
                  Definition (use words from the closed set)
                </label>
                <input
                  id="new-def-input"
                  type="text"
                  value={newWordDef}
                  onChange={(e) => setNewWordDef(e.target.value)}
                  placeholder="e.g. force to make thing clear to eye"
                  className="theme-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>

              {formError && <p className="text-xs" style={{ color: 'var(--tone-rose)' }}>{formError}</p>}

              <button
                type="submit"
                className="theme-btn-secondary w-full py-2 px-3 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Insert Into Closed Mesh
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
