import { useState } from 'react';
import { BookOpen, Code2, FileText } from 'lucide-react';
import { RESEARCH_SECTIONS } from '../data/researchContent';

export function ResearchDocs() {
  const [activeTab, setActiveTab] = useState<'paper' | 'docs'>('paper');

  return (
    <section
      id="research"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-secondary)]">
              // Academic Formulation &amp; Technical Docs
            </span>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Research Paper &amp; Documentation
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              Adaptive Temporal Memory Management for LLM Agents Enhancement — formal research
              narrative, base paper attribution, and developer API reference.
            </p>
          </div>

          <div
            className="flex rounded-md border p-0.5 font-mono-tech text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('paper')}
              className="inline-flex items-center gap-1.5 rounded px-3 py-1.5"
              style={{
                backgroundColor: activeTab === 'paper' ? 'var(--bg-elevated)' : 'transparent',
                color: activeTab === 'paper' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <FileText className="h-3.5 w-3.5" />
              Research Specification
            </button>
            <button
              id="documentation"
              type="button"
              onClick={() => setActiveTab('docs')}
              className="inline-flex items-center gap-1.5 rounded px-3 py-1.5"
              style={{
                backgroundColor: activeTab === 'docs' ? 'var(--bg-elevated)' : 'transparent',
                color: activeTab === 'docs' ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              <Code2 className="h-3.5 w-3.5" />
              API &amp; DSL Reference
            </button>
          </div>
        </div>

        {activeTab === 'paper' ? (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {RESEARCH_SECTIONS.map((sec, idx) => (
                <article key={sec.id} className="surface-card rounded-xl p-5">
                  <div className="font-mono-tech text-[10px] uppercase text-[var(--accent-primary)]">
                    Section 10.{idx + 1}
                  </div>
                  <h3 className="font-display mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {sec.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {sec.content}
                  </p>
                </article>
              ))}
            </div>

            {/* Base Paper Citation */}
            <div
              className="surface-card rounded-xl p-6"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-center gap-2 font-mono-tech text-xs font-semibold uppercase text-[var(--accent-secondary)]">
                <BookOpen className="h-4 w-4" />
                Base Paper Citation &amp; Attribution
              </div>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                Continual Memory is an independent research prototype inspired by the MEMCON
                framework. It does not claim affiliation with the original MEMCON authors or with
                MemoryGraph.
              </p>
              <pre
                className="mt-3 overflow-x-auto rounded-lg border p-4 font-mono-tech text-[11px] text-slate-200"
                style={{
                  backgroundColor: 'var(--bg-terminal)',
                  borderColor: 'var(--border-subtle)',
                }}
              >{`@article{hanchen2026memcon,
  title   = {Memory as a Controlled Process: Learned Adaptive Memory Management for LLM Agents},
  author  = {Hanchen, Eric and Zhang, Zhi and Wu, Yuchen and Li, Levina and Liu, Dong and Liang, Xiao and Sun, Rui and Li, Yubei and Sun, Edward and Luo, Haozheng and Kang, Zhaolu and Caliskan, Aylin and Chang, Kai-Wei and Wu, Ying Nian},
  journal = {arXiv preprint arXiv:2607.13591},
  year    = {2026}
}`}</pre>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="surface-card rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Interactive DSL Operations
              </h3>
              <pre
                className="overflow-x-auto rounded-lg border p-4 font-mono-tech text-[11px] leading-relaxed text-emerald-300"
                style={{
                  backgroundColor: 'var(--bg-terminal)',
                  borderColor: 'var(--border-subtle)',
                }}
              >{`memory.store("Redis connection timeout", type="experience", group="database experiences")
memory.recall("connection timeout", strategy="graph_hybrid", top_k=5)
memory.update("Redis connection timeout", "Use BlockingConnectionPool(max_connections=50)")
memory.consolidate(group="database experiences")
memory.forget("mem_redis_prob", mode="archive")
memory.history("mem_redis_sol")
memory.link("mem_a", "mem_b", type="SOLVES")
memory.policy(dry_run=True)`}</pre>
            </div>

            <div className="surface-card rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                FastAPI REST Endpoints
              </h3>
              <div className="space-y-2 font-mono-tech text-[11px]">
                {[
                  ['POST /api/terminal', 'Execute safe AST-parsed Continual Memory commands'],
                  ['GET  /api/memories', 'List memories with type/status/group filters'],
                  ['POST /api/memories', 'Store memory with auto-dedup & edge discovery'],
                  ['POST /api/memories/recall', 'Explainable semantic/temporal/graph/UCB recall'],
                  ['PUT  /api/memories/{id}', 'Adaptive update + contradiction versioning'],
                  ['POST /api/memories/consolidate', 'Synthesize group into knowledge node'],
                  ['POST /api/memories/{id}/forget', 'Archive or prune memory record'],
                  ['POST /api/memories/retention', 'Evaluate or apply composite decay policy'],
                  ['GET  /api/graph', 'Retrieve graph nodes and typed relation edges'],
                  ['GET  /api/dashboard', 'Compute live SQLite telemetry & timeline'],
                  ['GET/POST /api/experiments', 'Record and query empirical evaluation runs'],
                ].map(([endpoint, desc]) => (
                  <div
                    key={endpoint}
                    className="flex flex-col justify-between gap-1 rounded border px-3 py-2 sm:flex-row sm:items-center"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <span className="text-[var(--accent-primary)]">{endpoint}</span>
                    <span className="text-[var(--text-secondary)]">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
