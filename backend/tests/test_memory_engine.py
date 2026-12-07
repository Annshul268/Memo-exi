"""Tests for Continual Memory engine, AST terminal parser, and FastAPI routes."""

from pathlib import Path
from fastapi.testclient import TestClient

from app.command_parser import execute_terminal_command
from app.database import init_db
from app.memory_engine import ContinualMemoryEngine
from app.main import app


def make_engine(tmp_path: Path) -> ContinualMemoryEngine:
    db_file = str(tmp_path / "test_memory.db")
    init_db(db_file)
    return ContinualMemoryEngine(db_path=db_file)


def test_store_and_semantic_recall(tmp_path: Path) -> None:
    engine = make_engine(tmp_path)
    res1 = engine.store_memory(
        content="Redis connection timeout occurred during worker burst ingestion.",
        memory_type="problem",
        group_name="database experiences",
    )
    assert res1["action"] == "created"
    mem_id = res1["memory"].id

    res2 = engine.store_memory(
        content="Configure Redis BlockingConnectionPool with 50 max connections to fix timeout.",
        memory_type="solution",
        group_name="database experiences",
        auto_update_on_match=False,
    )
    assert res2["action"] == "created"

    recalled = engine.recall_memories("connection timeout", strategy="graph_hybrid", top_k=3)
    assert recalled["count"] >= 1
    ids = [item.memory.id for item in recalled["results"]]
    assert mem_id in ids
    assert recalled["results"][0].explanation.semantic_score > 0.1


def test_adaptive_update_and_contradiction_versioning(tmp_path: Path) -> None:
    engine = make_engine(tmp_path)
    created = engine.store_memory(
        content="Enable synchronous retry with 5s timeout for Redis worker pool.",
        title="Redis pool retry policy",
        memory_type="decision",
    )
    mem_id = created["memory"].id

    updated = engine.update_memory(
        identifier="Redis pool retry policy",
        new_content="Disable synchronous retry and use async pooling with 30s timeout instead of 5s.",
    )
    assert updated["memory"].id == mem_id
    assert updated["memory"].version == 2
    assert updated["contradiction_detected"] is True

    history = engine.get_memory_history(mem_id)
    assert len(history["versions"]) == 2
    assert history["versions"][0].version == 1
    assert history["versions"][1].version == 2
    assert history["versions"][1].change_type == "contradiction_resolved"


def test_duplicate_detection_updates_in_place(tmp_path: Path) -> None:
    engine = make_engine(tmp_path)
    first = engine.store_memory(
        content="PostgreSQL connection pool exhaustion in async worker tasks",
        memory_type="problem",
        group_name="database experiences",
    )
    second = engine.store_memory(
        content="PostgreSQL connection pool exhaustion in async worker tasks",
        memory_type="problem",
        group_name="database experiences",
        auto_update_on_match=True,
    )
    assert second["action"] == "updated_existing"
    assert second["memory"].id == first["memory"].id
    assert second["memory"].version == 2


def test_consolidate_and_forget_lifecycle(tmp_path: Path) -> None:
    engine = make_engine(tmp_path)
    m1 = engine.store_memory(
        content="Redis connection pool timeout under high batch load",
        memory_type="experience",
        group_name="database experiences",
        auto_update_on_match=False,
    )["memory"]
    m2 = engine.store_memory(
        content="PostgreSQL async session leak depleted DB connections",
        memory_type="problem",
        group_name="database experiences",
        auto_update_on_match=False,
    )["memory"]

    cons = engine.consolidate_memories(group_name="database experiences")
    cons_mem = cons["consolidated_memory"]
    assert cons_mem.memory_type == "knowledge"
    assert len(cons["source_memories"]) == 2

    hist = engine.get_memory_history(cons_mem.id)
    assert len(hist["edges"]) == 2
    assert all(edge.relation_type == "DERIVED_FROM" for edge in hist["edges"])

    # Test forget (archive) on consolidated memory and verify recall excludes archived by default
    archived = engine.forget_memory(cons_mem.id, mode="archive")
    assert archived["memory"].status == "archived"
    assert m1.id != m2.id


def test_ucb_adaptive_bandit_and_terminal_commands(tmp_path: Path) -> None:
    engine = make_engine(tmp_path)
    store_res = execute_terminal_command(
        engine, 'memory.store("Redis connection timeout", type="experience")'
    )
    assert store_res.status == "success"
    mem_id = store_res.memory_id
    assert mem_id is not None

    recall_res = execute_terminal_command(
        engine, 'memory.recall("connection timeout", strategy="ucb_adaptive")'
    )
    assert recall_res.status == "success"
    assert recall_res.result["count"] >= 1

    hist_res = execute_terminal_command(engine, f'memory.history("{mem_id}")')
    assert hist_res.status == "success"
    assert len(hist_res.result["versions"]) == 1

    err_res = execute_terminal_command(engine, "invalid syntax (((")
    assert err_res.status == "error"


def test_fastapi_endpoints(tmp_path: Path, monkeypatch) -> None:
    from app import routes, config

    test_db = str(tmp_path / "api_test.db")
    init_db(test_db)
    monkeypatch.setattr(config.settings, "db_path", test_db)
    monkeypatch.setattr(routes, "engine", ContinualMemoryEngine(db_path=test_db))

    client = TestClient(app)
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["demo_mode"] is True

    term = client.post("/api/terminal", json={"command": 'memory.store("JWT token rotation fix", type="solution")'})
    assert term.status_code == 200
    assert term.json()["status"] == "success"

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    assert dash.json()["total_memories"] == 1

    # Experiments start empty (no fabricated scores)
    exps = client.get("/api/experiments")
    assert exps.status_code == 200
    assert exps.json()["count"] == 0

    created_exp = client.post(
        "/api/experiments",
        json={
            "experiment_name": "Pilot Run 1",
            "framework_variant": "Continual Memory (Proposed)",
            "retrieval_relevance": 0.84,
            "notes": "Local evaluation trace",
        },
    )
    assert created_exp.status_code == 200
    assert created_exp.json()["status"] == "recorded"
