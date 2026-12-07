"""Initial operational seed data for interactive Continual Memory exploration.

Seeds a realistic software-engineering agent memory graph on first startup
(without fabricating any research benchmark results or experiment metrics).
"""

import json
import uuid
from datetime import datetime, timedelta, timezone

from .database import get_connection
from .embeddings import embed_text


def seed_demo_memories(db_path: str, force: bool = False) -> bool:
    """Populate initial interactive memories if the database is empty (or force=True)."""
    with get_connection(db_path) as conn:
        count = conn.execute("SELECT COUNT(*) FROM memories").fetchone()[0]
        if count > 0 and not force:
            return False

        if force:
            conn.execute("DELETE FROM memory_edges")
            conn.execute("DELETE FROM memory_versions")
            conn.execute("DELETE FROM memories")
            conn.execute("DELETE FROM operation_logs")
            conn.execute("DELETE FROM bandit_stats")

        now = datetime.now(timezone.utc)

        def ts(hours_ago: float) -> str:
            return (now - timedelta(hours=hours_ago)).isoformat()

        seed_records = [
            {
                "id": "mem_redis_prob",
                "title": "Redis connection timeout under burst traffic",
                "content": "Worker agents experienced Redis connection timeout errors during concurrent batch ingestion when socket_timeout=1s and single shared client was used.",
                "memory_type": "problem",
                "group_name": "database experiences",
                "importance": 0.88,
                "usefulness": 0.82,
                "access_count": 7,
                "version": 1,
                "status": "active",
                "tags": ["redis", "timeout", "concurrency"],
                "created_at": ts(48),
                "updated_at": ts(48),
                "last_accessed_at": ts(2),
            },
            {
                "id": "mem_redis_sol",
                "title": "Bounded Redis connection pool with exponential backoff",
                "content": "Configure Redis BlockingConnectionPool(max_connections=50, timeout=3s) with jittered exponential backoff (3 retries) to resolve burst timeout failures.",
                "memory_type": "solution",
                "group_name": "database experiences",
                "importance": 0.92,
                "usefulness": 0.90,
                "access_count": 11,
                "version": 2,
                "status": "active",
                "tags": ["redis", "connection-pool", "backoff"],
                "created_at": ts(46),
                "updated_at": ts(6),
                "last_accessed_at": ts(1),
                "history": [
                    (1, "Use Redis retry loop with 5s timeout", "Initial workaround after first incident", "created", ts(46)),
                    (2, "Configure Redis BlockingConnectionPool(max_connections=50, timeout=3s) with jittered exponential backoff (3 retries) to resolve burst timeout failures.", "Updated with bounded pooling and faster 3s timeout", "contradiction_resolved", ts(6)),
                ],
            },
            {
                "id": "mem_pg_pool",
                "title": "PostgreSQL connection pool exhaustion in async workers",
                "content": "Unclosed SQLAlchemy async sessions caused PostgreSQL pool exhaustion after 15 minutes of continuous agent tool execution.",
                "memory_type": "experience",
                "group_name": "database experiences",
                "importance": 0.81,
                "usefulness": 0.76,
                "access_count": 5,
                "version": 1,
                "status": "active",
                "tags": ["postgres", "pool", "async"],
                "created_at": ts(36),
                "updated_at": ts(36),
                "last_accessed_at": ts(5),
            },
            {
                "id": "mem_jwt_dec",
                "title": "Adopt short-lived JWT with rotating refresh tokens",
                "content": "Use 15-minute access JWTs paired with single-use rotating refresh tokens stored in Redis instead of 24-hour static bearer tokens.",
                "memory_type": "decision",
                "group_name": "auth & security",
                "importance": 0.86,
                "usefulness": 0.84,
                "access_count": 6,
                "version": 2,
                "status": "active",
                "tags": ["jwt", "security", "refresh-token"],
                "created_at": ts(72),
                "updated_at": ts(18),
                "last_accessed_at": ts(4),
                "history": [
                    (1, "Issue 24-hour stateless JWT tokens for API agents", "Initial auth architecture choice", "created", ts(72)),
                    (2, "Use 15-minute access JWTs paired with single-use rotating refresh tokens stored in Redis instead of 24-hour static bearer tokens.", "Resolved security review contradiction on token revocation", "contradiction_resolved", ts(18)),
                ],
            },
            {
                "id": "mem_ucb_plan",
                "title": "Adaptive retrieval plan for multi-step debugging",
                "content": "When agent enters a stuck state (repeated tool error), switch from top-3 semantic lookup to graph_hybrid expansion across SOLVES and CAUSED_BY edges.",
                "memory_type": "plan",
                "group_name": "agent planning",
                "importance": 0.90,
                "usefulness": 0.88,
                "access_count": 9,
                "version": 1,
                "status": "active",
                "tags": ["ucb", "plan", "debugging", "graph"],
                "created_at": ts(28),
                "updated_at": ts(28),
                "last_accessed_at": ts(1.5),
            },
            {
                "id": "mem_cache_know",
                "title": "Cache stampede mitigation via probabilistic early refresh",
                "content": "High-traffic key expiration triggers simultaneous DB recomputation; apply mutex lock or probabilistic early expiration (XFetch) to stabilize tail latency.",
                "memory_type": "knowledge",
                "group_name": "infrastructure",
                "importance": 0.79,
                "usefulness": 0.74,
                "access_count": 4,
                "version": 1,
                "status": "active",
                "tags": ["cache", "latency", "xfetch"],
                "created_at": ts(30),
                "updated_at": ts(30),
                "last_accessed_at": ts(8),
            },
            {
                "id": "mem_old_log",
                "title": "Legacy debug print verbosity in local sandbox",
                "content": "Temporary verbose stdout logging enabled during early prototype testing.",
                "memory_type": "experience",
                "group_name": "general",
                "importance": 0.22,
                "usefulness": 0.20,
                "access_count": 0,
                "version": 1,
                "status": "active",
                "tags": ["logging", "legacy"],
                "created_at": ts(96),
                "updated_at": ts(96),
                "last_accessed_at": ts(96),
            },
            {
                "id": "mem_old_auth",
                "title": "Static 24-hour API key caching in client memory",
                "content": "Deprecated pattern: cache static bearer token in client local state for 24 hours without refresh rotation.",
                "memory_type": "decision",
                "group_name": "auth & security",
                "importance": 0.30,
                "usefulness": 0.25,
                "access_count": 1,
                "version": 1,
                "status": "archived",
                "tags": ["jwt", "deprecated"],
                "created_at": ts(120),
                "updated_at": ts(20),
                "last_accessed_at": ts(80),
            },
        ]

        for rec in seed_records:
            emb = embed_text(f"{rec['title']} {rec['content']}")
            conn.execute(
                """
                INSERT INTO memories (
                    id, title, content, memory_type, group_name, importance, usefulness,
                    access_count, version, status, embedding_json, tags_json,
                    created_at, updated_at, last_accessed_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rec["id"],
                    rec["title"],
                    rec["content"],
                    rec["memory_type"],
                    rec["group_name"],
                    rec["importance"],
                    rec["usefulness"],
                    rec["access_count"],
                    rec["version"],
                    rec["status"],
                    json.dumps(emb),
                    json.dumps(rec["tags"]),
                    rec["created_at"],
                    rec["updated_at"],
                    rec["last_accessed_at"],
                ),
            )

            history = rec.get("history")
            if history:
                for ver, content, reason, ctype, created in history:
                    conn.execute(
                        """
                        INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (f"ver_{uuid.uuid4().hex[:10]}", rec["id"], ver, rec["title"], content, reason, ctype, created),
                    )
            else:
                conn.execute(
                    """
                    INSERT INTO memory_versions (id, memory_id, version, title, content, change_reason, change_type, created_at)
                    VALUES (?, ?, 1, ?, ?, 'Initial seeded experience', 'created', ?)
                    """,
                    (f"ver_{uuid.uuid4().hex[:10]}", rec["id"], rec["title"], rec["content"], rec["created_at"]),
                )

        seed_edges = [
            ("mem_redis_sol", "mem_redis_prob", "SOLVES", 0.95, ts(46)),
            ("mem_redis_prob", "mem_pg_pool", "SIMILAR_TO", 0.72, ts(36)),
            ("mem_redis_sol", "mem_cache_know", "DEPENDS_ON", 0.78, ts(28)),
            ("mem_ucb_plan", "mem_redis_sol", "DEPENDS_ON", 0.84, ts(24)),
            ("mem_jwt_dec", "mem_old_auth", "SUPERSEDES", 0.96, ts(18)),
            ("mem_jwt_dec", "mem_redis_sol", "DEPENDS_ON", 0.68, ts(18)),
        ]
        for src, tgt, rtype, weight, created in seed_edges:
            conn.execute(
                """
                INSERT INTO memory_edges (id, source_id, target_id, relation_type, weight, metadata_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (f"edge_{uuid.uuid4().hex[:8]}", src, tgt, rtype, weight, json.dumps({"seeded": True}), created),
            )

        seed_logs = [
            ("store", 'memory.store("Redis connection timeout under burst traffic", type="problem")', "success", "mem_redis_prob", 4.2, ts(48)),
            ("update", 'memory.update("mem_redis_sol", "Use BlockingConnectionPool(max_connections=50, timeout=3s)")', "updated", "mem_redis_sol", 6.1, ts(6)),
            ("forget", 'memory.forget("mem_old_auth", mode="archive")', "success", "mem_old_auth", 2.9, ts(20)),
        ]
        for op, cmd, st, mid, lat, created in seed_logs:
            conn.execute(
                """
                INSERT INTO operation_logs (id, operation, command_text, status, memory_id, details_json, latency_ms, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (f"log_{uuid.uuid4().hex[:10]}", op, cmd, st, mid, "{}", lat, created),
            )

        return True
