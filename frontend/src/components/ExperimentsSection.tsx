import { useState } from 'react';
import { BarChart3, ClipboardPlus, FlaskConical, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type { ExperimentObservation } from '../types/memory';

interface ExperimentsSectionProps {
  observations: ExperimentObservation[];
  onRefresh: () => void;
}

const METRIC_LABELS: Array<{ key: keyof ExperimentObservation; label: string; unit: string }> = [
  { key: 'retrieval_relevance', label: 'Retrieval Relevance', unit: '0-1' },
  { key: 'memory_update_accuracy', label: 'Memory Update Accuracy', unit: '0-1' },
  { key: 'duplicate_reduction', label: 'Duplicate Memory Reduction', unit: '0-1' },
  { key: 'contradiction_resolution_accuracy', label: 'Contradiction Resolution', unit: '0-1' },
  { key: 'retention_quality', label: 'Retention Quality', unit: '0-1' },
  { key: 'task_success_rate', label: 'Task Success Rate', unit: '0-1' },
  { key: 'token_consumption', label: 'Token Consumption', unit: 'tokens' },
  { key: 'retrieval_latency_ms', label: 'Retrieval Latency', unit: 'ms' },
];

export function ExperimentsSection({ observations, onRefresh }: ExperimentsSectionProps) {
  const [expName, setExpName] = useState('');
  const [variant, setVariant] =
    useState<ExperimentObservation['framework_variant']>('Continual Memory (Proposed)');
  const [retrievalRelevance, setRetrievalRelevance] = useState('');
  const [updateAccuracy, setUpdateAccuracy] = useState('');
  const [duplicateReduction, setDuplicateReduction] = useState('');
  const [contradictionAcc, setContradictionAcc] = useState('');
  const [retentionQuality, setRetentionQuality] = useState('');
  const [taskSuccess, setTaskSuccess] = useState('');
  const [tokenConsumption, setTokenConsumption] = useState('');
  const [latencyMs, setLatencyMs] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parseOptFloat = (val: string) => (val.trim() === '' ? null : parseFloat(val));
  const parseOptInt = (val: string) => (val.trim() === '' ? null : parseInt(val, 10));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expName.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await api.createExperiment({
        experiment_name: expName,
        framework_variant: variant,
        retrieval_relevance: parseOptFloat(retrievalRelevance),
        memory_update_accuracy: parseOptFloat(updateAccuracy),
        duplicate_reduction: parseOptFloat(duplicateReduction),
        contradiction_resolution_accuracy: parseOptFloat(contradictionAcc),
        retention_quality: parseOptFloat(retentionQuality),
        task_success_rate: parseOptFloat(taskSuccess),
        token_consumption: parseOptInt(tokenConsumption),
        retrieval_latency_ms: parseOptFloat(latencyMs),
        notes,
      });
      setExpName('');
      setNotes('');
      setRetrievalRelevance('');
      setUpdateAccuracy('');
      setDuplicateReduction('');
      setContradictionAcc('');
      setRetentionQuality('');
      setTaskSuccess('');
      setTokenConsumption('');
      setLatencyMs('');
      onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save observation');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="experiments"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-primary)]">
              // Empirical Evaluation Workbench
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Experiments &amp; Observation Log
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">
              Track controlled evaluation runs across all 8 research metrics. Unpopulated metrics
              are explicitly marked as <span className="text-amber-400">Pending Experiment</span> —
              no synthetic benchmark scores are generated.
            </p>
          </div>
        </div>

        {/* 8 Metric Status Cards */}
        <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {METRIC_LABELS.map((metric) => {
            const values = observations
              .map((o) => o[metric.key])
              .filter((v): v is number => typeof v === 'number');
            const avg =
              values.length > 0
                ? values.reduce((a, b) => a + b, 0) / values.length
                : null;

            return (
              <div key={String(metric.key)} className="surface-card rounded-xl p-4">
                <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                  <span>{metric.label}</span>
                  <span>{metric.unit}</span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  {avg !== null ? (
                    <span className="font-display text-xl font-bold text-[var(--accent-primary)]">
                      {metric.key === 'token_consumption'
                        ? Math.round(avg)
                        : avg.toFixed(3)}
                    </span>
                  ) : (
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-tech text-[11px] text-amber-300">
                      Pending Experiment
                    </span>
                  )}
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                    n={values.length}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Entry Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="surface-card rounded-xl p-5 lg:col-span-5 space-y-3"
          >
            <div className="flex items-center gap-2 font-mono-tech text-xs font-semibold uppercase text-[var(--accent-primary)]">
              <ClipboardPlus className="h-4 w-4" />
              Record Experimental Observation
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={expName}
                onChange={(e) => setExpName(e.target.value)}
                placeholder="Experiment name (e.g. Run-01)"
                className="rounded-md border bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-strong)' }}
              />
              <select
                value={variant}
                onChange={(e) =>
                  setVariant(e.target.value as ExperimentObservation['framework_variant'])
                }
                className="rounded-md border bg-[var(--bg-canvas)] px-2.5 py-2 font-mono-tech text-xs text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <option value="Continual Memory (Proposed)">Continual Memory (Proposed)</option>
                <option value="Base MEMCON">Base MEMCON</option>
                <option value="Graph-Based Memory">Graph-Based Memory</option>
                <option value="Traditional RAG">Traditional RAG</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5 font-mono-tech text-xs">
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={retrievalRelevance}
                onChange={(e) => setRetrievalRelevance(e.target.value)}
                placeholder="Retrieval rel (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={updateAccuracy}
                onChange={(e) => setUpdateAccuracy(e.target.value)}
                placeholder="Update acc (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={duplicateReduction}
                onChange={(e) => setDuplicateReduction(e.target.value)}
                placeholder="Dup reduction (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={contradictionAcc}
                onChange={(e) => setContradictionAcc(e.target.value)}
                placeholder="Contradiction (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={retentionQuality}
                onChange={(e) => setRetentionQuality(e.target.value)}
                placeholder="Retention qual (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={taskSuccess}
                onChange={(e) => setTaskSuccess(e.target.value)}
                placeholder="Task success (0-1)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                min="0"
                value={tokenConsumption}
                onChange={(e) => setTokenConsumption(e.target.value)}
                placeholder="Tokens used"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
              <input
                type="number"
                step="0.1"
                min="0"
                value={latencyMs}
                onChange={(e) => setLatencyMs(e.target.value)}
                placeholder="Latency (ms)"
                className="rounded border bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[var(--text-primary)]"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Experimental notes, dataset slice, or configuration..."
              className="w-full rounded-md border bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            />

            {errorMsg && (
              <div className="font-mono-tech text-xs text-rose-400">{errorMsg}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md py-2 font-mono-tech text-xs font-semibold text-slate-950 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {submitting ? 'Saving Observation...' : 'Save Observation to SQLite'}
            </button>
          </form>

          {/* Recorded Observations Table + Visualization */}
          <div className="surface-card rounded-xl p-5 lg:col-span-7 flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono-tech text-xs font-semibold uppercase text-[var(--text-primary)]">
                <BarChart3 className="h-4 w-4 text-[var(--accent-secondary)]" />
                Logged Observations ({observations.length})
              </div>
              <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                Blank metrics display as Pending
              </span>
            </div>

            {observations.length === 0 ? (
              <div
                className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <FlaskConical className="h-8 w-8 text-[var(--text-muted)]" />
                <div className="mt-3 font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                  Pending Experiments — 0 Observations Recorded
                </div>
                <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                  No fabricated benchmark numbers are preloaded. Log real experimental observations
                  on the left to populate comparative visualizations.
                </p>
              </div>
            ) : (
              <div className="space-y-4 overflow-x-auto">
                {/* Normalized Visual Bars for Recorded Runs */}
                <div className="space-y-2.5">
                  {observations.map((obs) => {
                    const relPct = Math.round((obs.retrieval_relevance ?? 0) * 100);
                    const succPct = Math.round((obs.task_success_rate ?? 0) * 100);
                    return (
                      <div
                        key={obs.id}
                        className="rounded-lg border p-3"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                              {obs.experiment_name}
                            </span>
                            <span className="ml-2 rounded bg-black/30 px-2 py-0.5 font-mono-tech text-[10px] text-[var(--accent-secondary)]">
                              {obs.framework_variant}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteExperiment(obs.id);
                              onRefresh();
                            }}
                            className="text-[var(--text-muted)] hover:text-rose-400"
                            title="Delete observation"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 grid gap-2 sm:grid-cols-2 font-mono-tech text-[10px]">
                          <div>
                            <div className="flex justify-between text-[var(--text-secondary)]">
                              <span>Retrieval Relevance</span>
                              <span>
                                {obs.retrieval_relevance !== null
                                  ? obs.retrieval_relevance.toFixed(3)
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 rounded-full bg-black/30">
                              <div
                                className="h-full rounded-full bg-emerald-400"
                                style={{ width: `${relPct}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-[var(--text-secondary)]">
                              <span>Task Success Rate</span>
                              <span>
                                {obs.task_success_rate !== null
                                  ? obs.task_success_rate.toFixed(3)
                                  : 'Pending'}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 rounded-full bg-black/30">
                              <div
                                className="h-full rounded-full bg-cyan-400"
                                style={{ width: `${succPct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-3 font-mono-tech text-[10px] text-[var(--text-muted)]">
                          <span>Update Acc: {obs.memory_update_accuracy ?? 'Pending'}</span>
                          <span>Dup Red: {obs.duplicate_reduction ?? 'Pending'}</span>
                          <span>Contradiction: {obs.contradiction_resolution_accuracy ?? 'Pending'}</span>
                          <span>Retention: {obs.retention_quality ?? 'Pending'}</span>
                          <span>Tokens: {obs.token_consumption ?? 'Pending'}</span>
                          <span>Latency: {obs.retrieval_latency_ms ?? 'Pending'}ms</span>
                        </div>

                        {obs.notes && (
                          <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                            {obs.notes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
