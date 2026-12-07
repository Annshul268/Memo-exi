import type {
  DashboardStats,
  ExperimentObservation,
  MemoryEdgeItem,
  MemoryItem,
  MemoryType,
  MemoryVersionItem,
  RecalledMemory,
  RelationType,
  RetrievalStrategy,
  TerminalExecutionResult,
} from '../types/memory';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!res.ok) {
    let detail = `Request failed with status ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.detail) detail = String(errData.detail);
    } catch {
      // ignore non-json errors
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    request<{
      status: string;
      service: string;
      llm_provider: string;
      demo_mode: boolean;
    }>('/health'),

  runTerminal: (command: string) =>
    request<TerminalExecutionResult>('/terminal', {
      method: 'POST',
      body: JSON.stringify({ command }),
    }),

  listMemories: (params?: { memory_type?: string; status?: string }) => {
    const search = new URLSearchParams();
    if (params?.memory_type) search.set('memory_type', params.memory_type);
    if (params?.status) search.set('status', params.status);
    const qs = search.toString() ? `?${search.toString()}` : '';
    return request<{ count: number; memories: MemoryItem[] }>(`/memories${qs}`);
  },

  createMemory: (payload: {
    content: string;
    title?: string;
    memory_type: MemoryType;
    group_name?: string;
    importance?: number;
    tags?: string[];
  }) =>
    request<{
      action: string;
      memory: MemoryItem;
      edges_created: MemoryEdgeItem[];
      related_memories: MemoryItem[];
      contradiction_detected: boolean;
      latency_ms: number;
    }>('/memories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recallMemories: (payload: {
    query: string;
    top_k?: number;
    strategy?: RetrievalStrategy;
    memory_types?: MemoryType[];
  }) =>
    request<{
      query: string;
      strategy: RetrievalStrategy;
      count: number;
      results: RecalledMemory[];
      latency_ms: number;
    }>('/memories/recall', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMemory: (
    memoryId: string,
    payload: { new_content: string; change_reason?: string }
  ) =>
    request<{
      action: string;
      memory: MemoryItem;
      contradiction_detected: boolean;
    }>(`/memories/${encodeURIComponent(memoryId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  consolidate: (group_name?: string) =>
    request<{
      consolidated_memory: MemoryItem;
      source_memories: MemoryItem[];
      group_name: string;
    }>('/memories/consolidate', {
      method: 'POST',
      body: JSON.stringify({ group_name }),
    }),

  forgetMemory: (memoryId: string, mode: 'archive' | 'prune' = 'archive') =>
    request<{ action: string; memory: MemoryItem }>(
      `/memories/${encodeURIComponent(memoryId)}/forget`,
      {
        method: 'POST',
        body: JSON.stringify({ mode }),
      }
    ),

  evaluateRetention: (dry_run: boolean, threshold?: number) =>
    request<{
      dry_run: boolean;
      threshold: number;
      evaluated_count: number;
      retained_count: number;
      candidate_count: number;
      archived_ids: string[];
      candidates: Array<{
        memory: MemoryItem;
        retention_score: number;
        threshold: number;
        recommended_action: string;
      }>;
    }>('/memories/retention', {
      method: 'POST',
      body: JSON.stringify({ dry_run, threshold }),
    }),

  getHistory: (memoryId: string) =>
    request<{
      memory: MemoryItem;
      versions: MemoryVersionItem[];
      edges: MemoryEdgeItem[];
      related_memories: MemoryItem[];
    }>(`/memories/${encodeURIComponent(memoryId)}/history`),

  createEdge: (payload: {
    source_id: string;
    target_id: string;
    relation_type: RelationType;
    weight?: number;
  }) =>
    request<MemoryEdgeItem>('/edges', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getGraph: (includeArchived = true) =>
    request<{ nodes: MemoryItem[]; edges: MemoryEdgeItem[] }>(
      `/graph?include_archived=${includeArchived}`
    ),

  getDashboard: () => request<DashboardStats>('/dashboard'),

  resetDemo: () =>
    request<{ status: string; message: string }>('/demo/reset', {
      method: 'POST',
    }),

  listExperiments: () =>
    request<{ count: number; observations: ExperimentObservation[] }>(
      '/experiments'
    ),

  createExperiment: (payload: {
    experiment_name: string;
    framework_variant: ExperimentObservation['framework_variant'];
    retrieval_relevance?: number | null;
    memory_update_accuracy?: number | null;
    duplicate_reduction?: number | null;
    contradiction_resolution_accuracy?: number | null;
    retention_quality?: number | null;
    task_success_rate?: number | null;
    token_consumption?: number | null;
    retrieval_latency_ms?: number | null;
    notes?: string;
  }) =>
    request<ExperimentObservation>('/experiments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteExperiment: (id: string) =>
    request<{ deleted: string }>(`/experiments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
