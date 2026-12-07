import { useState } from 'react';
import { Activity, Archive, Database, GitMerge, History, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type { DashboardStats } from '../types/memory';

interface MemoryDashboardProps {
  stats: DashboardStats | null;
  onMutate: () => void;
}

export function MemoryDashboard({ stats, onMutate }: MemoryDashboardProps) {
  const [policyThreshold, setPolicyThreshold] = useState(0.45);
  const [policyPreview, setPolicyPreview] = useState<{
    candidate_count: number;
    evaluated_count: number;
    archived_ids: string[];
    candidates: Array<{ memory: { id: string; title: string }; retention_score: number }>;
  } | null>(null);
  const [runningPolicy, setRunningPolicy] = useState(false);

  const handleEvaluatePolicy = async (dryRun: boolean) => {
    setRunningPolicy(true);
    try {
      const res = await api.evaluateRetention(dryRun, policyThreshold);
      setPolicyPreview(res);
      if (!dryRun) {
        onMutate();
      }
    } finally {
      setRunningPolicy(false);
    }
  };

  if (!stats) {
    return (
      <section id="dashboard" className="border-b py-16" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 font-mono-tech text-xs text-[var(--text-muted)]">
          Loading live memory telemetry from SQLite store...
        </div>
      </section>
    );
  }

  const maxAccess = Math.max(1, ...stats.access_distribution.map((a) => a.access_count));

  const kpis = [
    {
      label: 'Total Memories',
      value: stats.total_memories,
      sub: `${stats.total_edges} graph edges · ${stats.total_versions} versions`,
      icon: Database,
      accent: 'var(--accent-primary)',
    },
    {
      label: 'Newly Created (v1)',
      value: stats.newly_created_memories,
      sub: 'Active unmerged records',
      icon: Sparkles,
      accent: 'var(--accent-secondary)',
    },
    {
      label: 'Updated Memories',
      value: stats.updated_memories,
      sub: 'In-place updates (version > 1)',
      icon: History,
      accent: 'var(--accent-warn)',
    },
    {
      label: 'Consolidated',
      value: stats.consolidated_memories,
      sub: 'Synthesized into higher knowledge',
      icon: GitMerge,
      accent: '#a855f7',
    },
    {
      label: 'Archived',
      value: stats.archived_memories,
      sub: 'Forgotten via retention policy',
      icon: Archive,
      accent: 'var(--text-muted)',
    },
    {
      label: 'Avg Retrieval Relevance',
      value:
        stats.average_retrieval_relevance !== null
          ? stats.average_retrieval_relevance.toFixed(3)
          : 'No recalls yet',
      sub: `From ${stats.recall_evaluations_count} live recall(s)`,
      icon: Activity,
      accent: 'var(--accent-primary)',
    },
  ];

  return (
    <section
      id="dashboard"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-primary)]">
              // Live Telemetry (SQLite State)
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Memory Operations Dashboard
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              All counts, access frequencies, relevance averages, and event timelines are computed
              directly from the live persisted memory store.
            </p>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="surface-card rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-[11px] uppercase text-[var(--text-muted)]">
                    {kpi.label}
                  </span>
                  <Icon className="h-4 w-4" style={{ color: kpi.accent }} />
                </div>
                <div className="font-display mt-2 text-2xl font-bold text-[var(--text-primary)]">
                  {kpi.value}
                </div>
                <div className="mt-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                  {kpi.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts + Retention Policy + Timeline */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Access Frequency Chart */}
          <div className="surface-card rounded-xl p-5 lg:col-span-6">
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Memory Access Frequency &amp; Retention R(m)
            </h3>
            <div className="mt-4 space-y-3">
              {stats.access_distribution.map((row) => {
                const widthPct = Math.max(4, Math.round((row.access_count / maxAccess) * 100));
                return (
                  <div key={row.id} className="space-y-1">
                    <div className="flex items-center justify-between font-mono-tech text-[11px]">
                      <span className="text-[var(--text-primary)] truncate max-w-[65%]">
                        {row.title}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {row.access_count} hits · R={row.retention_score.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/30 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${widthPct}%`,
                          background:
                            'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Retention Policy Runner */}
            <div
              className="mt-6 rounded-lg border p-3.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent-primary)]" />
                  Adaptive Retention Policy Evaluator
                </div>
                <span className="font-mono-tech text-[11px] text-[var(--accent-secondary)]">
                  threshold R &lt; {policyThreshold.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={policyThreshold}
                onChange={(e) => setPolicyThreshold(parseFloat(e.target.value))}
                className="mt-2 w-full accent-emerald-500"
              />

              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={runningPolicy}
                  onClick={() => void handleEvaluatePolicy(true)}
                  className="rounded border px-3 py-1 font-mono-tech text-xs hover:border-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  Preview Candidates (Dry Run)
                </button>
                <button
                  type="button"
                  disabled={runningPolicy}
                  onClick={() => void handleEvaluatePolicy(false)}
                  className="rounded px-3 py-1 font-mono-tech text-xs font-semibold text-slate-950"
                  style={{ backgroundColor: 'var(--accent-warn)' }}
                >
                  Archive Below Threshold
                </button>
              </div>

              {policyPreview && (
                <div className="mt-2.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                  Evaluated {policyPreview.evaluated_count} active memories:{' '}
                  <span className="text-[var(--accent-primary)]">
                    {policyPreview.candidate_count} candidate(s)
                  </span>{' '}
                  below {policyThreshold.toFixed(2)}.
                  {policyPreview.candidates.length > 0 && (
                    <div className="mt-1 space-y-0.5 text-[10px] text-[var(--text-muted)]">
                      {policyPreview.candidates.map((c) => (
                        <div key={c.memory.id}>
                          • {c.memory.id} ({c.memory.title}) — R={c.retention_score.toFixed(3)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Memory Timeline */}
          <div className="surface-card rounded-xl p-5 lg:col-span-6">
            <h3 className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Memory Operation Timeline
            </h3>
            <div className="mt-4 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
              {stats.timeline.length === 0 ? (
                <div className="font-mono-tech text-xs text-[var(--text-muted)]">
                  No operations recorded yet.
                </div>
              ) : (
                stats.timeline.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border p-2.5 font-mono-tech text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="uppercase font-semibold text-[var(--accent-primary)]">
                        {log.operation} · {log.status}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {log.latency_ms.toFixed(1)}ms · {log.created_at.slice(0, 19)}
                      </span>
                    </div>
                    <div className="mt-1 text-[var(--text-secondary)] truncate">
                      {log.command_text}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
