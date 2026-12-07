import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { ArchitectureSection } from './components/ArchitectureSection';
import { ComparisonTable } from './components/ComparisonTable';
import { ExperimentsSection } from './components/ExperimentsSection';
import { FeaturesGrid } from './components/FeaturesGrid';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { LiveTerminal } from './components/LiveTerminal';
import { MemoryDashboard } from './components/MemoryDashboard';
import { MemoryLifecycle } from './components/MemoryLifecycle';
import { Navbar } from './components/Navbar';
import { ResearchDocs } from './components/ResearchDocs';
import type {
  DashboardStats,
  ExperimentObservation,
  MemoryEdgeItem,
  MemoryItem,
  ThemeId,
} from './types/memory';

export function App() {
  const [theme, setTheme] = useState<ThemeId>('obsidian');
  const [apiOnline, setApiOnline] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [edges, setEdges] = useState<MemoryEdgeItem[]>([]);
  const [dashboard, setDashboard] = useState<DashboardStats | null>(null);
  const [experiments, setExperiments] = useState<ExperimentObservation[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const refreshAll = useCallback(async () => {
    try {
      const health = await api.health();
      setApiOnline(health.status === 'ok');
      setDemoMode(health.demo_mode);

      const [graphRes, dashRes, expRes] = await Promise.all([
        api.getGraph(true),
        api.getDashboard(),
        api.listExperiments(),
      ]);
      setMemories(graphRes.nodes);
      setEdges(graphRes.edges);
      setDashboard(dashRes);
      setExperiments(expRes.observations);
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        theme={theme}
        onThemeChange={setTheme}
        apiOnline={apiOnline}
        demoMode={demoMode}
      />
      <main>
        <Hero />
        <LiveTerminal onMutate={() => void refreshAll()} memories={memories} />
        <MemoryLifecycle />
        <FeaturesGrid />
        <KnowledgeGraph
          nodesData={memories}
          edgesData={edges}
          onMutate={() => void refreshAll()}
        />
        <MemoryDashboard stats={dashboard} onMutate={() => void refreshAll()} />
        <ArchitectureSection />
        <ComparisonTable />
        <ResearchDocs />
        <ExperimentsSection
          observations={experiments}
          onRefresh={() => void refreshAll()}
        />
      </main>
      <Footer />
    </div>
  );
}

export default App;
