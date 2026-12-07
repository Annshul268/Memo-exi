"""Pydantic schemas for Continual Memory requests, responses, and domain models."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


MemoryType = Literal["experience", "problem", "solution", "decision", "knowledge", "plan"]
MemoryStatus = Literal["active", "consolidated", "archived"]
RelationType = Literal[
    "SOLVES",
    "CAUSED_BY",
    "DEPENDS_ON",
    "SIMILAR_TO",
    "UPDATED_BY",
    "SUPERSEDES",
    "DERIVED_FROM",
]
RetrievalStrategy = Literal["graph_hybrid", "semantic", "temporal", "ucb_adaptive"]


class MemoryCreateRequest(BaseModel):
    content: str = Field(..., min_length=2, max_length=4000)
    title: Optional[str] = Field(default=None, max_length=200)
    memory_type: MemoryType = "experience"
    group_name: str = Field(default="general", max_length=100)
    importance: float = Field(default=0.7, ge=0.0, le=1.0)
    tags: List[str] = Field(default_factory=list)
    auto_update_on_match: bool = True
    extract_structured: bool = True


class MemoryUpdateRequest(BaseModel):
    new_content: str = Field(..., min_length=2, max_length=4000)
    new_title: Optional[str] = Field(default=None, max_length=200)
    change_reason: str = Field(default="Adaptive experience update", max_length=300)
    importance: Optional[float] = Field(default=None, ge=0.0, le=1.0)


class MemoryRecallRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=25)
    strategy: RetrievalStrategy = "graph_hybrid"
    memory_types: Optional[List[MemoryType]] = None
    include_archived: bool = False
    task_phase: str = Field(default="execution", max_length=60)
    is_stuck: bool = False


class ConsolidateRequest(BaseModel):
    group_name: Optional[str] = Field(default=None, max_length=100)
    memory_ids: Optional[List[str]] = None
    min_cluster_size: int = Field(default=2, ge=2, le=20)


class EdgeCreateRequest(BaseModel):
    source_id: str
    target_id: str
    relation_type: RelationType
    weight: float = Field(default=0.85, ge=0.0, le=1.0)


class ForgetRequest(BaseModel):
    mode: Literal["archive", "prune"] = "archive"
    reason: str = Field(default="Adaptive forgetting policy", max_length=300)


class RetentionPolicyRequest(BaseModel):
    dry_run: bool = True
    threshold: Optional[float] = Field(default=None, ge=0.0, le=1.0)


class TerminalCommandRequest(BaseModel):
    command: str = Field(..., min_length=1, max_length=2000)


class ExperimentObservationCreate(BaseModel):
    experiment_name: str = Field(..., min_length=2, max_length=160)
    framework_variant: Literal[
        "Traditional RAG",
        "Graph-Based Memory",
        "Base MEMCON",
        "Continual Memory (Proposed)",
    ]
    retrieval_relevance: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    memory_update_accuracy: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    duplicate_reduction: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    contradiction_resolution_accuracy: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    retention_quality: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    task_success_rate: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    token_consumption: Optional[int] = Field(default=None, ge=0)
    retrieval_latency_ms: Optional[float] = Field(default=None, ge=0.0)
    notes: str = Field(default="", max_length=1000)


class MemoryItem(BaseModel):
    id: str
    title: str
    content: str
    memory_type: MemoryType
    group_name: str
    importance: float
    usefulness: float
    access_count: int
    version: int
    status: MemoryStatus
    tags: List[str]
    retention_score: float
    created_at: str
    updated_at: str
    last_accessed_at: str


class MemoryVersionItem(BaseModel):
    id: str
    memory_id: str
    version: int
    title: str
    content: str
    change_reason: str
    change_type: str
    created_at: str


class MemoryEdgeItem(BaseModel):
    id: str
    source_id: str
    target_id: str
    relation_type: RelationType
    weight: float
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: str


class RecallExplanation(BaseModel):
    semantic_score: float
    temporal_score: float
    importance_score: float
    graph_boost: float
    final_score: float
    strategy_used: str
    matched_relations: List[str] = Field(default_factory=list)
    bandit_action: Optional[str] = None
    rationale: str


class RecalledMemory(BaseModel):
    memory: MemoryItem
    explanation: RecallExplanation
    related_memories: List[MemoryItem] = Field(default_factory=list)


class TerminalExecutionResult(BaseModel):
    command: str
    status: Literal["success", "updated", "warning", "error"]
    operation: str
    memory_id: Optional[str] = None
    timestamp: str
    latency_ms: float
    summary: str
    result: Any = None
    related_memories: List[MemoryItem] = Field(default_factory=list)
