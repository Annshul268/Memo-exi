import { describe, expect, it } from 'vitest';
import {
  ARCHITECTURE_LAYERS,
  COMPARISON_ROWS,
  CONTINUAL_FEATURES,
  LIFECYCLE_STAGES,
  RESEARCH_SECTIONS,
} from './researchContent';

describe('Continual Memory research specification invariants', () => {
  it('defines all 9 lifecycle stages and 8 continual features', () => {
    expect(LIFECYCLE_STAGES).toHaveLength(9);
    expect(CONTINUAL_FEATURES).toHaveLength(8);
  });

  it('defines all 8 architecture layers and distinguishes MEMCON vs Extensions', () => {
    expect(ARCHITECTURE_LAYERS).toHaveLength(8);
    const origins = new Set(ARCHITECTURE_LAYERS.map((l) => l.origin));
    expect(origins.has('MEMCON Core')).toBe(true);
    expect(origins.has('Continual Extension')).toBe(true);
  });

  it('uses only conservative academic comparison labels', () => {
    const allowed = new Set(['Supported', 'Extended', 'Proposed', 'Under Evaluation']);
    expect(COMPARISON_ROWS).toHaveLength(8);
    for (const row of COMPARISON_ROWS) {
      expect(allowed.has(row.rag.status)).toBe(true);
      expect(allowed.has(row.graph.status)).toBe(true);
      expect(allowed.has(row.memcon.status)).toBe(true);
      expect(allowed.has(row.proposed.status)).toBe(true);
    }
  });

  it('includes all required research documentation sections', () => {
    expect(RESEARCH_SECTIONS.length).toBeGreaterThanOrEqual(8);
  });
});
