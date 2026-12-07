import { COMPARISON_ROWS, type ComparisonStatus } from '../data/researchContent';

function StatusBadge({ status }: { status: ComparisonStatus }) {
  const styles: Record<ComparisonStatus, { bg: string; text: string; border: string }> = {
    Supported: {
      bg: 'rgba(6, 182, 212, 0.12)',
      text: '#22d3ee',
      border: 'rgba(6, 182, 212, 0.35)',
    },
    Extended: {
      bg: 'rgba(16, 185, 129, 0.14)',
      text: '#34d399',
      border: 'rgba(16, 185, 129, 0.4)',
    },
    Proposed: {
      bg: 'rgba(168, 85, 247, 0.14)',
      text: '#c084fc',
      border: 'rgba(168, 85, 247, 0.4)',
    },
    'Under Evaluation': {
      bg: 'rgba(245, 158, 11, 0.12)',
      text: '#fbbf24',
      border: 'rgba(245, 158, 11, 0.35)',
    },
  };
  const s = styles[status];

  return (
    <span
      className="inline-block rounded px-2 py-0.5 font-mono-tech text-[10px] font-semibold"
      style={{ backgroundColor: s.bg, color: s.text, border: `1px solid ${s.border}` }}
    >
      {status}
    </span>
  );
}

export function ComparisonTable() {
  return (
    <section
      id="comparison"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8">
          <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-primary)]">
            // Architectural Positioning
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Research Framework Comparison
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">
            Qualitative architectural comparison across memory paradigms. Capabilities are labeled
            conservatively as Supported, Extended, Proposed, or Under Evaluation without
            unverified performance claims.
          </p>
        </div>

        <div
          className="surface-card overflow-x-auto rounded-xl"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr
                className="border-b font-mono-tech text-[11px] uppercase text-[var(--text-muted)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-strong)',
                }}
              >
                <th className="p-4">Capability</th>
                <th className="p-4">Traditional RAG Memory</th>
                <th className="p-4">Graph-Based Memory</th>
                <th className="p-4">Base MEMCON Framework</th>
                <th className="p-4 text-[var(--accent-primary)]">
                  Proposed Continual Memory
                </th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.capability} className="hover:bg-white/[0.02]">
                  <td className="p-4 font-semibold text-[var(--text-primary)]">
                    {row.capability}
                  </td>
                  {[row.rag, row.graph, row.memcon, row.proposed].map((cell, idx) => (
                    <td key={idx} className="p-4 align-top">
                      <StatusBadge status={cell.status} />
                      <div className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {cell.note}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
