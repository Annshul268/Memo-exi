import {
  Activity,
  Clock,
  Combine,
  GitCommitHorizontal,
  History,
  RefreshCcwDot,
  SearchCode,
  ShieldAlert,
} from 'lucide-react';
import { CONTINUAL_FEATURES } from '../data/researchContent';

const ICONS = [
  Activity,
  RefreshCcwDot,
  Clock,
  ShieldAlert,
  Combine,
  GitCommitHorizontal,
  SearchCode,
  History,
];

export function FeaturesGrid() {
  return (
    <section
      id="features"
      className="border-b py-16 sm:py-20"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10">
          <span className="font-mono-tech text-xs uppercase tracking-widest text-[var(--accent-primary)]">
            // Core Research Modules
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Continual Memory Capabilities
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
            Eight modular research components designed to give LLM agents persistent, non-redundant,
            temporally aware, and auditable memory across tasks.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTINUAL_FEATURES.map((feat, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <div
                key={feat.id}
                className="surface-card group flex flex-col justify-between rounded-xl p-5 transition-colors hover:border-[var(--accent-primary)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-strong)',
                      }}
                    >
                      <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
                    </div>
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {feat.module} · {feat.badge}
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-base font-semibold text-[var(--text-primary)]">
                    {feat.title}
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {feat.whatItDoes}
                  </p>
                </div>

                <div
                  className="mt-4 border-t pt-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="font-mono-tech text-[10px] uppercase text-[var(--accent-secondary)]">
                    Continual Learning Role
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {feat.contribution}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
