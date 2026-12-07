import { Github } from 'lucide-react';
import { GITHUB_REPO_URL } from '../data/researchContent';

export function Footer() {
  return (
    <footer className="py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <div className="font-mono-tech text-xs font-bold tracking-[0.15em] text-[var(--text-primary)]">
            CONTINUAL MEMORY
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Adaptive Temporal Memory Management for LLM Agents Enhancement · Independent research
            prototype inspired by MEMCON (arXiv:2607.13591).
          </p>
        </div>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono-tech text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <Github className="h-4 w-4" />
          Annshul268/Memo-exi
        </a>
      </div>
    </footer>
  );
}
