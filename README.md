# Continual Memory

**Adaptive Temporal Memory Management for LLM Agents Enhancement**

> *"Enabling LLM Agents to continuously learn, adapt, update, and retain valuable experiences across interactions."*

Continual Memory is an independent full-stack research prototype inspired by **"Memory as a Controlled Process: Learned Adaptive Memory Management for LLM Agents" (MEMCON, Hanchen et al., 2026, arXiv:2607.13591)**. It extends MEMCON's Markov Decision Process (MDP) and Upper Confidence Bound (UCB) adaptive retrieval control into a unified temporal-versioned continual memory lifecycle.

*(Disclaimer: This is an independent academic research implementation and is not an official MEMCON or MemoryGraph product.)*

---

## Core Research Modules

- **Module A — Continuous Memory Formation**: Structured extraction of typed memories (`experience`, `problem`, `solution`, `decision`, `knowledge`, `plan`) with semantic embeddings and incremental persistence.
- **Module B — Adaptive Memory Updating & Contradiction Resolution**: Semantic duplicate detection and contradiction detection (`SUPERSEDES` / `UPDATED_BY`) that update matching records in-place rather than bloating the store.
- **Module C — Temporal Memory Management & Versioning**: Tracks `created_at`, `updated_at`, `last_accessed_at`, `access_count`, and immutable snapshots in `memory_versions`.
- **Module D — Memory Consolidation**: Synthesizes related episodic memories in a domain group into higher-level `knowledge` nodes linked via `DERIVED_FROM` edges.
- **Module E — Adaptive Forgetting & Retention**: Evaluates composite retention $R(m)$ combining importance, exponential temporal decay, log-scaled access frequency, and usefulness to archive or prune low-value entries.
- **Module F — Context-Aware Memory Retrieval**: Supports `graph_hybrid`, `semantic`, `temporal`, and MEMCON-inspired `ucb_adaptive` contextual bandit policies with per-result explainability breakdowns.

---

## Project Structure

```text
Memo exi/
├── .env.example                 # Environment configuration template (demo mode needs no API key)
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── config.py            # Settings & retention/similarity thresholds
│   │   ├── database.py          # SQLite schema (memories, memory_versions, memory_edges, logs, experiments, bandit_stats)
│   │   ├── embeddings.py        # Offline 256-dim semantic embeddings + contradiction detector + optional OpenAI embeddings
│   │   ├── llm_provider.py      # Zero-key demo mode extractor/synthesizer + optional LLM integration
│   │   ├── memory_engine.py     # Core continual memory lifecycle engine & UCB1 bandit
│   │   ├── command_parser.py    # Safe AST parser for live terminal DSL commands
│   │   ├── seed_data.py         # Initial interactive operational seed graph
│   │   ├── routes.py            # FastAPI REST endpoints
│   │   └── main.py              # FastAPI app & lifespan initialization
│   └── tests/
│       └── test_memory_engine.py
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── api/client.ts
        ├── data/researchContent.ts
        ├── types/memory.ts
        └── components/          # Hero, LiveTerminal, MemoryLifecycle, FeaturesGrid, KnowledgeGraph, MemoryDashboard, ArchitectureSection, ComparisonTable, ResearchDocs, ExperimentsSection
```

---

## Setup & Execution

### 1. Environment Configuration (Optional)

Continual Memory runs out of the box in **local/demo mode** with zero API keys. To optionally enable an external LLM/embedding provider:

```bash
cp .env.example .env
# Edit CM_LLM_PROVIDER and CM_LLM_API_KEY in .env
```

### 2. Backend (FastAPI + SQLite)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (React + Vite + Tailwind + React Flow)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

---

## Running Tests & Builds

### Backend Tests
```bash
cd backend
.venv/bin/pytest -v
```

### Frontend Build & Tests
```bash
cd frontend
npm run build
npm test
```

---

## Live Terminal Commands

Try these in the **Live Demo** section on the website or via `POST /api/terminal`:

```python
memory.store("Redis connection timeout", type="experience", group="database experiences")
memory.recall("connection timeout", strategy="graph_hybrid")
memory.recall("Redis pool exhaustion", strategy="ucb_adaptive")
memory.update("Redis connection timeout", "Use BlockingConnectionPool(max_connections=50, timeout=3s)")
memory.consolidate(group="database experiences")
memory.history("mem_redis_sol")
memory.forget("mem_old_log", mode="archive")
memory.policy(dry_run=True)
```

---

## Base Paper Reference

```bibtex
@article{hanchen2026memcon,
  title   = {Memory as a Controlled Process: Learned Adaptive Memory Management for LLM Agents},
  author  = {Hanchen, Eric and Zhang, Zhi and Wu, Yuchen and Li, Levina and Liu, Dong and Liang, Xiao and Sun, Rui and Li, Yubei and Sun, Edward and Luo, Haozheng and Kang, Zhaolu and Caliskan, Aylin and Chang, Kai-Wei and Wu, Ying Nian},
  journal = {arXiv preprint arXiv:2607.13591},
  year    = {2026}
}
```
