export type MemoryType =
  | 'experience'
  | 'problem'
  | 'solution'
  | 'decision'
  | 'knowledge'
  | 'plan';

export type MemoryStatus = 'active' | 'consolidated' | 'archived';

export type RelationType =
  | 'SOLVES'
  | 'CAUSED_BY'
  | 'DEPENDS_ON'
  | 'SIMILAR_TO'
  | 'UPDATED_BY'
  | 'SUPERSEDES'
  | 'DERIVED_FROM';

export type RetrievalStrategy =
  | 'graph_hybrid'
  | 'semantic'
  | 'temporal'
  | 'ucb_adaptive';

export type ThemeId = 'obsidian' | 'amber' | 'cyber' | 'paper';

export interface MemoryItem {
  id: string;
  title: string;
  content: string;
  memory_type: MemoryType;
  group_name: string;
  importance: number;
  usefulness: number;
  access_count: number;
  version: number;
  status: MemoryStatus;
  tags: string[];
  retention_score: number;
  created_at: string;
  updated_at: string;
  last_accessed_at: string;
}

export interface MemoryVersionItem {
  id: string;
  memory_id: string;
  version: number;
  title: string;
  content: string;
  change_reason: string;
  change_type: string;
  created_at: string;
}

export interface MemoryEdgeItem {
  id: string;
  source_id: string;
  target_id: string;
  relation_type: RelationType;
  weight: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface RecallExplanation {
  semantic_score: number;
  temporal_score: number;
  importance_score: number;
  graph_boost: number;
  final_score: number;
  strategy_used: string;
  matched_relations: string[];
  bandit_action?: string | null;
  rationale: string;
}

export interface RecalledMemory {
  memory: MemoryItem;
  explanation: RecallExplanation;
  related_memories: MemoryItem[];
}

export interface TerminalExecutionResult {
  command: string;
  status: 'success' | 'updated' | 'warning' | 'error';
  operation: string;
  memory_id?: string | null;
  timestamp: string;
  latency_ms: number;
  summary: string;
  result: unknown;
  related_memories: MemoryItem[];
}

export interface DashboardStats {
  total_memories: number;
  newly_created_memories: number;
  updated_memories: number;
  consolidated_memories: number;
  archived_memories: number;
  total_edges: number;
  total_versions: number;
  average_retrieval_relevance: number | null;
  recall_evaluations_count: number;
  by_type: Record<string, number>;
  access_distribution: Array<{
    id: string;
    title: string;
    access_count: number;
    retention_score: number;
    version: number;
    memory_type: MemoryType;
  }>;
  timeline: Array<{
    id: string;
    operation: string;
    command_text: string;
    status: string;
    memory_id?: string | null;
    details: Record<string, unknown>;
    latency_ms: number;
    created_at: string;
  }>;
  bandit_stats: Array<{
    state_key: string;
    action_name: string;
    pulls: number;
    total_reward: number;
    updated_at: string;
  }>;
}

export interface ExperimentObservation {
  id: string;
  experiment_name: string;
  framework_variant:
    | 'Traditional RAG'
    | 'Graph-Based Memory'
    | 'Base MEMCON'
    | 'Continual Memory (Proposed)';
  retrieval_relevance: number | null;
  memory_update_accuracy: number | null;
  duplicate_reduction: number | null;
  contradiction_resolution_accuracy: number | null;
  retention_quality: number | null;
  task_success_rate: number | null;
  token_consumption: number | null;
  retrieval_latency_ms: number | null;
  notes: string;
  status: 'recorded' | 'pending';
  created_at: string;
}
