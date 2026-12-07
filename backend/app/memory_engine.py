"""Core Continual Memory Management Engine.

Implements the six proposed continual memory lifecycle modules extending MEMCON:
A. Continuous Memory Formation
B. Adaptive Memory Updating & Contradiction Resolution
C. Temporal Memory Management & Versioning
D. Memory Consolidation
E. Adaptive Forgetting and Retention
F. Context-Aware Memory Retrieval (with MEMCON-inspired UCB Bandit option)
"""

import json
import math
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from .config import settings
from .database import get_connection
from .embeddings import combined_similarity, detect_contradiction, embed_text
from .llm_provider import extract_structured_memory, synthesize_consolidated_knowledge
from .models import (
    MemoryEdgeItem,
    MemoryItem,
    MemoryVersionItem,
    RecallExplanation,
    RecalledMemory,
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _parse_iso(ts: str) -> datetime:
    dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def compute_retention_score(
    importance: float,
    usefulness: float,
    access_count: int,
    last_accessed_at: str,
    decay_lambda: Optional[float] = None,
) -> float:
    """Compute composite temporal retention score R(m) in [0, 1].

    Balances intrinsic importance, exponential recency decay since last access,
    logarithmic access frequency, and empirical usefulness feedback.
    """
    lam = decay_lambda if decay_lambda is not None else settings.decay_lambda
    now = datetime.now(timezone.utc)
    age_hours = max(0.0, (now - _parse_iso(last_accessed_at)).total_seconds() / 3600.0)
    recency = math.exp(-lam * age_hours)
    frequency = min(1.0, math.log(1.0 + max(0, access_count)) / math.log(11.0))
    score = 0.35 * importance + 0.30 * recency + 0.20 * frequency + 0.15 * usefulness
    return round(max(0.0, min(1.0, score)), 4)


def _row_to_memory(row: Any) -> MemoryItem:
    return MemoryItem(
        id=row["id"],
        title=row["title"],
        content=row["content"],
        memory_type=row["memory_type"],
        group_name=row["group_name"],
        importance=round(float(row["importance"]), 4),
        usefulness=round(float(row["usefulness"]), 4),
        access_count=int(row["access_count"]),
        version=int(row["version"]),
        status=row["status"],
        tags=json.loads(row["tags_json"]),
        retention_score=compute_retention_score(
            float(row["importance"]),
            float(row["usefulness"]),
            int(row["access_count"]),
            row["last_accessed_at"],
        ),
        created_at=row["created_at"],
        updated_at=row["updated_at"],
        last_accessed_at=row["last_accessed_at"],
    )


def _row_to_edge(row: Any) -> MemoryEdgeItem:
    return MemoryEdgeItem(
        id=row["id"],
        source_id=row["source_id"],
        target_id=row["target_id"],
        relation_type=row["relation_type"],
        weight=round(float(row["weight"]), 4),
        metadata=json.loads(row["metadata_json"]),
        created_at=row["created_at"],
    )


def _infer_relation_type(source_type: str, target_type: str, is_contradiction: bool) -> str:
    if is_contradiction:
        return "SUPERSEDES"
    if source_type == "solution" and target_type == "problem":
        return "SOLVES"
    if source_type == "problem" and target_type in ("experience", "decision"):
        return "CAUSED_BY"
    if source_type == "plan" and target_type in ("knowledge", "solution"):
        return "DEPENDS_ON"
    return "SIMILAR_TO"


class ContinualMemoryEngine:
    """Persistent continual memory engine backed by SQLite, embeddings, and graph edges."""

    def __init__(self, db_path: Optional[str] = None) -> None:
        self.db_path = db_path or settings.db_path

    def log_operation(
        self,
        operation: str,
        command_text: str,
        status: str,
        memory_id: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        latency_ms: float = 0.0,
    ) -> None:
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO operation_logs (id, operation, command_text, status, memory_id, details_json, latency_ms, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"log_{uuid.uuid4().hex[:10]}",
                    operation,
                    command_text,
                    status,
                    memory_id,
                    json.dumps(details or {}),
                    round(latency_ms, 2),
                    utc_now_iso(),
                ),
            )

    # ------------------------------------------------------------------
    # Module A & B: Continuous Memory Formation & Adaptive Updating
    # ------------------------------------------------------------------
    def store_memory(
        self,
        content: str,
        title: Optional[str] = None,
        memory_type: str = "experience",
        group_name: str = "general",
        importance: float = 0.7,
        tags: Optional[List[str]] = None,
        auto_update_on_match: bool = True,
        extract_structured: bool = True,
        custom_timestamp: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Store a new memory or adaptively update a closely matching existing memory."""
        start = time.perf_counter()

        if extract_structured:
            structured = extract_structured_memory(
                raw_text=content,
                title=title,
                memory_type=memory_type,
                group_name=group_name,
                tags=tags,
            )
        else:
            structured = {
                "title": (title or content[:64]).strip(),
                "content": content.strip(),
                "memory_type": memory_type,
                "group_name": group_name.strip().lower(),
                "tags": tags or [],
            }

        final_title = str(structured["title"])
        final_content = str(structured["content"])
        final_group = str(structured["group_name"])
        final_tags = list(structured["tags"])
        embedding = embed_text(f"{final_title} {final_content}")
        now = custom_timestamp or utc_now_iso()

        with get_connection(self.db_path) as conn:
            active_rows = conn.execute(
                "SELECT * FROM memories WHERE status = 'active'"
            ).fetchall()

            best_match = None
            best_sim = 0.0
            related_candidates: List[Tuple[Any, float, bool, Optional[str]]] = []

            for row in active_rows:
                row_vec = json.loads(row["embedding_json"])
                row_text = f"{row['title']} {row['content']}"
                sim = combined_similarity(f"{final_title} {final_content}", embedding, row_text, row_vec)
                contradicts, contradiction_reason = detect_contradiction(row["content"], final_content)

                if sim >= settings.related_similarity_threshold or (contradicts and sim >= 0.25):
                    related_candidates.append((row, sim, contradicts, contradiction_reason))
                if sim > best_sim:
                    best_sim = sim
                    best_match = (row, sim, contradicts, contradiction_reason)

            # Module B: Adaptive updating instead of duplicate creation
            if auto_update_on_match and best_match is not None:
                match_row, sim, contradicts, contradiction_reason = best_match
                should_merge = sim >= settings.duplicate_similarity_threshold or (contradicts and sim >= 0.55)
                if should_merge:
                    updated_res = self.update_memory(
                        identifier=match_row["id"],
                        new_content=final_content,
                        new_title=final_title if len(final_title) > len(match_row["title"]) else None,
                        change_reason=(
                            contradiction_reason
                            if contradicts and contradiction_reason
                            else f"Adaptive duplicate merge (similarity={sim:.2f})"
                        ),
                        importance=max(float(match_row["importance"]), importance),
                    )
                    latency_ms = (time.perf_counter() - start) * 1000.0
                    updated_res["action"] = "updated_existing"
                    updated_res["similarity"] = sim
                    updated_res["contradiction_detected"] = contradicts
                    updated_res["latency_ms"] = round(latency_ms, 2)
                    return updated_res

            # Module A: Incremental creation of structured memory + v1 snapshot
            memory_id = f"mem_{uuid.uuid4().hex[:8]}"
            conn.execute(
                """
                INSERT INTO memories (
                    id, title, content, memory_type, group_name, importance, usefulness,
                    access_count, version, status, embedding_json, tags_json,
                    created_at, updated_at, last_accessed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    memory_id,
                    final_title,
                    final_content,
                    memory_type,
                    final_group,
                    float(importance),
                    0.55,
                    0,
                    1,
                    "active",
                    json.dumps(embedding),
                    json.dumps(final_tags),
                    now,
                    now,
                    now,
                ),
            )

            conn.execute(
                """
                INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"ver_{uuid.uuid4().hex[:10]}",
                    memory_id,
                    1,
                    final_title,
                    final_content,
                    "Initial memory formation",
                    "created",
                    now,
                ),
            )

            # Relationship discovery: connect up to 3 strongest semantic neighbors
            related_candidates.sort(key=lambda item: item[1], reverse=True)
            created_edges: List[MemoryEdgeItem] = []
            for rel_row, rel_sim, contradicts, reason in related_candidates[:3]:
                rel_type = _infer_relation_type(memory_type, rel_row["memory_type"], contradicts)
                edge_id = f"edge_{uuid.uuid4().hex[:8]}"
                metadata = {"similarity": rel_sim}
                if reason:
                    metadata["contradiction_reason"] = reason
                conn.execute(
                    """
                    INSERT INTO memory_edges (id, source_id, target_id, relation_type, weight, metadata_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (edge_id, memory_id, rel_row["id"], rel_type, round(max(0.4, rel_sim), 3), json.dumps(metadata), now),
                )
                created_edges.append(
                    MemoryEdgeItem(
                        id=edge_id,
                        source_id=memory_id,
                        target_id=rel_row["id"],
                        relation_type=rel_type,  # type: ignore[arg-type]
                        weight=round(max(0.4, rel_sim), 3),
                        metadata=metadata,
                        created_at=now,
                    )
                )

            new_row = conn.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
            memory_item = _row_to_memory(new_row)

        related_memories = self.get_connected_memories(memory_id)
        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="store",
            command_text=f'memory.store("{final_title}", type="{memory_type}")',
            status="success",
            memory_id=memory_id,
            details={"group": final_group, "edges_created": len(created_edges)},
            latency_ms=latency_ms,
        )
        return {
            "action": "created",
            "memory": memory_item,
            "edges_created": created_edges,
            "related_memories": related_memories,
            "contradiction_detected": False,
            "latency_ms": round(latency_ms, 2),
        }

    # ------------------------------------------------------------------
    # Module B & C: Adaptive Memory Updating & Temporal Versioning
    # ------------------------------------------------------------------
    def resolve_memory_row(self, conn: Any, identifier: str) -> Optional[Any]:
        """Find a memory by exact ID, exact title (case-insensitive), or best semantic match."""
        row = conn.execute("SELECT * FROM memories WHERE id = ?", (identifier,)).fetchone()
        if row:
            return row

        row = conn.execute(
            "SELECT * FROM memories WHERE LOWER(title) = LOWER(?)", (identifier.strip(),)
        ).fetchone()
        if row:
            return row

        # Fallback: best semantic match above 0.45
        query_vec = embed_text(identifier)
        rows = conn.execute("SELECT * FROM memories WHERE status != 'archived'").fetchall()
        best_row = None
        best_sim = 0.0
        for candidate in rows:
            cand_vec = json.loads(candidate["embedding_json"])
            sim = combined_similarity(
                identifier, query_vec, f"{candidate['title']} {candidate['content']}", cand_vec
            )
            if identifier.lower() in candidate["title"].lower() or identifier.lower() in candidate["content"].lower():
                sim = max(sim, 0.72)
            if sim > best_sim:
                best_sim = sim
                best_row = candidate
        return best_row if best_sim >= 0.45 else None

    def update_memory(
        self,
        identifier: str,
        new_content: str,
        new_title: Optional[str] = None,
        change_reason: str = "Adaptive experience update",
        importance: Optional[float] = None,
    ) -> Dict[str, Any]:
        """Update an existing memory in-place while preserving immutable version history."""
        start = time.perf_counter()
        now = utc_now_iso()

        with get_connection(self.db_path) as conn:
            row = self.resolve_memory_row(conn, identifier)
            if not row:
                raise KeyError(f"No memory found matching '{identifier}'")

            memory_id = row["id"]
            old_content = row["content"]
            contradicts, contradiction_reason = detect_contradiction(old_content, new_content)

            updated_title = new_title.strip() if new_title and new_title.strip() else row["title"]
            if contradicts or change_reason.lower().startswith("explicit"):
                merged_content = new_content.strip()
                change_type = "contradiction_resolved"
                reason = contradiction_reason or change_reason
            else:
                # Merge non-contradicting complementary context cleanly
                if new_content.strip().lower() in old_content.lower():
                    merged_content = old_content
                elif old_content.strip().lower() in new_content.lower():
                    merged_content = new_content.strip()
                else:
                    merged_content = f"{old_content.rstrip('.')} | Updated: {new_content.strip()}"
                change_type = "updated"
                reason = change_reason

            new_version = int(row["version"]) + 1
            new_importance = float(importance) if importance is not None else min(1.0, float(row["importance"]) + 0.05)
            new_embedding = embed_text(f"{updated_title} {merged_content}")

            conn.execute(
                """
                UPDATE memories
                SET title = ?, content = ?, version = ?, importance = ?, usefulness = MIN(1.0, usefulness + 0.08),
                    embedding_json = ?, updated_at = ?, last_accessed_at = ?, status = 'active'
                WHERE id = ?
                """,
                (
                    updated_title,
                    merged_content,
                    new_version,
                    new_importance,
                    json.dumps(new_embedding),
                    now,
                    now,
                    memory_id,
                ),
            )

            conn.execute(
                """
                INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"ver_{uuid.uuid4().hex[:10]}",
                    memory_id,
                    new_version,
                    updated_title,
                    merged_content,
                    reason,
                    change_type,
                    now,
                ),
            )

            if contradicts:
                # Record self-evolution / contradiction resolution edge metadata if linked neighbors exist
                neighbors = conn.execute(
                    "SELECT target_id FROM memory_edges WHERE source_id = ? LIMIT 1", (memory_id,)
                ).fetchall()
                for n in neighbors:
                    conn.execute(
                        """
                        INSERT INTO memory_edges (id, source_id, target_id, relation_type, weight, metadata_json, created_at)
                        VALUES (?, ?, ?, 'UPDATED_BY', 0.9, ?, ?)
                        """,
                        (
                            f"edge_{uuid.uuid4().hex[:8]}",
                            n["target_id"],
                            memory_id,
                            json.dumps({"reason": reason, "version": new_version}),
                            now,
                        ),
                    )

            updated_row = conn.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
            memory_item = _row_to_memory(updated_row)

        related = self.get_connected_memories(memory_id)
        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="update",
            command_text=f'memory.update("{identifier}", ...)',
            status="updated",
            memory_id=memory_id,
            details={"version": memory_item.version, "contradiction_resolved": contradicts, "reason": reason},
            latency_ms=latency_ms,
        )
        return {
            "action": "updated",
            "memory": memory_item,
            "previous_content": old_content,
            "change_type": change_type,
            "change_reason": reason,
            "contradiction_detected": contradicts,
            "related_memories": related,
            "latency_ms": round(latency_ms, 2),
        }

    # ------------------------------------------------------------------
    # Module D: Memory Consolidation
    # ------------------------------------------------------------------
    def consolidate_memories(
        self,
        group_name: Optional[str] = None,
        memory_ids: Optional[List[str]] = None,
        min_cluster_size: int = 2,
    ) -> Dict[str, Any]:
        """Consolidate related memories into a higher-level synthesized knowledge node."""
        start = time.perf_counter()
        now = utc_now_iso()

        with get_connection(self.db_path) as conn:
            if memory_ids:
                placeholders = ",".join("?" for _ in memory_ids)
                rows = conn.execute(
                    f"SELECT * FROM memories WHERE id IN ({placeholders}) AND status = 'active'",
                    tuple(memory_ids),
                ).fetchall()
                target_group = group_name or (rows[0]["group_name"] if rows else "general")
            elif group_name:
                rows = conn.execute(
                    "SELECT * FROM memories WHERE LOWER(group_name) = LOWER(?) AND status = 'active'",
                    (group_name.strip(),),
                ).fetchall()
                if not rows:
                    # Fallback to substring match in group or tags/content
                    rows = conn.execute(
                        """
                        SELECT * FROM memories
                        WHERE status = 'active' AND (
                            LOWER(group_name) LIKE ? OR LOWER(content) LIKE ? OR LOWER(title) LIKE ?
                        )
                        """,
                        (f"%{group_name.lower()}%", f"%{group_name.lower()}%", f"%{group_name.lower()}%"),
                    ).fetchall()
                target_group = group_name.strip().lower()
            else:
                # Pick largest active group with >= min_cluster_size
                grp_row = conn.execute(
                    """
                    SELECT group_name, COUNT(*) as cnt FROM memories
                    WHERE status = 'active'
                    GROUP BY group_name
                    HAVING cnt >= ?
                    ORDER BY cnt DESC LIMIT 1
                    """,
                    (min_cluster_size,),
                ).fetchone()
                if not grp_row:
                    raise ValueError("No active memory group has enough records to consolidate.")
                target_group = grp_row["group_name"]
                rows = conn.execute(
                    "SELECT * FROM memories WHERE group_name = ? AND status = 'active'",
                    (target_group,),
                ).fetchall()

            if len(rows) < min_cluster_size:
                raise ValueError(
                    f"Found {len(rows)} active memories in '{target_group}'; need at least {min_cluster_size} to consolidate."
                )

            source_dicts = [
                {"id": r["id"], "title": r["title"], "content": r["content"], "importance": r["importance"]}
                for r in rows
            ]
            synthesized = synthesize_consolidated_knowledge(source_dicts, target_group)
            new_id = f"mem_{uuid.uuid4().hex[:8]}"
            avg_imp = min(1.0, sum(float(r["importance"]) for r in rows) / len(rows) + 0.12)
            emb = embed_text(f"{synthesized['title']} {synthesized['content']}")

            conn.execute(
                """
                INSERT INTO memories (
                    id, title, content, memory_type, group_name, importance, usefulness,
                    access_count, version, status, embedding_json, tags_json,
                    created_at, updated_at, last_accessed_at
                ) VALUES (?, ?, ?, 'knowledge', ?, ?, ?, 1, 1, 'active', ?, ?, ?, ?, ?)
                """,
                (
                    new_id,
                    synthesized["title"],
                    synthesized["content"],
                    target_group,
                    round(avg_imp, 3),
                    0.85,
                    json.dumps(emb),
                    json.dumps(["consolidated", target_group.replace(" ", "-")]),
                    now,
                    now,
                    now,
                ),
            )
            conn.execute(
                """
                INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                VALUES (?, ?, 1, ?, ?, ?, 'consolidated', ?)
                """,
                (
                    f"ver_{uuid.uuid4().hex[:10]}",
                    new_id,
                    synthesized["title"],
                    synthesized["content"],
                    f"Consolidated from {len(rows)} related memories",
                    now,
                ),
            )

            source_items: List[MemoryItem] = []
            for r in rows:
                conn.execute(
                    "UPDATE memories SET status = 'consolidated', updated_at = ? WHERE id = ?",
                    (now, r["id"]),
                )
                conn.execute(
                    """
                    INSERT INTO memory_edges (id, source_id, target_id, relation_type, weight, metadata_json, created_at)
                    VALUES (?, ?, ?, 'DERIVED_FROM', 0.95, ?, ?)
                    """,
                    (
                        f"edge_{uuid.uuid4().hex[:8]}",
                        new_id,
                        r["id"],
                        json.dumps({"consolidation_group": target_group}),
                        now,
                    ),
                )
                conn.execute(
                    """
                    INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, 'consolidated', ?)
                    """,
                    (
                        f"ver_{uuid.uuid4().hex[:10]}",
                        r["id"],
                        int(r["version"]),
                        r["title"],
                        r["content"],
                        f"Consolidated into {new_id}",
                        now,
                    ),
                )
                updated_src = conn.execute("SELECT * FROM memories WHERE id = ?", (r["id"],)).fetchone()
                source_items.append(_row_to_memory(updated_src))

            new_row = conn.execute("SELECT * FROM memories WHERE id = ?", (new_id,)).fetchone()
            consolidated_item = _row_to_memory(new_row)

        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="consolidate",
            command_text=f'memory.consolidate(group="{target_group}")',
            status="success",
            memory_id=new_id,
            details={"source_count": len(source_items), "group": target_group},
            latency_ms=latency_ms,
        )
        return {
            "consolidated_memory": consolidated_item,
            "source_memories": source_items,
            "group_name": target_group,
            "latency_ms": round(latency_ms, 2),
        }

    # ------------------------------------------------------------------
    # Module E: Adaptive Forgetting and Retention
    # ------------------------------------------------------------------
    def forget_memory(
        self,
        identifier: str,
        mode: str = "archive",
        reason: str = "Adaptive forgetting policy",
    ) -> Dict[str, Any]:
        """Archive or permanently prune a memory while preserving audit logs."""
        start = time.perf_counter()
        now = utc_now_iso()

        with get_connection(self.db_path) as conn:
            row = self.resolve_memory_row(conn, identifier)
            if not row:
                raise KeyError(f"No memory found matching '{identifier}'")

            memory_id = row["id"]
            memory_snapshot = _row_to_memory(row)

            if mode == "prune":
                conn.execute("DELETE FROM memories WHERE id = ?", (memory_id,))
                action_status = "pruned"
            else:
                conn.execute(
                    "UPDATE memories SET status = 'archived', updated_at = ? WHERE id = ?",
                    (now, memory_id),
                )
                conn.execute(
                    """
                    INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, 'archived', ?)
                    """,
                    (
                        f"ver_{uuid.uuid4().hex[:10]}",
                        memory_id,
                        int(row["version"]),
                        row["title"],
                        row["content"],
                        reason,
                        now,
                    ),
                )
                updated_row = conn.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
                memory_snapshot = _row_to_memory(updated_row)
                action_status = "archived"

        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="forget",
            command_text=f'memory.forget("{memory_id}", mode="{mode}")',
            status="success",
            memory_id=memory_id,
            details={"mode": mode, "reason": reason},
            latency_ms=latency_ms,
        )
        return {
            "action": action_status,
            "memory": memory_snapshot,
            "reason": reason,
            "latency_ms": round(latency_ms, 2),
        }

    def evaluate_retention_policy(self, dry_run: bool = True, threshold: Optional[float] = None) -> Dict[str, Any]:
        """Evaluate active memories against the composite retention score threshold."""
        start = time.perf_counter()
        cutoff = threshold if threshold is not None else settings.retention_threshold
        candidates: List[Dict[str, Any]] = []
        retained_count = 0
        archived_ids: List[str] = []

        with get_connection(self.db_path) as conn:
            rows = conn.execute("SELECT * FROM memories WHERE status = 'active'").fetchall()
            for row in rows:
                item = _row_to_memory(row)
                if item.retention_score < cutoff:
                    candidates.append(
                        {
                            "memory": item,
                            "retention_score": item.retention_score,
                            "threshold": cutoff,
                            "recommended_action": "archive",
                        }
                    )
                    if not dry_run:
                        archived_ids.append(item.id)
                else:
                    retained_count += 1

        if not dry_run:
            for mem_id in archived_ids:
                self.forget_memory(
                    mem_id,
                    mode="archive",
                    reason=f"Auto-archived: retention score below {cutoff:.2f}",
                )

        latency_ms = (time.perf_counter() - start) * 1000.0
        return {
            "dry_run": dry_run,
            "threshold": cutoff,
            "evaluated_count": len(candidates) + retained_count,
            "retained_count": retained_count,
            "candidate_count": len(candidates),
            "archived_ids": archived_ids,
            "candidates": candidates,
            "latency_ms": round(latency_ms, 2),
        }

    # ------------------------------------------------------------------
    # Module F: Context-Aware Retrieval (+ MEMCON UCB Bandit option)
    # ------------------------------------------------------------------
    def _select_ucb_action(self, conn: Any, state_key: str) -> str:
        """Select retrieval action using MEMCON-inspired UCB1 contextual bandit."""
        actions = ["RETRIEVE_TOP3", "RETRIEVE_TOP6", "GRAPH_EXPAND", "PLAN_INJECT"]
        rows = conn.execute(
            "SELECT action_name, pulls, total_reward FROM bandit_stats WHERE state_key = ?",
            (state_key,),
        ).fetchall()
        stats = {r["action_name"]: (int(r["pulls"]), float(r["total_reward"])) for r in rows}

        total_pulls = sum(p for p, _ in stats.values())
        for action in actions:
            if action not in stats or stats[action][0] == 0:
                return action

        best_action = actions[0]
        best_ucb = -1.0
        for action in actions:
            pulls, total_reward = stats[action]
            mean_reward = total_reward / pulls
            exploration = math.sqrt(2.0 * math.log(max(1, total_pulls)) / pulls)
            ucb = mean_reward + 0.35 * exploration
            if ucb > best_ucb:
                best_ucb = ucb
                best_action = action
        return best_action

    def _update_bandit(self, conn: Any, state_key: str, action_name: str, reward: float) -> None:
        now = utc_now_iso()
        conn.execute(
            """
            INSERT INTO bandit_stats (state_key, action_name, pulls, total_reward, updated_at)
            VALUES (?, ?, 1, ?, ?)
            ON CONFLICT(state_key, action_name) DO UPDATE SET
                pulls = pulls + 1,
                total_reward = total_reward + excluded.total_reward,
                updated_at = excluded.updated_at
            """,
            (state_key, action_name, reward, now),
        )

    def recall_memories(
        self,
        query: str,
        top_k: int = 5,
        strategy: str = "graph_hybrid",
        memory_types: Optional[List[str]] = None,
        include_archived: bool = False,
        task_phase: str = "execution",
        is_stuck: bool = False,
    ) -> Dict[str, Any]:
        """Retrieve relevant memories with explainable multi-factor scoring."""
        start = time.perf_counter()
        query_vec = embed_text(query)
        now = utc_now_iso()
        now_dt = _parse_iso(now)

        with get_connection(self.db_path) as conn:
            sql = "SELECT * FROM memories WHERE 1=1"
            params: List[Any] = []
            if not include_archived:
                sql += " AND status != 'archived'"
            if memory_types:
                placeholders = ",".join("?" for _ in memory_types)
                sql += f" AND memory_type IN ({placeholders})"
                params.extend(memory_types)

            rows = conn.execute(sql, tuple(params)).fetchall()
            all_edges = conn.execute("SELECT * FROM memory_edges").fetchall()

            # Build adjacency map
            adj: Dict[str, List[Tuple[str, str, float]]] = {}
            for e in all_edges:
                adj.setdefault(e["source_id"], []).append((e["target_id"], e["relation_type"], float(e["weight"])))
                adj.setdefault(e["target_id"], []).append((e["source_id"], e["relation_type"], float(e["weight"])))

            selected_action: Optional[str] = None
            effective_top_k = top_k
            effective_strategy = strategy
            if strategy == "ucb_adaptive":
                density = "dense" if len(rows) >= 8 else "sparse"
                state_key = f"{task_phase}|stuck={int(is_stuck)}|{density}"
                selected_action = self._select_ucb_action(conn, state_key)
                if selected_action == "RETRIEVE_TOP3":
                    effective_top_k = min(top_k, 3)
                elif selected_action == "RETRIEVE_TOP6":
                    effective_top_k = max(top_k, 6)
                elif selected_action == "PLAN_INJECT":
                    effective_strategy = "graph_hybrid"

            # First pass: semantic + temporal + importance scores
            prelim: List[Dict[str, Any]] = []
            sem_map: Dict[str, float] = {}
            for row in rows:
                row_vec = json.loads(row["embedding_json"])
                sem = combined_similarity(query, query_vec, f"{row['title']} {row['content']}", row_vec)
                sem_map[row["id"]] = sem

                age_hours = max(0.0, (now_dt - _parse_iso(row["updated_at"])).total_seconds() / 3600.0)
                temporal = round(math.exp(-settings.decay_lambda * age_hours), 4)
                imp = round(float(row["importance"]), 4)
                prelim.append({"row": row, "sem": sem, "temporal": temporal, "imp": imp})

            # Second pass: 1-hop graph propagation boost & final ranking
            scored: List[Tuple[float, Dict[str, Any], List[str], float]] = []
            for item in prelim:
                row = item["row"]
                mid = row["id"]
                neighbors = adj.get(mid, [])
                matched_rels: List[str] = []
                graph_boost = 0.0
                for n_id, rel_type, weight in neighbors:
                    n_sem = sem_map.get(n_id, 0.0)
                    if n_sem >= 0.25:
                        boost = n_sem * weight * 0.25
                        if boost > graph_boost:
                            graph_boost = boost
                        matched_rels.append(f"{rel_type} -> {n_id} ({n_sem:.2f})")
                graph_boost = round(min(0.25, graph_boost), 4)

                sem = item["sem"]
                temporal = item["temporal"]
                imp = item["imp"]

                if effective_strategy == "semantic":
                    final_score = sem
                elif effective_strategy == "temporal":
                    final_score = 0.50 * sem + 0.40 * temporal + 0.10 * imp
                else:  # graph_hybrid or ucb_adaptive
                    final_score = 0.52 * sem + 0.18 * temporal + 0.15 * imp + 0.15 * (graph_boost * 4.0)
                    if selected_action == "PLAN_INJECT" and row["memory_type"] in ("plan", "solution", "knowledge"):
                        final_score += 0.08

                final_score = round(min(1.0, final_score), 4)
                if sem >= 0.10 or graph_boost >= 0.06 or query.lower() in row["title"].lower() or query.lower() in row["content"].lower():
                    scored.append((final_score, item, matched_rels[:4], graph_boost))

            scored.sort(key=lambda x: x[0], reverse=True)
            top_scored = scored[:effective_top_k]

            # Update access counters on retrieved memories & reward UCB bandit
            results: List[RecalledMemory] = []
            row_by_id = {r["id"]: r for r in rows}
            for final_score, item, matched_rels, graph_boost in top_scored:
                row = item["row"]
                mid = row["id"]
                conn.execute(
                    "UPDATE memories SET access_count = access_count + 1, last_accessed_at = ? WHERE id = ?",
                    (now, mid),
                )
                refreshed = conn.execute("SELECT * FROM memories WHERE id = ?", (mid,)).fetchone()
                mem_obj = _row_to_memory(refreshed)

                related_mems: List[MemoryItem] = []
                seen_rel = set()
                for n_id, _, _ in adj.get(mid, []):
                    if n_id in row_by_id and n_id not in seen_rel:
                        seen_rel.add(n_id)
                        related_mems.append(_row_to_memory(row_by_id[n_id]))

                rationale = (
                    f"Matched via {strategy} (semantic={item['sem']:.2f}, "
                    f"temporal={item['temporal']:.2f}, importance={item['imp']:.2f}, "
                    f"graph_boost={graph_boost:.2f})"
                )
                results.append(
                    RecalledMemory(
                        memory=mem_obj,
                        explanation=RecallExplanation(
                            semantic_score=round(item["sem"], 4),
                            temporal_score=item["temporal"],
                            importance_score=item["imp"],
                            graph_boost=graph_boost,
                            final_score=final_score,
                            strategy_used=strategy,
                            matched_relations=matched_rels,
                            bandit_action=selected_action,
                            rationale=rationale,
                        ),
                        related_memories=related_mems[:4],
                    )
                )

            if strategy == "ucb_adaptive" and selected_action is not None:
                avg_rel = sum(r.explanation.final_score for r in results) / len(results) if results else 0.0
                self._update_bandit(conn, state_key, selected_action, avg_rel)

        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="recall",
            command_text=f'memory.recall("{query}")',
            status="success",
            memory_id=results[0].memory.id if results else None,
            details={
                "strategy": strategy,
                "returned_count": len(results),
                "top_relevance": results[0].explanation.final_score if results else 0.0,
                "bandit_action": results[0].explanation.bandit_action if results else None,
            },
            latency_ms=latency_ms,
        )
        return {
            "query": query,
            "strategy": strategy,
            "count": len(results),
            "results": results,
            "latency_ms": round(latency_ms, 2),
        }

    # ------------------------------------------------------------------
    # Inspection, Graph, & Dashboard Queries
    # ------------------------------------------------------------------
    def get_connected_memories(self, memory_id: str) -> List[MemoryItem]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute(
                """
                SELECT DISTINCT m.* FROM memories m
                JOIN memory_edges e ON (m.id = e.target_id AND e.source_id = ?)
                                    OR (m.id = e.source_id AND e.target_id = ?)
                WHERE m.id != ?
                """,
                (memory_id, memory_id, memory_id),
            ).fetchall()
            return [_row_to_memory(r) for r in rows]

    def get_memory_history(self, identifier: str) -> Dict[str, Any]:
        start = time.perf_counter()
        with get_connection(self.db_path) as conn:
            row = self.resolve_memory_row(conn, identifier)
            if not row:
                raise KeyError(f"No memory found matching '{identifier}'")
            memory_id = row["id"]
            mem_item = _row_to_memory(row)
            ver_rows = conn.execute(
                "SELECT * FROM memory_versions WHERE memory_id = ? ORDER BY version ASC, created_at ASC",
                (memory_id,),
            ).fetchall()
            versions = [
                MemoryVersionItem(
                    id=v["id"],
                    memory_id=v["memory_id"],
                    version=int(v["version"]),
                    title=v["title"],
                    content=v["content"],
                    change_reason=v["change_reason"],
                    change_type=v["change_type"],
                    created_at=v["created_at"],
                )
                for v in ver_rows
            ]
            edge_rows = conn.execute(
                "SELECT * FROM memory_edges WHERE source_id = ? OR target_id = ?",
                (memory_id, memory_id),
            ).fetchall()
            edges = [_row_to_edge(e) for e in edge_rows]

        related = self.get_connected_memories(memory_id)
        latency_ms = (time.perf_counter() - start) * 1000.0
        self.log_operation(
            operation="history",
            command_text=f'memory.history("{memory_id}")',
            status="success",
            memory_id=memory_id,
            details={"versions_count": len(versions)},
            latency_ms=latency_ms,
        )
        return {
            "memory": mem_item,
            "versions": versions,
            "edges": edges,
            "related_memories": related,
            "latency_ms": round(latency_ms, 2),
        }

    def list_memories(
        self,
        memory_type: Optional[str] = None,
        status: Optional[str] = None,
        group_name: Optional[str] = None,
    ) -> List[MemoryItem]:
        with get_connection(self.db_path) as conn:
            sql = "SELECT * FROM memories WHERE 1=1"
            params: List[Any] = []
            if memory_type:
                sql += " AND memory_type = ?"
                params.append(memory_type)
            if status:
                sql += " AND status = ?"
                params.append(status)
            if group_name:
                sql += " AND LOWER(group_name) = LOWER(?)"
                params.append(group_name)
            sql += " ORDER BY updated_at DESC"
            rows = conn.execute(sql, tuple(params)).fetchall()
            return [_row_to_memory(r) for r in rows]

    def create_edge(self, source_id: str, target_id: str, relation_type: str, weight: float = 0.85) -> MemoryEdgeItem:
        if source_id == target_id:
            raise ValueError("Source and target memory IDs must differ.")
        now = utc_now_iso()
        edge_id = f"edge_{uuid.uuid4().hex[:8]}"
        with get_connection(self.db_path) as conn:
            src = conn.execute("SELECT id FROM memories WHERE id = ?", (source_id,)).fetchone()
            tgt = conn.execute("SELECT id FROM memories WHERE id = ?", (target_id,)).fetchone()
            if not src or not tgt:
                raise KeyError("Both source_id and target_id must reference existing memories.")
            conn.execute(
                """
                INSERT INTO memory_edges (id, source_id, target_id, relation_type, weight, metadata_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (edge_id, source_id, target_id, relation_type, weight, json.dumps({"manual": True}), now),
            )
            row = conn.execute("SELECT * FROM memory_edges WHERE id = ?", (edge_id,)).fetchone()
            return _row_to_edge(row)

    def get_graph_data(self, include_archived: bool = True) -> Dict[str, Any]:
        with get_connection(self.db_path) as conn:
            if include_archived:
                mem_rows = conn.execute("SELECT * FROM memories ORDER BY created_at ASC").fetchall()
            else:
                mem_rows = conn.execute("SELECT * FROM memories WHERE status != 'archived' ORDER BY created_at ASC").fetchall()
            node_ids = {r["id"] for r in mem_rows}
            edge_rows = conn.execute("SELECT * FROM memory_edges").fetchall()
            edges = [
                _row_to_edge(e)
                for e in edge_rows
                if e["source_id"] in node_ids and e["target_id"] in node_ids
            ]
            nodes = [_row_to_memory(r) for r in mem_rows]
            return {"nodes": nodes, "edges": edges}

    def get_dashboard_stats(self) -> Dict[str, Any]:
        """Compute live operational statistics strictly from persisted SQLite records."""
        with get_connection(self.db_path) as conn:
            mem_rows = conn.execute("SELECT * FROM memories ORDER BY updated_at DESC").fetchall()
            memories = [_row_to_memory(r) for r in mem_rows]
            edge_count = conn.execute("SELECT COUNT(*) FROM memory_edges").fetchone()[0]
            version_count = conn.execute("SELECT COUNT(*) FROM memory_versions").fetchone()[0]

            logs = conn.execute(
                "SELECT * FROM operation_logs ORDER BY created_at DESC LIMIT 25"
            ).fetchall()

            recall_logs = conn.execute(
                "SELECT details_json FROM operation_logs WHERE operation = 'recall'"
            ).fetchall()
            relevances: List[float] = []
            for rl in recall_logs:
                details = json.loads(rl["details_json"])
                if "top_relevance" in details and float(details["top_relevance"]) > 0:
                    relevances.append(float(details["top_relevance"]))

            bandit_rows = conn.execute("SELECT * FROM bandit_stats ORDER BY pulls DESC LIMIT 10").fetchall()

        total = len(memories)
        newly_created = sum(1 for m in memories if m.version == 1 and m.status == "active")
        updated = sum(1 for m in memories if m.version > 1)
        consolidated = sum(1 for m in memories if m.status == "consolidated")
        archived = sum(1 for m in memories if m.status == "archived")
        avg_relevance = round(sum(relevances) / len(relevances), 4) if relevances else None

        by_type: Dict[str, int] = {}
        for m in memories:
            by_type[m.memory_type] = by_type.get(m.memory_type, 0) + 1

        access_distribution = [
            {
                "id": m.id,
                "title": m.title[:28] + ("..." if len(m.title) > 28 else ""),
                "access_count": m.access_count,
                "retention_score": m.retention_score,
                "version": m.version,
                "memory_type": m.memory_type,
            }
            for m in sorted(memories, key=lambda item: (-item.access_count, -item.retention_score))[:8]
        ]

        timeline = [
            {
                "id": l["id"],
                "operation": l["operation"],
                "command_text": l["command_text"],
                "status": l["status"],
                "memory_id": l["memory_id"],
                "details": json.loads(l["details_json"]),
                "latency_ms": float(l["latency_ms"]),
                "created_at": l["created_at"],
            }
            for l in logs
        ]

        return {
            "total_memories": total,
            "newly_created_memories": newly_created,
            "updated_memories": updated,
            "consolidated_memories": consolidated,
            "archived_memories": archived,
            "total_edges": edge_count,
            "total_versions": version_count,
            "average_retrieval_relevance": avg_relevance,
            "recall_evaluations_count": len(relevances),
            "by_type": by_type,
            "access_distribution": access_distribution,
            "timeline": timeline,
            "bandit_stats": [dict(b) for b in bandit_rows],
        }
