export const GITHUB_REPO_URL = 'https://github.com/Annshul268/Memo-exi';

export interface LifecycleStage {
  id: string;
  step: string;
  title: string;
  moduleRef: string;
  origin: 'MEMCON Inspired' | 'Proposed Extension';
  summary: string;
  inputSpec: string;
  outputSpec: string;
  mechanism: string;
}

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    id: 'input',
    step: '01',
    title: 'Experience Input',
    moduleRef: 'Agent Interaction',
    origin: 'MEMCON Inspired',
    summary:
      'Captures raw task execution traces, tool errors, solutions, and architectural decisions from an LLM agent episode.',
    inputSpec: 'Raw agent observation, task phase, execution outcome',
    outputSpec: 'Buffered interaction trace',
    mechanism: 'Intercepts agent step outputs without altering the underlying LLM weights.',
  },
  {
    id: 'extraction',
    step: '02',
    title: 'Memory Extraction',
    moduleRef: 'Module A',
    origin: 'Proposed Extension',
    summary:
      'Filters noise and distills reusable titles, domain groups, tags, and typed memory payloads (problem, solution, decision, plan).',
    inputSpec: 'Raw interaction trace',
    outputSpec: 'Structured candidate memory + 256-dim semantic embedding',
    mechanism: 'Configurable LLM extractor or deterministic zero-key heuristic parser in demo mode.',
  },
  {
    id: 'formation',
    step: '03',
    title: 'Memory Formation',
    moduleRef: 'Module A',
    origin: 'Proposed Extension',
    summary:
      'Persists newly discovered knowledge incrementally in SQLite with initial importance, usefulness, and version v1 snapshot.',
    inputSpec: 'Structured candidate memory',
    outputSpec: 'Persistent MemoryItem (v1) + Version Snapshot',
    mechanism: 'Atomic SQLite transaction writing both current record and immutable version history.',
  },
  {
    id: 'relations',
    step: '04',
    title: 'Relationship Detection',
    moduleRef: 'Module B / Graph',
    origin: 'Proposed Extension',
    summary:
      'Discovers semantic neighbors and creates typed edges (SOLVES, CAUSED_BY, DEPENDS_ON, SIMILAR_TO, SUPERSEDES).',
    inputSpec: 'New memory embedding + active memory vectors',
    outputSpec: 'Typed weighted Knowledge Graph edges',
    mechanism: 'Hybrid cosine + canonical token overlap scoring with type-aware edge inference.',
  },
  {
    id: 'updating',
    step: '05',
    title: 'Memory Updating',
    moduleRef: 'Module B & C',
    origin: 'Proposed Extension',
    summary:
      'Detects near-duplicates and contradicting directives; updates existing records in-place and bumps temporal version instead of duplicating.',
    inputSpec: 'Candidate memory vs. active neighbor (> threshold)',
    outputSpec: 'Updated memory (v+1) + contradiction resolution log',
    mechanism: 'Polarity/parameter contradiction detector + immutable version append.',
  },
  {
    id: 'consolidation',
    step: '06',
    title: 'Consolidation',
    moduleRef: 'Module D',
    origin: 'MEMCON Inspired',
    summary:
      'Merges overlapping episodic records in a domain group into a synthesized higher-level knowledge node with DERIVED_FROM lineage.',
    inputSpec: 'Cluster of related active memories',
    outputSpec: 'Synthesized knowledge node + DERIVED_FROM edges',
    mechanism: 'Extends MEMCON CONSOLIDATE action with explicit graph provenance.',
  },
  {
    id: 'retention',
    step: '07',
    title: 'Retention / Forgetting',
    moduleRef: 'Module E',
    origin: 'MEMCON Inspired',
    summary:
      'Scores each active memory using importance, exponential recency decay, access frequency, and usefulness; archives or prunes low-value items.',
    inputSpec: 'Active memories + temporal decay lambda',
    outputSpec: 'Retention scores R(m) & archived/retained states',
    mechanism: 'Configurable composite policy: R(m) = 0.35·I + 0.30·exp(-λΔt) + 0.20·F + 0.15·U.',
  },
  {
    id: 'retrieval',
    step: '08',
    title: 'Contextual Retrieval',
    moduleRef: 'Module F',
    origin: 'MEMCON Inspired',
    summary:
      'Selects memories using semantic, temporal, graph-hybrid, or UCB contextual bandit policies with full score explainability.',
    inputSpec: 'Task query, phase, stuck flag, strategy',
    outputSpec: 'Ranked memories + RecallExplanation breakdown',
    mechanism: 'Blends MEMCON UCB1 state-action policy with 1-hop graph propagation.',
  },
  {
    id: 'interaction',
    step: '09',
    title: 'Future Agent Interaction',
    moduleRef: 'Context Injection',
    origin: 'MEMCON Inspired',
    summary:
      'Injects compact, high-signal memories and plans into the next LLM agent prompt and updates access timestamps and bandit rewards.',
    inputSpec: 'Explained recalled memories + task outcome',
    outputSpec: 'Updated access_count, last_accessed_at, UCB reward',
    mechanism: 'Closes the continual feedback loop across multi-episode execution.',
  },
];

export interface FeatureCardSpec {
  id: string;
  module: string;
  title: string;
  whatItDoes: string;
  contribution: string;
  badge: string;
}

export const CONTINUAL_FEATURES: FeatureCardSpec[] = [
  {
    id: 'incremental',
    module: 'Module A',
    title: 'Incremental Memory Learning',
    whatItDoes:
      'Extracts structured experiences, problems, solutions, decisions, and plans from raw agent interactions and stores them incrementally with semantic embeddings.',
    contribution:
      'Allows agents to accumulate reusable knowledge continuously across sessions without retraining or overwriting prior context.',
    badge: 'Formation',
  },
  {
    id: 'adaptive-update',
    module: 'Module B',
    title: 'Adaptive Memory Updating',
    whatItDoes:
      'Checks incoming experiences against active memories using semantic and lexical similarity to update matching records in-place rather than creating clutter.',
    contribution:
      'Mitigates store bloat and context dilution as task streams grow over long horizons.',
    badge: 'Deduplication',
  },
  {
    id: 'temporal-tracking',
    module: 'Module C',
    title: 'Temporal Memory Tracking',
    whatItDoes:
      'Records creation timestamps, last-updated timestamps, last-accessed timestamps, and access frequency on every memory item.',
    contribution:
      'Enables recency-weighted retrieval and differentiates actively relied-upon knowledge from stale artifacts.',
    badge: 'Temporal',
  },
  {
    id: 'contradiction',
    module: 'Module B',
    title: 'Contradiction Resolution',
    whatItDoes:
      'Detects opposing directives, explicit revision markers, or changed numeric parameters between old and new memories and records SUPERSEDES / UPDATED_BY links.',
    contribution:
      'Prevents agents from acting on obsolete or conflicting instructions after system policies or fixes change.',
    badge: 'Consistency',
  },
  {
    id: 'consolidation',
    module: 'Module D',
    title: 'Memory Consolidation',
    whatItDoes:
      'Synthesizes clusters of related memories within a domain group into higher-level knowledge nodes linked via DERIVED_FROM provenance edges.',
    contribution:
      'Compresses redundant episodic traces into compact, generalizable abstractions that consume fewer prompt tokens.',
    badge: 'Synthesis',
  },
  {
    id: 'forgetting',
    module: 'Module E',
    title: 'Adaptive Forgetting',
    whatItDoes:
      'Evaluates a composite retention score combining importance, exponential temporal decay, access frequency, and usefulness to archive or prune low-value entries.',
    contribution:
      'Keeps retrieval precision high over extended deployments via transparent, configurable retention policies.',
    badge: 'Retention',
  },
  {
    id: 'retrieval',
    module: 'Module F',
    title: 'Context-Aware Retrieval',
    whatItDoes:
      'Supports semantic, temporal, graph-hybrid, and MEMCON-inspired UCB contextual bandit retrieval with per-result score breakdowns.',
    contribution:
      'Explains why each memory was surfaced and adapts retrieval depth and graph expansion to task state.',
    badge: 'Explainable',
  },
  {
    id: 'versioning',
    module: 'Module C',
    title: 'Memory Versioning',
    whatItDoes:
      'Maintains an immutable append-only snapshot chain in memory_versions for every creation, update, contradiction resolution, consolidation, and archival.',
    contribution:
      'Makes agent knowledge evolution auditable, reversible, and inspectable across research evaluations.',
    badge: 'Auditability',
  },
];

export interface ArchitectureLayer {
  id: number;
  name: string;
  role: string;
  origin: 'MEMCON Core' | 'Hybrid Bridge' | 'Continual Extension';
  details: string;
  components: string[];
}

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: 1,
    name: 'LLM Agent Layer',
    role: 'Executes reasoning, tool calls, and multi-step tasks',
    origin: 'MEMCON Core',
    details:
      'Produces task observations, encounters errors/stuck states, and consumes injected memory context. Supports configurable external LLMs or zero-key local demo mode.',
    components: ['Task State (phase, stuck)', 'Tool Execution Traces', 'Provider Abstraction'],
  },
  {
    id: 2,
    name: 'Experience Extraction Layer',
    role: 'Transforms raw interaction logs into structured candidate memories',
    origin: 'Continual Extension',
    details:
      'Identifies memory type (experience, problem, solution, decision, knowledge, plan), extracts concise titles and tags, and computes 256-dim embeddings.',
    components: ['Structured Extractor', 'Domain Group Classifier', 'Embedding Generator'],
  },
  {
    id: 3,
    name: 'Continual Memory Manager',
    role: 'Orchestrates formation, deduplication, updates, and lifecycle transitions',
    origin: 'Hybrid Bridge',
    details:
      'Coordinates duplicate matching, contradiction detection, version increments, and safe terminal DSL command execution.',
    components: ['Duplicate Matcher', 'Contradiction Detector', 'AST Command Dispatcher'],
  },
  {
    id: 4,
    name: 'Temporal Memory Store',
    role: 'Persists structured records and immutable temporal version chains',
    origin: 'Continual Extension',
    details:
      'SQLite-backed storage preserving created_at, updated_at, last_accessed_at, access_count, and full memory_versions audit snapshots.',
    components: ['SQLite Metadata Store', 'memory_versions Table', 'Operation Audit Logs'],
  },
  {
    id: 5,
    name: 'Knowledge Graph',
    role: 'Models typed semantic and causal relationships across memories',
    origin: 'Continual Extension',
    details:
      'Maintains directed weighted edges (SOLVES, CAUSED_BY, DEPENDS_ON, SIMILAR_TO, UPDATED_BY, SUPERSEDES, DERIVED_FROM) for relational reasoning.',
    components: ['Typed Edge Store', '1-Hop Neighbor Expansion', 'Lineage Provenance'],
  },
  {
    id: 6,
    name: 'Adaptive Retrieval Engine',
    role: 'Decides when, how, and what memories to surface with explanations',
    origin: 'MEMCON Core',
    details:
      'Combines MEMCON-inspired UCB1 contextual bandit action selection with multi-factor semantic, temporal, importance, and graph-boost scoring.',
    components: ['UCB1 Bandit Policy', 'Multi-Factor Scorer', 'Explainability Trace'],
  },
  {
    id: 7,
    name: 'Consolidation & Retention Controller',
    role: 'Synthesizes overlapping clusters and enforces forgetting policies',
    origin: 'Hybrid Bridge',
    details:
      'Extends MEMCON CONSOLIDATE and FORGET actions with cluster synthesis and composite temporal decay scoring R(m).',
    components: ['Cluster Synthesizer', 'Composite Decay Scorer', 'Archival Policy Engine'],
  },
  {
    id: 8,
    name: 'Context Injection Layer',
    role: 'Delivers compact, high-relevance context and plans to the agent',
    origin: 'MEMCON Core',
    details:
      'Formats recalled memories, causal neighbors, and reusable plans for subsequent agent steps while feeding back access & reward signals.',
    components: ['Plan / Solution Injection', 'Access Counter Feedback', 'Bandit Reward Update'],
  },
];

export type ComparisonStatus =
  | 'Supported'
  | 'Extended'
  | 'Proposed'
  | 'Under Evaluation';

export interface ComparisonRow {
  capability: string;
  rag: { status: ComparisonStatus; note: string };
  graph: { status: ComparisonStatus; note: string };
  memcon: { status: ComparisonStatus; note: string };
  proposed: { status: ComparisonStatus; note: string };
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    capability: 'Memory formation',
    rag: { status: 'Supported', note: 'Chunked text ingestion into vector index' },
    graph: { status: 'Supported', note: 'Entity and relation extraction into graph nodes' },
    memcon: { status: 'Supported', note: 'Wraps backend formation within agent episodes' },
    proposed: { status: 'Extended', note: 'Typed multi-category extraction + duplicate check' },
  },
  {
    capability: 'Memory updating',
    rag: { status: 'Under Evaluation', note: 'Typically append-only unless re-indexed externally' },
    graph: { status: 'Supported', note: 'Node/edge property updates in graph backends' },
    memcon: { status: 'Supported', note: 'Delegates updates to wrapped memory backend' },
    proposed: { status: 'Proposed', note: 'In-place semantic merge + contradiction resolution' },
  },
  {
    capability: 'Temporal tracking',
    rag: { status: 'Under Evaluation', note: 'Optional metadata filtering if configured' },
    graph: { status: 'Supported', note: 'Timestamp properties on nodes/edges when modeled' },
    memcon: { status: 'Supported', note: 'Tracks task step phase and store size in MDP state' },
    proposed: { status: 'Proposed', note: 'Created, updated, last-accessed & exponential decay' },
  },
  {
    capability: 'Relationship management',
    rag: { status: 'Under Evaluation', note: 'Flat vector similarity without explicit edge types' },
    graph: { status: 'Supported', note: 'Typed graph edges (e.g., SOLVES, CAUSED_BY)' },
    memcon: { status: 'Supported', note: 'Backend-agnostic; operates over graph stores too' },
    proposed: { status: 'Extended', note: '7 typed relations + auto-discovery + provenance' },
  },
  {
    capability: 'Consolidation',
    rag: { status: 'Under Evaluation', note: 'Not native to standard vector RAG pipelines' },
    graph: { status: 'Supported', note: 'Supported in sleep/background graph agents' },
    memcon: { status: 'Supported', note: 'Learned CONSOLIDATE action in MDP action space' },
    proposed: { status: 'Extended', note: 'Cluster synthesis with DERIVED_FROM lineage links' },
  },
  {
    capability: 'Forgetting',
    rag: { status: 'Under Evaluation', note: 'Manual TTL or external index pruning' },
    graph: { status: 'Supported', note: 'Redundancy pruning in graph maintenance routines' },
    memcon: { status: 'Supported', note: 'Learned FORGET action in MDP control loop' },
    proposed: { status: 'Extended', note: 'Composite R(m) scoring with safe archival policy' },
  },
  {
    capability: 'Adaptive retrieval',
    rag: { status: 'Under Evaluation', note: 'Fixed top-k similarity search in standard setups' },
    graph: { status: 'Supported', note: 'Graph traversal + semantic ranking heuristics' },
    memcon: { status: 'Supported', note: 'Core contribution: UCB bandit MDP retrieval control' },
    proposed: { status: 'Extended', note: 'UCB bandit + temporal + graph-boost + explanations' },
  },
  {
    capability: 'Historical versioning',
    rag: { status: 'Under Evaluation', note: 'Overwrites lose prior state without external logs' },
    graph: { status: 'Under Evaluation', note: 'Depends on temporal graph extensions' },
    memcon: { status: 'Under Evaluation', note: 'Not specified as an immutable version chain' },
    proposed: { status: 'Proposed', note: 'Append-only memory_versions table & diff audit' },
  },
];

export const RESEARCH_SECTIONS = [
  {
    id: 'motivation',
    title: 'Research Motivation',
    content:
      'LLM agents operating across multi-session software engineering, troubleshooting, and planning workflows accumulate noisy, evolving, and sometimes contradictory experiences. Static vector stores retain duplicate or obsolete records that dilute prompt context, whereas learned control policies like MEMCON focus on deciding when and what to retrieve without prescribing a unified temporal-versioned lifecycle for how individual memories evolve, resolve contradictions, and decay.',
  },
  {
    id: 'problem',
    title: 'Problem Statement',
    content:
      'How can an LLM agent memory architecture combine adaptive retrieval control with continual temporal lifecycle management—incrementally forming typed memories, updating stale or contradicting knowledge in-place, preserving auditable version histories, consolidating overlapping experiences, and applying explainable retention policies without requiring expensive retraining?',
  },
  {
    id: 'objectives',
    title: 'Research Objectives',
    content:
      '1) Design a structured continual memory formation pipeline from agent interactions. 2) Implement semantic duplicate detection and contradiction-aware in-place updating with immutable version history. 3) Combine typed knowledge graph relationships with temporal decay and MEMCON-inspired UCB adaptive retrieval. 4) Provide an open, reproducible evaluation workbench where experimental observations can be logged and compared transparently.',
  },
  {
    id: 'limitations',
    title: 'Existing Limitations Addressed',
    content:
      'Standard RAG pipelines treat memory as flat, static text chunks lacking causal structure or version history. Pure graph stores often rely on fixed traversal heuristics. Base MEMCON introduces learned MDP/UCB control over memory operations as a backend-agnostic wrapper, leaving fine-grained contradiction resolution, temporal version chains, and explainable multi-factor scoring to the underlying store.',
  },
  {
    id: 'methodology',
    title: 'Proposed Methodology',
    content:
      'Continual Memory pairs a persistent SQLite temporal-graph store with six modular lifecycle operators (Formation, Adaptive Updating, Temporal Versioning, Consolidation, Retention/Forgetting, and Context-Aware Retrieval). A composite retention score R(m) integrates importance, exponential recency decay, log-scaled access frequency, and usefulness, while retrieval exposes exact per-factor contributions and optional UCB1 bandit action selection.',
  },
  {
    id: 'contributions',
    title: 'Expected Contributions',
    content:
      '1) An integrated continual memory lifecycle prototype extending MEMCON concepts with temporal versioning and contradiction tracking. 2) Explainable hybrid retrieval combining semantic similarity, temporal recency, importance, and 1-hop graph propagation. 3) An interactive research platform featuring a live command terminal, React Flow knowledge graph, operational telemetry dashboard, and empirical experiment tracker.',
  },
  {
    id: 'evaluation',
    title: 'Experimental Methodology',
    content:
      'Evaluation targets eight quantitative dimensions: retrieval relevance, memory update accuracy, duplicate memory reduction, contradiction resolution accuracy, memory retention quality, task success rate, token consumption, and retrieval latency across four baselines (Traditional RAG, Graph-Based Memory, Base MEMCON, and Continual Memory). No synthetic benchmark claims are reported prior to running controlled evaluations.',
  },
  {
    id: 'future',
    title: 'Future Scope',
    content:
      'Planned research directions include integrating LLM-as-a-judge contradiction verification on multi-domain agent benchmarks (e.g., SWE-bench/ALFWorld/WebArena style task streams), comparing local lightweight embeddings against dense transformer encoders, and studying long-horizon UCB reward shaping under non-stationary knowledge shifts.',
  },
];
