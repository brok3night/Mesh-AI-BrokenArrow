import { MeshFunctionAxis, MeshFunctionalRoleSpec, NexusMeshId } from '../types/system';

export const MESH_FUNCTION_AXIS_ORDER: MeshFunctionAxis[] = [
  'collective',
  'algorithmic',
  'relational',
  'temporal',
  'accumulative',
];

export const MESH_FUNCTION_AXIS_META: Record<
  MeshFunctionAxis,
  { label: string; shortLabel: string; description: string }
> = {
  collective: {
    label: 'Collective',
    shortLabel: 'Collective',
    description: 'Distinct contribution to the unified whole without duplicating peer meshes',
  },
  algorithmic: {
    label: 'Algorithmic',
    shortLabel: 'Algorithmic',
    description: 'Concrete mathematical, grammatical, or structural procedure executed',
  },
  relational: {
    label: 'Relational',
    shortLabel: 'Relational',
    description: 'Specific class of links, tensors, invariants, or couplings preserved',
  },
  temporal: {
    label: 'Temporal',
    shortLabel: 'Temporal',
    description: 'Native time horizon: instantaneous turn, walk depth k, multi-turn, or continuous t',
  },
  accumulative: {
    label: 'Accumulative',
    shortLabel: 'Accumulative',
    description: 'What compounds and persists across inquiries versus what remains stateless',
  },
};

export const MESH_FUNCTIONAL_ROLE_SPECS: MeshFunctionalRoleSpec[] = [
  {
    meshId: 'system',
    label: 'System Mesh',
    shortLabel: 'System',
    rank: 0,
    hubRole: 'primary_orchestrator',
    hubRoleLabel: 'Primary Orchestration Hub',
    accentColor: '#38BDF8',
    canonicalFocusNode: 'orchestrate',
    oneLineMandate:
      'Parses linguistic intent, gates constraints and contradictions, and routes every inquiry across the dual-hub pipeline.',
    axes: {
      collective: {
        headline: 'Intent & Routing Coordinator',
        detail:
          'Serves as the single entry nexus converting unstructured questions into typed goals, negation/condition flags, and cross-mesh delegation directives.',
        horizonTag: 'Nexus hub',
      },
      algorithmic: {
        headline: 'Clause Parsing & Dispatch',
        detail:
          'Runs syntactic parsing via compromise, lexical grounding, interrogative-to-aspect bias mapping, and System-to-Behaviors directed path selection.',
        horizonTag: 'Parse → dispatch',
      },
      relational: {
        headline: 'Goal-to-Rule Bindings',
        detail:
          'Maintains links between interrogatives, connectives (if, because, without), modals, and executable operator verbs governing downstream constraints.',
        horizonTag: 'Intent ↔ rule',
      },
      temporal: {
        headline: 'Synchronized Turn Clock',
        detail:
          'Operates across the discrete turn lifecycle—initiating parse, ordering stage execution (1–7), and triggering final synthesis closure.',
        horizonTag: 'Per-turn sequence',
      },
      accumulative: {
        headline: 'Delegation & Policy Refinement',
        detail:
          'Retains realized cross-mesh trigger links and Self-DAMP-steered focus preferences while keeping each incoming query parse cleanly isolated.',
        horizonTag: 'Policy links',
      },
    },
    distinctFromOthers:
      'Does not store world definitions (Definitional), execute spectral/tensor signature inversions alone (Behaviors), verify 5-invariant identityhood (Identity), or render final clause grammar (Speech).',
    inputsFrom: ['damp', 'identity', 'speech', 'behaviors'],
    outputsTo: ['behaviors', 'definitional', 'identity', 'speech', 'damp', 'audio'],
  },
  {
    meshId: 'behaviors',
    label: 'Behaviors Mesh',
    shortLabel: 'Behaviors',
    rank: 1,
    hubRole: 'operational_coordinator',
    hubRoleLabel: 'Operational Reasoning Hub',
    accentColor: '#10B981',
    canonicalFocusNode: 'cascade',
    oneLineMandate:
      'Supplies executable relational operators, 6×6 aspect-pair transduction, polarity shifts, and rational algorithm strategies that power every other mesh.',
    axes: {
      collective: {
        headline: 'Executable Strategy Coordinator',
        detail:
          'Co-leads with System by turning abstract question intent into concrete operational signatures (inversion, ablation, convergence, harmonic mapping, recursion).',
        horizonTag: 'Algorithm hub',
      },
      algorithmic: {
        headline: 'Tensor Transduction & Operator Selection',
        detail:
          'Scores aspect-to-aspect couplings, resolves stored operation signatures, computes gradual inversion duals, and grants/modulates Identity readiness.',
        horizonTag: 'Operator dispatch',
      },
      relational: {
        headline: 'Aspect-Pair & Primitive Mechanics',
        detail:
          'Encodes relationships between the 6 aspects, 12 relational primitives, 5 behavioral polarities (unifying, bridging, differentiating, cyclic, privative), and target manifolds.',
        horizonTag: '6×6 tensor + 12 prims',
      },
      temporal: {
        headline: 'Multi-Order Walk Horizon (k)',
        detail:
          'Governs depth expansion across walk orders k = 1…maxOrder, deciding whether a problem requires local 1-hop adjacency or deep multi-hop emergence.',
        horizonTag: 'Depth k=1…4',
      },
      accumulative: {
        headline: 'Stored Operation Signature Library',
        detail:
          'Compounds reusable user-stored and learned operation signatures alongside Self-DAMP-recommended next behavior adaptations across turns.',
        horizonTag: 'Signature bank',
      },
    },
    distinctFromOthers:
      'Does not parse English phrasing (System), house domain facts (Definitional), assert subjective first-person reality (Identity), track multi-turn pronoun references (DAMP), or plot waveforms (Audio).',
    inputsFrom: ['system', 'identity', 'definitional'],
    outputsTo: ['definitional', 'identity', 'system', 'speech', 'damp', 'audio'],
  },
  {
    meshId: 'definitional',
    label: 'Definitional Mesh',
    shortLabel: 'Definitional',
    rank: 2,
    hubRole: 'coordinated_domain',
    hubRoleLabel: 'Semantic Substrate',
    accentColor: '#F59E0B',
    canonicalFocusNode: 'eye',
    oneLineMandate:
      'Holds the 100%-closed circular semantic vocabulary where every concept is grounded strictly through mutual definitions and multi-order matrix walks.',
    axes: {
      collective: {
        headline: 'Grounded Meaning Substrate',
        detail:
          'Supplies the objective conceptual territory that System queries, Behaviors operates on, Identity audits, and Speech articulates.',
        horizonTag: 'World lexicon',
      },
      algorithmic: {
        headline: 'Closed Matrix Exponential e^(αA)',
        detail:
          'Computes fundamental adjacency, exponential multi-order cascades, shortest cycles, ablation impact, convergence hubs, and opposition pairs.',
        horizonTag: 'e^(αA) graph math',
      },
      relational: {
        headline: 'Concept-to-Concept Mutual Closure',
        detail:
          'Preserves directed definitional dependencies (genus, actant, instrument, modifier, causal, relator) where zero external dangling words exist.',
        horizonTag: 'Circular lexicon',
      },
      temporal: {
        headline: 'Structural Co-Presence & Path Distance',
        detail:
          'Largely timeless/quasi-static structural manifold; temporal change enters only through walk order k and deliberate lexicon or realized-edge updates.',
        horizonTag: 'Quasi-static',
      },
      accumulative: {
        headline: 'Persistent Realized Knowledge Graph',
        detail:
          'Accumulates newly discovered nodal connections, user-edited definitions, and correlated cross-domain laws without erasing core closure.',
        horizonTag: 'Additive closure',
      },
    },
    distinctFromOthers:
      'Does not decide reasoning strategy (Behaviors), parse user intent (System), enforce grammatical inflection (Speech), carry conversation turn state (DAMP), or represent time-domain audio (Audio).',
    inputsFrom: ['system', 'behaviors'],
    outputsTo: ['behaviors', 'identity', 'speech', 'damp', 'audio'],
  },
  {
    meshId: 'identity',
    label: 'Identity Mesh',
    shortLabel: 'Identity',
    rank: 3,
    hubRole: 'coordinated_domain',
    hubRoleLabel: 'Invariant Audit & Control',
    accentColor: '#FB7185',
    canonicalFocusNode: 'identity',
    oneLineMandate:
      'Audits whether grounded entities satisfy 5 objective structural invariants, voices subjective reality, and feeds executive control signals back to Behaviors.',
    axes: {
      collective: {
        headline: 'Coherence & Integrity Governor',
        detail:
          'Prevents hallucinated or contradictory framing by verifying self-closure, boundary distinction, grounding, reciprocity, and constitutive efficacy.',
        horizonTag: '5-invariant audit',
      },
      algorithmic: {
        headline: 'Invariant Scoring & Executive Control',
        detail:
          'Transforms objective cycle/separation/root metrics into 5 requirement scores, selects a control mode (compensatory, boundary, reciprocity, homeostatic), and adjusts Behaviors gain.',
        horizonTag: 'Audit → control',
      },
      relational: {
        headline: 'Objective-to-Subjective Coupling',
        detail:
          'Binds quantitative graph invariants to first-person perspectival claims and regulates which behavioral operators should be amplified or inhibited.',
        horizonTag: 'Object ↔ subject',
      },
      temporal: {
        headline: 'Persistence Across Perturbation',
        detail:
          'Evaluates whether an entity remains coherently itself under ablation, negation, and cross-turn questioning rather than tracking sentence order.',
        horizonTag: 'Invariance span',
      },
      accumulative: {
        headline: 'Stability Profile & Control Calibration',
        detail:
          'Compares weakest invariant deficits over time so executive control directives steadily stabilize recurring reasoning weaknesses.',
        horizonTag: 'Drift calibration',
      },
    },
    distinctFromOthers:
      'Does not construct general syntactic clauses (Speech), store broad domain vocabulary (Definitional), or compute Fourier waveforms (Audio); it strictly judges coherence and steers control posture.',
    inputsFrom: ['definitional', 'behaviors', 'system'],
    outputsTo: ['behaviors', 'speech', 'damp'],
  },
  {
    meshId: 'speech',
    label: 'Speech Mesh',
    shortLabel: 'Speech',
    rank: 4,
    hubRole: 'coordinated_domain',
    hubRoleLabel: 'Realization & Syntax Audit',
    accentColor: '#22D3EE',
    canonicalFocusNode: 'syntax',
    oneLineMandate:
      'Transforms grounded relational truths and reality posture into grammatically verified, clearly structured English clause frames.',
    axes: {
      collective: {
        headline: 'Communicative Output Realizer',
        detail:
          'Ensures insights forged by the internal meshes emerge as clear, accurate, role-aligned human prose rather than raw graph triples.',
        horizonTag: 'Expression layer',
      },
      algorithmic: {
        headline: 'Slot Binding & Grammar Audit',
        detail:
          'Maps subject, verb, object, mediator, voice, polarity, and constraint slots through interconnected syntax rules and verifies structural agreement.',
        horizonTag: 'Rule realization',
      },
      relational: {
        headline: 'Semantic-to-Syntactic Alignment',
        detail:
          'Connects conceptual roles (agent/instrument/constraint) to clause frame syntax, agreement, tense, negation marking, and clarity rules.',
        horizonTag: 'Role ↔ clause',
      },
      temporal: {
        headline: 'Linear Utterance Ordering',
        detail:
          'Operates in linear clause-production order (subject → predicate → object → qualifier) strictly inside the current turn emission.',
        horizonTag: 'Linear sentence',
      },
      accumulative: {
        headline: 'Rule-Chain Verification Feedback',
        detail:
          'Returns pass/check grammar audits to System; remains deliberately stateless about prior turns unless DAMP supplies discourse context.',
        horizonTag: 'Stateless surface',
      },
    },
    distinctFromOthers:
      'Does not invent conceptual truth (Definitional), retain multi-turn memory (DAMP), pick reasoning algorithms like inversion or abduction (Behaviors), or judge entity coherence (Identity).',
    inputsFrom: ['identity', 'system', 'behaviors', 'definitional', 'damp'],
    outputsTo: ['system', 'damp', 'audio'],
  },
  {
    meshId: 'damp',
    label: 'DAMP Mesh',
    shortLabel: 'DAMP',
    rank: 5,
    hubRole: 'coordinated_domain',
    hubRoleLabel: 'Acyclic Context & Continuance',
    accentColor: '#A78BFA',
    canonicalFocusNode: 'damp',
    oneLineMandate:
      'Locks identity-relative reasoning inside a verified Directed Acyclic Graph (DAG) and carries resolved multi-turn discourse context forward.',
    axes: {
      collective: {
        headline: 'Contextual Continuity Spine',
        detail:
          'Prevents conversational amnesia and circular reasoning loops by enforcing acyclic causality and linking follow-up references across turns.',
        horizonTag: 'DAG + memory',
      },
      algorithmic: {
        headline: 'DAG Verification & Reference Carryover',
        detail:
          'Constructs ranked connective paths across meshes, validates acyclicity, resolves pronouns/deictic references ("it", "that", "earlier"), and computes relevance gating.',
        horizonTag: 'Topological DAG',
      },
      relational: {
        headline: 'Identity-Relative Turn Bridges',
        detail:
          'Links prior entities, conclusions, and anchor weights from earlier exchanges into the active turn while scoring each mesh’s relative alignment.',
        horizonTag: 'Turn_t-1 → Turn_t',
      },
      temporal: {
        headline: 'Multi-Turn Discourse Horizon',
        detail:
          'Owns longitudinal exchange time across sequential user-assistant turns, ordering cause before effect without illegal feedback cycles inside a snapshot.',
        horizonTag: 'Multi-turn arc',
      },
      accumulative: {
        headline: 'Exchange History & Anchored Context',
        detail:
          'Directly accumulates carried anchors, resolved prior references, and turn-by-turn connective profiles—serving as the system’s primary short-to-mid-term context store.',
        horizonTag: 'Growing thread',
      },
    },
    distinctFromOthers:
      'Does not perform syntactic clause formatting (Speech), define timeless lexical meaning (Definitional), or synthesize continuous spectral signals (Audio); it strictly manages acyclic order and multi-turn context.',
    inputsFrom: ['identity', 'system', 'behaviors', 'definitional', 'speech'],
    outputsTo: ['audio', 'system', 'speech'],
  },
  {
    meshId: 'audio',
    label: 'Audio Output Mesh',
    shortLabel: 'Audio',
    rank: 6,
    hubRole: 'coordinated_domain',
    hubRoleLabel: 'Linear Signal & Spectral Output',
    accentColor: '#2DD4BF',
    canonicalFocusNode: 'sound',
    oneLineMandate:
      'Models sound and signals purely through piecewise-linear time/experience geometry and converts vibrational comprehension into audible Fourier spectral audio.',
    axes: {
      collective: {
        headline: 'Sensory-Temporal Projection Output',
        detail:
          'Translates abstract relational transitions, polarity inversions, and vibrational inquiries into legible linear waveforms and playable harmonic spectra.',
        horizonTag: 'Signal output',
      },
      algorithmic: {
        headline: 'Piecewise-Linear Curve & 16-Partial FFT',
        detail:
          'Builds explicit dy/dt linear segments with zero-crossings and leaky experiential envelope E(t), then decomposes y(t) into 16 Fourier harmonics for Web Audio PeriodicWave playback.',
        horizonTag: 'dy/dt + Fourier',
      },
      relational: {
        headline: 'Sound-Signal-Time-Experience Coupling',
        detail:
          'Relates amplitude polarity, slope steepness, silence contrast, echo retention, and vibrational concepts to normalized signal vertices.',
        horizonTag: 'Signal ↔ experience',
      },
      temporal: {
        headline: 'Continuous Normalized Time t ∈ [0, 1]',
        detail:
          'Operates directly in continuous experiential signal time with onset, rise, peak, crossing, sustain, decay, and release phases plus real-time playhead synchronization.',
        horizonTag: 'Continuous t∈[0,1]',
      },
      accumulative: {
        headline: 'Leaky Experiential Envelope E(t)',
        detail:
          'Integrates prior signal energy forward within a single waveform curve so earlier peaks color later decay without leaking stale audio state across unrelated prompts.',
        horizonTag: 'Within-signal E(t)',
      },
    },
    distinctFromOthers:
      'Does not orchestrate queries (System), manage multi-turn prose context (DAMP), audit entity selfhood (Identity), or define non-acoustic world concepts (Definitional).',
    inputsFrom: ['damp', 'definitional', 'behaviors', 'speech'],
    outputsTo: ['system'],
  },
];

export const MESH_ROLE_MAP: Record<NexusMeshId, MeshFunctionalRoleSpec> = Object.fromEntries(
  MESH_FUNCTIONAL_ROLE_SPECS.map((spec) => [spec.meshId, spec])
) as Record<NexusMeshId, MeshFunctionalRoleSpec>;
