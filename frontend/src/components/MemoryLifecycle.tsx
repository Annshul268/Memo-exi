import { useState } from 'react';
import { ArrowRight, GitBranch, Layers } from 'lucide-react';
import { LIFECYCLE_STAGES } from '../data/researchContent';

export function MemoryLifecycle() {
  const [selectedId, setSelectedId] = useState(LIFECYCLE_STAGES[0].id);
  const activeStage =
    LIFECYCLE_STAGES.find((s) => s.id === selectedId) || LIFECYCLE_STAGES[0];

  return (
    <section
      id="lifecycle"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10">
          <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-secondary)]">
            // End-to-End Continual Pipeline
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Interactive Memory Lifecycle
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Click any stage in the continual lifecycle to inspect how raw agent experiences are
            extracted, versioned, connected, consolidated, retained, and recalled.
          </p>
        </div>

        {/* Interactive Flow Ribbon */}
        <div className="overflow-x-auto pb-3">
          <div className="flex min-w-max items-center gap-2">
            {LIFECYCLE_STAGES.map((stage, idx) => {
              const isSelected = stage.id === selectedId;
              return (
                <div key={stage.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId(stage.id)}
                    className="group flex w-40 flex-col rounded-lg border p-3 text-left transition-all"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      borderColor: isSelected
                        ? 'var(--accent-primary)'
                        : 'var(--border-subtle)',
                      boxShadow: isSelected ? '0 0 0 1px var(--accent-primary)' : 'none',
                    }}
                  >
                    <div className="flex items-center justify-between font-mono-tech text-[10px]">
                      <span className="text-[var(--accent-primary)]">{stage.step}</span>
                      <span className="text-[var(--text-muted)]">{stage.moduleRef}</span>
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      {stage.title}
                    </div>
                    <div className="mt-1 font-mono-tech text-[9px] text-[var(--text-muted)]">
                      {stage.origin}
                    </div>
                  </button>
                  {idx < LIFECYCLE_STAGES.length - 1 && (
                    <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Stage Inspector */}
        <div
          className="surface-card mt-6 rounded-xl p-6"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-lg font-mono-tech text-sm font-bold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                {activeStage.step}
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {activeStage.title}
                </h3>
                <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                  {activeStage.moduleRef} · {activeStage.origin}
                </p>
              </div>
            </div>

            <span
              className="rounded-full border px-3 py-1 font-mono-tech text-[11px]"
              style={{
                borderColor:
                  activeStage.origin === 'Proposed Extension'
                    ? 'var(--accent-primary)'
                    : 'var(--accent-secondary)',
                color:
                  activeStage.origin === 'Proposed Extension'
                    ? 'var(--accent-primary)'
                    : 'var(--accent-secondary)',
              }}
            >
              {activeStage.origin}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            {activeStage.summary}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                <Layers className="h-3 w-3 text-[var(--accent-secondary)]" />
                Stage Input
              </div>
              <div className="mt-1.5 text-xs text-[var(--text-primary)]">
                {activeStage.inputSpec}
              </div>
            </div>

            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                <GitBranch className="h-3 w-3 text-[var(--accent-primary)]" />
                Stage Output
              </div>
              <div className="mt-1.5 text-xs text-[var(--text-primary)]">
                {activeStage.outputSpec}
              </div>
            </div>

            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
                Algorithmic Mechanism
              </div>
              <div className="mt-1.5 font-mono-tech text-[11px] text-[var(--text-primary)]">
                {activeStage.mechanism}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
