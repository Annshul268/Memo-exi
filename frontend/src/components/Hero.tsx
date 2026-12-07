import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Cpu, Github, Terminal } from 'lucide-react';
import { GITHUB_REPO_URL } from '../data/researchContent';

const ANIMATED_STEPS = [
  {
    phase: 'T1 · FORMATION',
    caption: 'New interaction captured -> structured experience node created (v1)',
    activeNodes: ['n1', 'n2'],
    activeEdges: ['e1'],
  },
  {
    phase: 'T2 · ADAPTIVE UPDATE',
    caption: 'Contradiction detected -> node updated in-place (v1 -> v2) with SUPERSEDES edge',
    activeNodes: ['n2', 'n3'],
    activeEdges: ['e2', 'e3'],
  },
  {
    phase: 'T3 · CONSOLIDATION',
    caption: 'Related episodic experiences synthesized into higher-level knowledge (DERIVED_FROM)',
    activeNodes: ['n2', 'n3', 'n4'],
    activeEdges: ['e3', 'e4'],
  },
  {
    phase: 'T4 · CONTEXTUAL RECALL',
    caption: 'UCB + graph_hybrid retrieval injects verified solution plan into agent context',
    activeNodes: ['n4', 'n5'],
    activeEdges: ['e5'],
  },
];

const GRAPH_NODES = [
  { id: 'n1', x: 64, y: 68, label: 'Experience', sub: 'Timeout v1', color: '#06b6d4' },
  { id: 'n2', x: 185, y: 52, label: 'Problem', sub: 'Pool Exhaust', color: '#f43f5e' },
  { id: 'n3', x: 185, y: 158, label: 'Solution', sub: 'Pool=50 · v2', color: '#10b981' },
  { id: 'n4', x: 318, y: 105, label: 'Knowledge', sub: 'Consolidated', color: '#a855f7' },
  { id: 'n5', x: 432, y: 105, label: 'Plan', sub: 'Agent Inject', color: '#f59e0b' },
];

const GRAPH_EDGES = [
  { id: 'e1', from: 'n1', to: 'n2', label: 'CAUSED_BY' },
  { id: 'e2', from: 'n3', to: 'n2', label: 'SOLVES' },
  { id: 'e3', from: 'n4', to: 'n2', label: 'DERIVED_FROM' },
  { id: 'e4', from: 'n4', to: 'n3', label: 'DERIVED_FROM' },
  { id: 'e5', from: 'n5', to: 'n4', label: 'DEPENDS_ON' },
];

export function Hero() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((prev) => (prev + 1) % ANIMATED_STEPS.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  const current = ANIMATED_STEPS[tick];
  const nodeMap = Object.fromEntries(GRAPH_NODES.map((n) => [n.id, n]));

  return (
    <section
      id="overview"
      className="relative overflow-hidden border-b bg-dot-grid py-16 sm:py-22"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--glow-soft), transparent 70%)' }}
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        {/* Left Copy */}
        <div className="lg:col-span-6">
          <div
            className="mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono-tech text-[11px] tracking-wide"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--accent-primary)',
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
            ADAPTIVE TEMPORAL MEMORY MANAGEMENT FOR LLM AGENTS
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
            Memory That Learns,{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(95deg, var(--accent-primary), var(--accent-secondary))',
              }}
            >
              Evolves &amp; Persists.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            A continual memory management framework for LLM agents that incrementally learns from
            experiences, adapts stored knowledge, and intelligently manages memory over time.
          </p>

          <p className="mt-3 font-mono-tech text-xs text-[var(--text-muted)]">
            Independent research implementation inspired by MEMCON (arXiv:2607.13591) — extending
            learned MDP retrieval control into a full temporal-versioned lifecycle.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#live-demo"
              className="inline-flex items-center gap-2 rounded-md px-4 py-2.5 font-mono-tech text-xs font-semibold text-slate-950 transition-transform hover:-translate-y-0.5"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Terminal className="h-4 w-4" />
              Try Live Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </a>

            <a
              href="#architecture"
              className="inline-flex items-center gap-2 rounded-md border px-4 py-2.5 font-mono-tech text-xs font-medium transition-colors hover:border-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Cpu className="h-4 w-4 text-[var(--accent-secondary)]" />
              Explore Architecture
            </a>

            <a
              href="#research"
              className="inline-flex items-center gap-2 rounded-md border px-4 py-2.5 font-mono-tech text-xs font-medium transition-colors hover:border-[var(--accent-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <BookOpen className="h-4 w-4" />
              View Research
            </a>

            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 font-mono-tech text-xs text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--accent-primary)] hover:underline"
            >
              <Github className="h-4 w-4" />
              GitHub Repo
            </a>
          </div>
        </div>

        {/* Right Animated Evolving Memory Graph + Quickstart */}
        <div className="lg:col-span-6 space-y-4">
          <div
            className="surface-card rounded-xl p-4 shadow-2xl"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <div
              className="mb-3 flex items-center justify-between border-b pb-2.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                  temporal-graph-evolution.sim
                </span>
              </div>
              <span
                className="rounded px-2 py-0.5 font-mono-tech text-[10px] font-semibold"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--accent-primary)',
                }}
              >
                {current.phase}
              </span>
            </div>

            {/* Animated SVG Graph */}
            <div
              className="rounded-lg border p-2"
              style={{
                backgroundColor: 'var(--bg-terminal)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <svg viewBox="0 0 500 215" className="w-full h-auto">
                {GRAPH_EDGES.map((edge) => {
                  const s = nodeMap[edge.from];
                  const t = nodeMap[edge.to];
                  const active = current.activeEdges.includes(edge.id);
                  const mx = (s.x + t.x) / 2;
                  const my = (s.y + t.y) / 2;
                  return (
                    <g key={edge.id}>
                      <motion.line
                        x1={s.x}
                        y1={s.y}
                        x2={t.x}
                        y2={t.y}
                        stroke={active ? 'var(--accent-primary)' : '#2c3d4f'}
                        strokeWidth={active ? 2.4 : 1.4}
                        strokeDasharray={active ? '5 3' : undefined}
                        animate={{ opacity: active ? 1 : 0.45 }}
                        transition={{ duration: 0.4 }}
                      />
                      <rect
                        x={mx - 33}
                        y={my - 8}
                        width="66"
                        height="14"
                        rx="3"
                        fill="#0a0f14"
                        stroke={active ? 'var(--accent-primary)' : '#233242'}
                        strokeWidth="0.8"
                      />
                      <text
                        x={mx}
                        y={my + 2}
                        textAnchor="middle"
                        fontSize="7"
                        fontFamily="JetBrains Mono, monospace"
                        fill={active ? '#10b981' : '#7b8fa3'}
                      >
                        {edge.label}
                      </text>
                    </g>
                  );
                })}

                {GRAPH_NODES.map((node) => {
                  const active = current.activeNodes.includes(node.id);
                  return (
                    <motion.g
                      key={node.id}
                      animate={{ scale: active ? 1.06 : 0.98 }}
                      transition={{ duration: 0.35 }}
                      style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                    >
                      {active && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="30"
                          fill="none"
                          stroke={node.color}
                          strokeOpacity="0.28"
                          strokeWidth="2"
                        />
                      )}
                      <rect
                        x={node.x - 40}
                        y={node.y - 21}
                        width="80"
                        height="42"
                        rx="8"
                        fill="#0f1720"
                        stroke={active ? node.color : '#263646'}
                        strokeWidth={active ? 2 : 1.2}
                      />
                      <text
                        x={node.x}
                        y={node.y - 3}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#e6edf3"
                      >
                        {node.label}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + 11}
                        textAnchor="middle"
                        fontSize="7.5"
                        fontFamily="JetBrains Mono, monospace"
                        fill={node.color}
                      >
                        {node.sub}
                      </text>
                    </motion.g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
              <span>{current.caption}</span>
              <div className="flex gap-1">
                {ANIMATED_STEPS.map((s, idx) => (
                  <button
                    key={s.phase}
                    type="button"
                    onClick={() => setTick(idx)}
                    className="h-1.5 w-4 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        idx === tick ? 'var(--accent-primary)' : 'var(--border-strong)',
                    }}
                    aria-label={`Show ${s.phase}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Terminal Quickstart Snippet */}
          <div
            className="rounded-lg border p-3.5 font-mono-tech text-xs"
            style={{
              backgroundColor: 'var(--bg-terminal)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="text-[var(--text-muted)]"># Quickstart: run live continual memory API</div>
            <div className="mt-1.5 text-emerald-400">
              $ uvicorn app.main:app --reload &amp;&amp; npm run dev
            </div>
            <div className="mt-1 text-cyan-400">
              &gt; memory.store(&quot;Redis connection timeout&quot;, type=&quot;experience&quot;)
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
