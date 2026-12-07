import { ArrowDown, Cpu, GitBranch, Layers } from 'lucide-react';
import { ARCHITECTURE_LAYERS } from '../data/researchContent';

export function ArchitectureSection() {
  return (
    <section
      id="architecture"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10">
          <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-secondary)]">
            // System Architecture
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            8-Layer Continual Memory Architecture
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">
            Distinguishing inherited MEMCON control-layer concepts (MDP state-action loop, UCB
            bandit, adaptive plan reuse) from proposed Continual Memory extensions (temporal
            versioning, contradiction resolution, typed knowledge graph, and composite retention).
          </p>
        </div>

        {/* Origin Legend */}
        <div className="mb-6 flex flex-wrap gap-3 font-mono-tech text-xs">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-cyan-300">
            <Cpu className="h-3.5 w-3.5" /> Inherited / Inspired by MEMCON
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-amber-300">
            <GitBranch className="h-3.5 w-3.5" /> Hybrid Control-Lifecycle Bridge
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-300">
            <Layers className="h-3.5 w-3.5" /> Proposed Continual Memory Extension
          </span>
        </div>

        {/* Architectural Stack Diagram */}
        <div className="grid gap-3">
          {ARCHITECTURE_LAYERS.map((layer, idx) => {
            const originColor =
              layer.origin === 'MEMCON Core'
                ? '#06b6d4'
                : layer.origin === 'Hybrid Bridge'
                  ? '#f59e0b'
                  : '#10b981';

            return (
              <div key={layer.id}>
                <div
                  className="surface-card rounded-xl p-4 sm:p-5 transition-colors hover:border-[var(--accent-primary)]"
                  style={{ borderLeft: `4px solid ${originColor}` }}
                >
                  <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
                    <div className="lg:col-span-4">
                      <div className="flex items-center gap-2 font-mono-tech text-[11px]">
                        <span className="text-[var(--text-muted)]">LAYER 0{layer.id}</span>
                        <span
                          className="rounded px-2 py-0.5 text-[10px]"
                          style={{
                            backgroundColor: `${originColor}1f`,
                            color: originColor,
                          }}
                        >
                          {layer.origin}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-base font-semibold text-[var(--text-primary)]">
                        {layer.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--accent-secondary)]">{layer.role}</p>
                    </div>

                    <div className="lg:col-span-5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {layer.details}
                    </div>

                    <div className="lg:col-span-3 flex flex-wrap gap-1.5 lg:justify-end">
                      {layer.components.map((comp) => (
                        <span
                          key={comp}
                          className="rounded border px-2 py-1 font-mono-tech text-[10px] text-[var(--text-primary)]"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {idx < ARCHITECTURE_LAYERS.length - 1 && (
                  <div className="flex justify-center py-0.5">
                    <ArrowDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* MEMCON vs Continual Memory Distinction Callout */}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="surface-card rounded-xl p-5">
            <div className="font-mono-tech text-xs font-semibold uppercase text-cyan-400">
              Inherited from Base MEMCON Paper
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)] list-disc pl-4">
              <li>Memory operations formulated as a sequential Markov Decision Process (MDP).</li>
              <li>Lightweight tabular contextual bandit with UCB exploration for online policy learning.</li>
              <li>Adaptive retrieval depth selection and plan reuse (PLANINJECT) when recurring states appear.</li>
              <li>Explicit CONSOLIDATE and FORGET control actions instead of passive append-only logs.</li>
            </ul>
          </div>

          <div className="surface-card rounded-xl p-5">
            <div className="font-mono-tech text-xs font-semibold uppercase text-emerald-400">
              Proposed Continual Memory Extensions
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)] list-disc pl-4">
              <li>Structured formation &amp; semantic deduplication preventing redundant entries on arrival.</li>
              <li>Contradiction detection &amp; resolution creating SUPERSEDES / UPDATED_BY graph lineage.</li>
              <li>Immutable temporal versioning (memory_versions) tracking every evolution step.</li>
              <li>Composite retention R(m) and explainable multi-factor retrieval with 1-hop graph propagation.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
