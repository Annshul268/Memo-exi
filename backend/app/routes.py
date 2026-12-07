"""FastAPI REST endpoints for Continual Memory."""

import uuid
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from .command_parser import execute_terminal_command
from .config import settings
from .database import get_connection
from .memory_engine import ContinualMemoryEngine, utc_now_iso
from .models import (
    ConsolidateRequest,
    EdgeCreateRequest,
    ExperimentObservationCreate,
    ForgetRequest,
    MemoryCreateRequest,
    MemoryRecallRequest,
    MemoryUpdateRequest,
    RetentionPolicyRequest,
    TerminalCommandRequest,
)
from .seed_data import seed_demo_memories


router = APIRouter(prefix="/api")
engine = ContinualMemoryEngine()


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": "Continual Memory Research Engine",
        "llm_provider": settings.llm_provider,
        "demo_mode": settings.llm_provider.lower() == "demo" or not bool(settings.llm_api_key.strip()),
    }


@router.post("/terminal")
def run_terminal_command(payload: TerminalCommandRequest):
    return execute_terminal_command(engine, payload.command)


@router.get("/memories")
def list_memories(
    memory_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    group_name: Optional[str] = Query(default=None),
):
    items = engine.list_memories(memory_type=memory_type, status=status, group_name=group_name)
    return {"count": len(items), "memories": items}


@router.post("/memories")
def create_memory(payload: MemoryCreateRequest):
    return engine.store_memory(
        content=payload.content,
        title=payload.title,
        memory_type=payload.memory_type,
        group_name=payload.group_name,
        importance=payload.importance,
        tags=payload.tags,
        auto_update_on_match=payload.auto_update_on_match,
        extract_structured=payload.extract_structured,
    )


@router.post("/memories/recall")
def recall_memories(payload: MemoryRecallRequest):
    return engine.recall_memories(
        query=payload.query,
        top_k=payload.top_k,
        strategy=payload.strategy,
        memory_types=payload.memory_types,
        include_archived=payload.include_archived,
        task_phase=payload.task_phase,
        is_stuck=payload.is_stuck,
    )


@router.post("/memories/consolidate")
def consolidate_memories(payload: ConsolidateRequest):
    try:
        return engine.consolidate_memories(
            group_name=payload.group_name,
            memory_ids=payload.memory_ids,
            min_cluster_size=payload.min_cluster_size,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/memories/retention")
def evaluate_retention(payload: RetentionPolicyRequest):
    return engine.evaluate_retention_policy(dry_run=payload.dry_run, threshold=payload.threshold)


@router.put("/memories/{memory_id}")
def update_memory(memory_id: str, payload: MemoryUpdateRequest):
    try:
        return engine.update_memory(
            identifier=memory_id,
            new_content=payload.new_content,
            new_title=payload.new_title,
            change_reason=payload.change_reason,
            importance=payload.importance,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/memories/{memory_id}/forget")
def forget_memory(memory_id: str, payload: ForgetRequest):
    try:
        return engine.forget_memory(identifier=memory_id, mode=payload.mode, reason=payload.reason)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/memories/{memory_id}/history")
def get_memory_history(memory_id: str):
    try:
        return engine.get_memory_history(identifier=memory_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/edges")
def create_edge(payload: EdgeCreateRequest):
    try:
        return engine.create_edge(
            source_id=payload.source_id,
            target_id=payload.target_id,
            relation_type=payload.relation_type,
            weight=payload.weight,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/graph")
def get_graph(include_archived: bool = Query(default=True)):
    return engine.get_graph_data(include_archived=include_archived)


@router.get("/dashboard")
def get_dashboard():
    return engine.get_dashboard_stats()


@router.post("/demo/reset")
def reset_demo_dataset():
    seed_demo_memories(engine.db_path, force=True)
    return {"status": "reset", "message": "Interactive demo memory store restored to initial state."}


@router.get("/experiments")
def list_experiments():
    with get_connection(engine.db_path) as conn:
        rows = conn.execute("SELECT * FROM experiment_observations ORDER BY created_at DESC").fetchall()
        observations = [dict(r) for r in rows]
    return {"count": len(observations), "observations": observations}


@router.post("/experiments")
def create_experiment_observation(payload: ExperimentObservationCreate):
    obs_id = f"exp_{uuid.uuid4().hex[:8]}"
    now = utc_now_iso()
    metrics = [
        payload.retrieval_relevance,
        payload.memory_update_accuracy,
        payload.duplicate_reduction,
        payload.contradiction_resolution_accuracy,
        payload.retention_quality,
        payload.task_success_rate,
        payload.token_consumption,
        payload.retrieval_latency_ms,
    ]
    status = "recorded" if any(m is not None for m in metrics) else "pending"

    with get_connection(engine.db_path) as conn:
        conn.execute(
            """
            INSERT INTO experiment_observations (
                id, experiment_name, framework_variant, retrieval_relevance, memory_update_accuracy,
                duplicate_reduction, contradiction_resolution_accuracy, retention_quality,
                task_success_rate, token_consumption, retrieval_latency_ms, notes, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                obs_id,
                payload.experiment_name.strip(),
                payload.framework_variant,
                payload.retrieval_relevance,
                payload.memory_update_accuracy,
                payload.duplicate_reduction,
                payload.contradiction_resolution_accuracy,
                payload.retention_quality,
                payload.task_success_rate,
                payload.token_consumption,
                payload.retrieval_latency_ms,
                payload.notes.strip(),
                status,
                now,
            ),
        )
        row = conn.execute("SELECT * FROM experiment_observations WHERE id = ?", (obs_id,)).fetchone()
    return dict(row)


@router.delete("/experiments/{observation_id}")
def delete_experiment_observation(observation_id: str):
    with get_connection(engine.db_path) as conn:
        cur = conn.execute("DELETE FROM experiment_observations WHERE id = ?", (observation_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Experiment observation not found.")
    return {"deleted": observation_id}
