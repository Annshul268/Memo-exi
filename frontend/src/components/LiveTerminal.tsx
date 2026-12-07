import { useEffect, useState } from 'react';
import { Clock, Play, RefreshCw, Sparkles, Terminal as TerminalIcon } from 'lucide-react';
import { api } from '../api/client';
import type { MemoryItem, MemoryType, RetrievalStrategy, TerminalExecutionResult } from '../types/memory';

interface LiveTerminalProps {
  onMutate: () => void;
  memories: MemoryItem[];
}

const PRESET_COMMANDS = [
  {
    label: 'Store Experience',
    cmd: 'memory.store("Redis connection timeout during worker burst", type="experience", group="database experiences")',
  },
  {
    label: 'Semantic Recall',
    cmd: 'memory.recall("connection timeout", strategy="graph_hybrid")',
  },
  {
    label: 'UCB Adaptive Recall',
    cmd: 'memory.recall("Redis pool exhaustion", strategy="ucb_adaptive")',
  },
  {
    label: 'Adaptive Update',
    cmd: 'memory.update("Redis connection timeout", "Use BlockingConnectionPool(max_connections=50, timeout=3s) instead of 1s socket timeout")',
  },
  {
    label: 'Consolidate Group',
    cmd: 'memory.consolidate(group="database experiences")',
  },
  {
    label: 'Retention Policy',
    cmd: 'memory.policy(dry_run=True)',
  },
];

export function LiveTerminal({ onMutate, memories }: LiveTerminalProps) {
  const [command, setCommand] = useState(
    'memory.recall("connection timeout", strategy="graph_hybrid")'
  );
  const [historyCmds, setHistoryCmds] = useState<string[]>([]);
  const [histCursor, setHistCursor] = useState<number>(-1);
  const [logs, setLogs] = useState<TerminalExecutionResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'terminal' | 'composer'>('terminal');

  // Visual composer state
  const [compContent, setCompContent] = useState('');
  const [compType, setCompType] = useState<MemoryType>('experience');
  const [compGroup, setCompGroup] = useState('database experiences');
  const [recallQuery, setRecallQuery] = useState('connection timeout');
  const [recallStrategy, setRecallStrategy] = useState<RetrievalStrategy>('graph_hybrid');

  const execute = async (cmdToRun: string) => {
    const trimmed = cmdToRun.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await api.runTerminal(trimmed);
      setLogs((prev) => [res, ...prev].slice(0, 12));
      setHistoryCmds((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 30));
      setHistCursor(-1);
      onMutate();
    } catch (err) {
      setLogs((prev) => [
        {
          command: trimmed,
          status: 'error',
          operation: 'network',
          timestamp: new Date().toISOString(),
          latency_ms: 0,
          summary: err instanceof Error ? err.message : 'Failed to reach backend API',
          result: null,
          related_memories: [],
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Run an initial non-mutating recall on mount so users see real output immediately
    void api
      .runTerminal('memory.recall("connection timeout", strategy="graph_hybrid")')
      .then((res) => setLogs([res]))
      .catch(() => {});
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void execute(command);
    } else if (e.key === 'ArrowUp' && historyCmds.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(historyCmds.length - 1, histCursor + 1);
      setHistCursor(nextIdx);
      setCommand(historyCmds[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histCursor <= 0) {
        setHistCursor(-1);
        setCommand('');
      } else {
        const nextIdx = histCursor - 1;
        setHistCursor(nextIdx);
        setCommand(historyCmds[nextIdx]);
      }
    }
  };

  const handleResetDemo = async () => {
    setLoading(true);
    try {
      await api.resetDemo();
      onMutate();
      const res = await api.runTerminal('memory.list()');
      setLogs((prev) => [res, ...prev].slice(0, 12));
    } finally {
      setLoading(false);
    }
  };

  const latestMemoryId = memories[0]?.id || 'mem_redis_sol';

  return (
    <section
      id="live-demo"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-primary)]">
              // Interactive Memory Engine
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Live Continual Memory Terminal
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              Execute real memory operations persisted in SQLite. Test duplicate detection,
              contradiction updates, group consolidation, temporal versioning, and explainable recall.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="flex rounded-md border p-0.5 font-mono-tech text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('terminal')}
                className="rounded px-3 py-1 transition-colors"
                style={{
                  backgroundColor: mode === 'terminal' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'terminal' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                CLI Terminal
              </button>
              <button
                type="button"
                onClick={() => setMode('composer')}
                className="rounded px-3 py-1 transition-colors"
                style={{
                  backgroundColor: mode === 'composer' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'composer' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                Guided Form
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Demo DB
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Terminal & Output */}
          <div className="lg:col-span-8 space-y-4">
            {mode === 'terminal' ? (
              <div
                className="rounded-xl border shadow-xl overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-terminal)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                {/* Header */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-2 font-mono-tech text-xs text-slate-300">
                    <TerminalIcon className="h-3.5 w-3.5 text-emerald-400" />
                    <span>continual-memory-repl</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COMMANDS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setCommand(preset.cmd);
                          void execute(preset.cmd);
                        }}
                        className="rounded border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 font-mono-tech text-[10px] text-slate-300 transition-colors hover:border-emerald-500 hover:text-emerald-300"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const cmd = `memory.history("${latestMemoryId}")`;
                        setCommand(cmd);
                        void execute(cmd);
                      }}
                      className="rounded border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 font-mono-tech text-[10px] text-cyan-300 hover:border-cyan-400"
                    >
                      History ({latestMemoryId})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cmd = `memory.forget("${latestMemoryId}", mode="archive")`;
                        setCommand(cmd);
                        void execute(cmd);
                      }}
                      className="rounded border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 font-mono-tech text-[10px] text-amber-300 hover:border-amber-400"
                    >
                      Archive ({latestMemoryId})
                    </button>
                  </div>
                </div>

                {/* Command Input */}
                <div
                  className="flex items-center gap-2 border-b px-4 py-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span className="font-mono-tech text-sm font-bold text-emerald-400">&gt;</span>
                  <input
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder='memory.store("Redis connection timeout", type="experience")'
                    className="w-full bg-transparent font-mono-tech text-xs text-slate-100 outline-none placeholder:text-slate-600 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void execute(command)}
                    disabled={loading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded bg-emerald-500 px-3 py-1.5 font-mono-tech text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                  >
                    <Play className="h-3 w-3" />
                    {loading ? 'Running...' : 'Run'}
                  </button>
                </div>

                {/* Execution Output Stream */}
                <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-800/80 p-4 space-y-4">
                  {logs.map((entry, index) => (
                    <div key={`${entry.timestamp}-${index}`} className="pt-3 first:pt-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                        <span className="text-cyan-300">$ {entry.command}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${
                              entry.status === 'error'
                                ? 'bg-rose-500/20 text-rose-300'
                                : entry.status === 'updated'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {entry.status} · {entry.operation}
                          </span>
                          {entry.memory_id && (
                            <span className="text-slate-400">id={entry.memory_id}</span>
                          )}
                          <span className="flex items-center gap-1 text-slate-500">
                            <Clock className="h-3 w-3" />
                            {entry.latency_ms.toFixed(1)}ms
                          </span>
                        </div>
                      </div>

                      <div className="mt-1.5 font-mono-tech text-xs text-slate-200">
                        {entry.summary}
                      </div>

                      <div className="mt-1 font-mono-tech text-[10px] text-slate-500">
                        timestamp: {entry.timestamp}
                      </div>

                      {entry.related_memories && entry.related_memories.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-tech text-[10px] text-slate-400">
                            related:
                          </span>
                          {entry.related_memories.map((rel) => (
                            <span
                              key={rel.id}
                              className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono-tech text-[10px] text-emerald-300"
                            >
                              {rel.id} ({rel.memory_type})
                            </span>
                          ))}
                        </div>
                      )}

                      {entry.result !== null && entry.result !== undefined && (
                        <pre className="mt-2 max-h-44 overflow-auto rounded border border-slate-800 bg-black/50 p-2.5 font-mono-tech text-[11px] text-slate-300">
                          {JSON.stringify(entry.result, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Guided Form Composer */
              <div className="surface-card rounded-xl p-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3">
                    <h3 className="font-mono-tech text-xs font-semibold uppercase text-[var(--accent-primary)]">
                      Store / Adaptive Update
                    </h3>
                    <textarea
                      rows={3}
                      value={compContent}
                      onChange={(e) => setCompContent(e.target.value)}
                      placeholder="Enter agent experience, solution, or decision..."
                      className="w-full rounded-md border bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={compType}
                        onChange={(e) => setCompType(e.target.value as MemoryType)}
                        className="rounded-md border bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-primary)]"
                        style={{ borderColor: 'var(--border-strong)' }}
                      >
                        <option value="experience">experience</option>
                        <option value="problem">problem</option>
                        <option value="solution">solution</option>
                        <option value="decision">decision</option>
                        <option value="knowledge">knowledge</option>
                        <option value="plan">plan</option>
                      </select>
                      <input
                        type="text"
                        value={compGroup}
                        onChange={(e) => setCompGroup(e.target.value)}
                        placeholder="group name"
                        className="rounded-md border bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-primary)]"
                        style={{ borderColor: 'var(--border-strong)' }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!compContent.trim() || loading}
                      onClick={() => {
                        const safeText = compContent.replace(/"/g, '\\"');
                        void execute(
                          `memory.store("${safeText}", type="${compType}", group="${compGroup}")`
                        );
                        setCompContent('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-tech text-xs font-semibold text-slate-950 disabled:opacity-50"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Execute memory.store()
                    </button>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-mono-tech text-xs font-semibold uppercase text-[var(--accent-secondary)]">
                      Context-Aware Recall
                    </h3>
                    <input
                      type="text"
                      value={recallQuery}
                      onChange={(e) => setRecallQuery(e.target.value)}
                      placeholder="Semantic recall query..."
                      className="w-full rounded-md border bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-secondary)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    />
                    <select
                      value={recallStrategy}
                      onChange={(e) => setRecallStrategy(e.target.value as RetrievalStrategy)}
                      className="w-full rounded-md border bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono-tech text-xs text-[var(--text-primary)]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      <option value="graph_hybrid">graph_hybrid (Semantic + Temporal + Graph)</option>
                      <option value="ucb_adaptive">ucb_adaptive (MEMCON UCB Bandit Policy)</option>
                      <option value="semantic">semantic (Pure Vector + Lexical)</option>
                      <option value="temporal">temporal (Recency-Weighted)</option>
                    </select>
                    <button
                      type="button"
                      disabled={!recallQuery.trim() || loading}
                      onClick={() => {
                        const safeQ = recallQuery.replace(/"/g, '\\"');
                        void execute(`memory.recall("${safeQ}", strategy="${recallStrategy}")`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-tech text-xs font-semibold text-slate-950 disabled:opacity-50"
                      style={{ backgroundColor: 'var(--accent-secondary)' }}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Execute memory.recall()
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Store Inspector */}
          <div className="lg:col-span-4">
            <div className="surface-card rounded-xl p-4 h-full flex flex-col">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Live Memory Store ({memories.length})
                </h3>
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                  Click ID to inspect history
                </span>
              </div>

              <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                {memories.map((mem) => (
                  <button
                    key={mem.id}
                    type="button"
                    onClick={() => {
                      const cmd = `memory.history("${mem.id}")`;
                      setCommand(cmd);
                      setMode('terminal');
                      void execute(cmd);
                    }}
                    className="w-full rounded-lg border p-2.5 text-left transition-colors hover:border-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                      <span className="text-[var(--accent-primary)]">{mem.id}</span>
                      <span className="rounded bg-black/25 px-1.5 py-0.5 text-[var(--text-secondary)]">
                        {mem.memory_type} · v{mem.version} · {mem.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-[var(--text-primary)] line-clamp-1">
                      {mem.title}
                    </div>
                    <div className="mt-1 flex items-center justify-between font-mono-tech text-[10px] text-[var(--text-muted)]">
                      <span>R={mem.retention_score.toFixed(2)}</span>
                      <span>hits={mem.access_count}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
