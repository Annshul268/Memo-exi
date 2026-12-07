import { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Archive, Clock, GitFork, Link2, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type {
  MemoryEdgeItem,
  MemoryItem,
  MemoryType,
  MemoryVersionItem,
  RelationType,
} from '../types/memory';

interface KnowledgeGraphProps {
  nodesData: MemoryItem[];
  edgesData: MemoryEdgeItem[];
  onMutate: () => void;
}

const TYPE_COLORS: Record<MemoryType, string> = {
  experience: '#06b6d4',
  problem: '#f43f5e',
  solution: '#10b981',
  decision: '#f59e0b',
  knowledge: '#a855f7',
  plan: '#3b82f6',
};

const RELATION_OPTIONS: RelationType[] = [
  'SOLVES',
  'CAUSED_BY',
  'DEPENDS_ON',
  'SIMILAR_TO',
  'UPDATED_BY',
  'SUPERSEDES',
  'DERIVED_FROM',
];

type MemoryFlowNodeData = {
  memory: MemoryItem;
  highlightUpdated: boolean;
  isSelected: boolean;
};

function MemoryNodeCard({ data }: NodeProps<Node<MemoryFlowNodeData>>) {
  const { memory, highlightUpdated, isSelected } = data;
  const color = TYPE_COLORS[memory.memory_type] || '#10b981';
  const isUpdated = memory.version > 1;

  return (
    <div
      className="w-56 rounded-lg border p-3 shadow-lg transition-all"
      style={{
        backgroundColor: '#0e151d',
        borderColor: isSelected
          ? '#10b981'
          : highlightUpdated && isUpdated
            ? '#f59e0b'
            : color,
        boxShadow:
          highlightUpdated && isUpdated
            ? '0 0 0 2px rgba(245, 158, 11, 0.35)'
            : isSelected
              ? '0 0 0 2px rgba(16, 185, 129, 0.4)'
              : 'none',
        opacity: memory.status === 'archived' ? 0.55 : 1,
      }}
    >
      <Handle type="target" position={Position.Left} className="!bg-emerald-400 !w-2 !h-2" />
      <div className="flex items-center justify-between gap-1 font-mono-tech text-[10px]">
        <span
          className="rounded px-1.5 py-0.5 uppercase font-semibold"
          style={{ backgroundColor: `${color}22`, color }}
        >
          {memory.memory_type}
        </span>
        <span className="text-slate-400">
          v{memory.version} · {memory.status}
        </span>
      </div>
      <div className="mt-1.5 text-xs font-semibold text-slate-100 line-clamp-2">
        {memory.title}
      </div>
      <div className="mt-2 flex items-center justify-between font-mono-tech text-[10px] text-slate-400">
        <span>{memory.id}</span>
        <span>R={memory.retention_score.toFixed(2)}</span>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-cyan-400 !w-2 !h-2" />
    </div>
  );
}

const nodeTypes = { memoryNode: MemoryNodeCard };

export function KnowledgeGraph({ nodesData, edgesData, onMutate }: KnowledgeGraphProps) {
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(true);
  const [highlightUpdated, setHighlightUpdated] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [historyVersions, setHistoryVersions] = useState<MemoryVersionItem[]>([]);
  const [connectedMems, setConnectedMems] = useState<MemoryItem[]>([]);

  // Edge creation mini-form
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkType, setLinkType] = useState<RelationType>('SOLVES');
  const [edgeFeedback, setEdgeFeedback] = useState<string | null>(null);

  const filteredMemories = useMemo(() => {
    return nodesData.filter((m) => {
      if (!showArchived && m.status === 'archived') return false;
      if (typeFilter !== 'all' && m.memory_type !== typeFilter) return false;
      return true;
    });
  }, [nodesData, typeFilter, showArchived]);

  const selectedMemory = useMemo(() => {
    if (!filteredMemories.length) return null;
    return filteredMemories.find((m) => m.id === selectedId) || filteredMemories[0];
  }, [filteredMemories, selectedId]);

  useEffect(() => {
    if (!selectedMemory) {
      setHistoryVersions([]);
      setConnectedMems([]);
      return;
    }
    void api
      .getHistory(selectedMemory.id)
      .then((res) => {
        setHistoryVersions(res.versions);
        setConnectedMems(res.related_memories);
      })
      .catch(() => {});
  }, [selectedMemory?.id, selectedMemory?.version]);

  const flowNodes: Node<MemoryFlowNodeData>[] = useMemo(() => {
    const cols = 3;
    return filteredMemories.map((mem, idx) => ({
      id: mem.id,
      type: 'memoryNode',
      position: {
        x: (idx % cols) * 290 + 30,
        y: Math.floor(idx / cols) * 155 + 30,
      },
      data: {
        memory: mem,
        highlightUpdated,
        isSelected: selectedMemory?.id === mem.id,
      },
    }));
  }, [filteredMemories, highlightUpdated, selectedMemory?.id]);

  const visibleIds = useMemo(() => new Set(filteredMemories.map((m) => m.id)), [filteredMemories]);

  const flowEdges: Edge[] = useMemo(() => {
    return edgesData
      .filter((e) => visibleIds.has(e.source_id) && visibleIds.has(e.target_id))
      .map((e) => ({
        id: e.id,
        source: e.source_id,
        target: e.target_id,
        label: e.relation_type,
        animated: e.relation_type === 'SUPERSEDES' || e.relation_type === 'UPDATED_BY',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#06b6d4' },
        style: {
          stroke:
            e.relation_type === 'SUPERSEDES'
              ? '#f59e0b'
              : e.relation_type === 'SOLVES'
                ? '#10b981'
                : '#38bdf8',
          strokeWidth: 1.8,
        },
        labelStyle: {
          fill: '#e2e8f0',
          fontSize: 10,
          fontFamily: 'JetBrains Mono, monospace',
        },
        labelBgStyle: {
          fill: '#0a1017',
          fillOpacity: 0.9,
        },
      }));
  }, [edgesData, visibleIds]);

  const handleCreateEdge = async () => {
    if (!selectedMemory || !linkTargetId || selectedMemory.id === linkTargetId) return;
    setEdgeFeedback(null);
    try {
      await api.createEdge({
        source_id: selectedMemory.id,
        target_id: linkTargetId,
        relation_type: linkType,
      });
      setEdgeFeedback(`Linked ${selectedMemory.id} --${linkType}--> ${linkTargetId}`);
      onMutate();
    } catch (err) {
      setEdgeFeedback(err instanceof Error ? err.message : 'Failed to create edge');
    }
  };

  return (
    <section
      id="graph"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-secondary)]">
              // Semantic &amp; Temporal Topology
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Interactive Knowledge Graph
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              Zoom, pan, filter by memory type, highlight updated versions, and click any node to
              inspect timestamps, connected nodes, and full version history.
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-md border bg-[var(--bg-surface)] px-2.5 py-1.5 text-[var(--text-primary)]"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <option value="all">All Types ({nodesData.length})</option>
              <option value="experience">experience</option>
              <option value="problem">problem</option>
              <option value="solution">solution</option>
              <option value="decision">decision</option>
              <option value="knowledge">knowledge</option>
              <option value="plan">plan</option>
            </select>

            <label
              className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <input
                type="checkbox"
                checked={highlightUpdated}
                onChange={(e) => setHighlightUpdated(e.target.checked)}
              />
              <span>Highlight Updated (v&gt;1)</span>
            </label>

            <label
              className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
              />
              <span>Show Archived</span>
            </label>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* React Flow Canvas */}
          <div
            className="lg:col-span-8 h-[540px] rounded-xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-terminal)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              onNodeClick={(_evt, node) => setSelectedId(node.id)}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#1d2d3d" gap={22} />
              <Controls />
              <MiniMap
                nodeColor={(n) => {
                  const mem = (n.data as MemoryFlowNodeData)?.memory;
                  return mem ? TYPE_COLORS[mem.memory_type] : '#10b981';
                }}
                style={{ backgroundColor: '#0a1017', border: '1px solid #1e293b' }}
              />
            </ReactFlow>
          </div>

          {/* Selected Node Inspector */}
          <div className="lg:col-span-4">
            <div className="surface-card rounded-xl p-4 h-[540px] flex flex-col overflow-y-auto">
              {selectedMemory ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div>
                      <span className="font-mono-tech text-[11px] text-[var(--accent-primary)]">
                        {selectedMemory.id}
                      </span>
                      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                        {selectedMemory.title}
                      </h3>
                    </div>
                    <span
                      className="rounded px-2 py-0.5 font-mono-tech text-[10px] uppercase"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: TYPE_COLORS[selectedMemory.memory_type],
                      }}
                    >
                      {selectedMemory.memory_type}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {selectedMemory.content}
                  </p>

                  {/* Temporal & Scoring Metadata */}
                  <div
                    className="rounded-lg border p-3 font-mono-tech text-[11px] space-y-1.5"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Version / Status:</span>
                      <span>
                        v{selectedMemory.version} · {selectedMemory.status}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Retention R(m):</span>
                      <span className="text-[var(--accent-primary)]">
                        {selectedMemory.retention_score.toFixed(3)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Accesses / Group:</span>
                      <span>
                        {selectedMemory.access_count} · {selectedMemory.group_name}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-white/5 text-[10px] text-[var(--text-muted)] space-y-0.5">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Created: {selectedMemory.created_at}
                      </div>
                      <div className="flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> Updated: {selectedMemory.updated_at}
                      </div>
                    </div>
                  </div>

                  {/* Connected Nodes */}
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 font-mono-tech text-[11px] uppercase text-[var(--text-muted)]">
                      <GitFork className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                      Connected Nodes ({connectedMems.length})
                    </div>
                    {connectedMems.length === 0 ? (
                      <div className="text-xs text-[var(--text-muted)]">No connected edges yet.</div>
                    ) : (
                      <div className="space-y-1.5">
                        {connectedMems.map((rel) => (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => setSelectedId(rel.id)}
                            className="w-full rounded border px-2.5 py-1.5 text-left text-xs hover:border-[var(--accent-primary)]"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <span className="font-mono-tech text-[10px] text-[var(--accent-secondary)]">
                              {rel.id} ({rel.memory_type})
                            </span>
                            <div className="text-[var(--text-primary)] line-clamp-1">{rel.title}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Create Relationship */}
                  <div
                    className="rounded-lg border p-3 space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                      <Link2 className="h-3 w-3 text-[var(--accent-primary)]" />
                      Link to Another Memory
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={linkType}
                        onChange={(e) => setLinkType(e.target.value as RelationType)}
                        className="rounded border bg-[var(--bg-canvas)] px-2 py-1 font-mono-tech text-[11px]"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        {RELATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <select
                        value={linkTargetId}
                        onChange={(e) => setLinkTargetId(e.target.value)}
                        className="rounded border bg-[var(--bg-canvas)] px-2 py-1 font-mono-tech text-[11px]"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        <option value="">Target node...</option>
                        {nodesData
                          .filter((m) => m.id !== selectedMemory.id)
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.id} ({m.memory_type})
                            </option>
                          ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCreateEdge()}
                      disabled={!linkTargetId}
                      className="w-full rounded py-1 font-mono-tech text-[11px] font-semibold text-slate-950 disabled:opacity-40"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      Add Edge
                    </button>
                    {edgeFeedback && (
                      <div className="font-mono-tech text-[10px] text-[var(--accent-secondary)]">
                        {edgeFeedback}
                      </div>
                    )}
                  </div>

                  {/* Version History */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-mono-tech text-[11px] uppercase text-[var(--text-muted)]">
                      <span>Temporal Versions ({historyVersions.length})</span>
                      {selectedMemory.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.forgetMemory(selectedMemory.id, 'archive');
                            onMutate();
                          }}
                          className="inline-flex items-center gap-1 text-amber-400 hover:underline"
                        >
                          <Archive className="h-3 w-3" /> Archive
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {historyVersions.map((ver) => (
                        <div
                          key={ver.id}
                          className="rounded border p-2 font-mono-tech text-[10px]"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div className="flex justify-between text-[var(--accent-primary)]">
                            <span>
                              v{ver.version} · {ver.change_type}
                            </span>
                            <span className="text-[var(--text-muted)]">
                              {ver.created_at.slice(0, 19)}
                            </span>
                          </div>
                          <div className="mt-1 text-[var(--text-secondary)]">
                            {ver.change_reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full items-center justify-center font-mono-tech text-xs text-[var(--text-muted)]">
                  No memories match the current filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
