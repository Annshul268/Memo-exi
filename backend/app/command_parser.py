"""Safe AST-based command parser and dispatcher for the Live Terminal."""

import ast
import time
from typing import Any, Dict, List

from .memory_engine import ContinualMemoryEngine, utc_now_iso
from .models import TerminalExecutionResult


SUPPORTED_COMMANDS_HELP = [
    'memory.store("Redis connection timeout", type="experience")',
    'memory.recall("connection timeout", strategy="graph_hybrid")',
    'memory.update("Redis connection timeout", "Use connection pooling with max 50 connections and 3s timeout")',
    'memory.consolidate(group="database experiences")',
    'memory.forget("<memory_id>", mode="archive")',
    'memory.history("<memory_id>")',
    'memory.link("<source_id>", "<target_id>", type="SOLVES")',
    'memory.policy(dry_run=True)',
    'memory.list()',
]


def _extract_call_args(command_text: str) -> tuple[str, List[Any], Dict[str, Any]]:
    cleaned = command_text.strip()
    if cleaned in ("help", "memory.help()", "?"):
        return "help", [], {}

    try:
        tree = ast.parse(cleaned, mode="eval")
    except SyntaxError as exc:
        raise ValueError(f"Syntax error in command: {exc.msg}") from exc

    if not isinstance(tree.body, ast.Call):
        raise ValueError("Command must be a memory.<operation>(...) call. Type 'help' for examples.")

    call = tree.body
    if isinstance(call.func, ast.Attribute) and isinstance(call.func.value, ast.Name) and call.func.value.id == "memory":
        op_name = call.func.attr
    elif isinstance(call.func, ast.Name):
        op_name = call.func.id
    else:
        raise ValueError("Unsupported call target. Use memory.<operation>(...).")

    args = [ast.literal_eval(arg) for arg in call.args]
    kwargs = {kw.arg: ast.literal_eval(kw.value) for kw in call.keywords if kw.arg is not None}
    return op_name, args, kwargs


def execute_terminal_command(engine: ContinualMemoryEngine, command_text: str) -> TerminalExecutionResult:
    """Parse and execute a Continual Memory DSL command against the live engine."""
    start = time.perf_counter()
    now = utc_now_iso()

    try:
        op, args, kwargs = _extract_call_args(command_text)

        if op == "help":
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="help",
                timestamp=now,
                latency_ms=round((time.perf_counter() - start) * 1000.0, 2),
                summary="Supported Continual Memory terminal commands",
                result={"commands": SUPPORTED_COMMANDS_HELP},
            )

        if op == "store":
            content = args[0] if args else kwargs.get("content")
            if not content or not isinstance(content, str):
                raise ValueError('memory.store requires a string content argument, e.g. memory.store("...", type="experience")')
            mem_type = kwargs.get("type") or kwargs.get("memory_type") or "experience"
            title = kwargs.get("title")
            group = kwargs.get("group") or kwargs.get("group_name") or "general"
            importance = float(kwargs.get("importance", 0.72))
            tags = kwargs.get("tags")
            res = engine.store_memory(
                content=content,
                title=title,
                memory_type=mem_type,
                group_name=group,
                importance=importance,
                tags=tags,
            )
            mem = res["memory"]
            action_label = res["action"]
            summary = (
                f"Updated existing memory {mem.id} -> v{mem.version}"
                if action_label == "updated_existing"
                else f"Stored new {mem.memory_type} memory {mem.id} (v{mem.version})"
            )
            return TerminalExecutionResult(
                command=command_text,
                status="updated" if action_label == "updated_existing" else "success",
                operation="store",
                memory_id=mem.id,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=summary,
                result=res,
                related_memories=res.get("related_memories", []),
            )

        if op == "recall":
            query = args[0] if args else kwargs.get("query")
            if not query or not isinstance(query, str):
                raise ValueError('memory.recall requires a query string, e.g. memory.recall("connection timeout")')
            top_k = int(kwargs.get("top_k", 5))
            strategy = kwargs.get("strategy", "graph_hybrid")
            mtype = kwargs.get("type")
            mtypes = [mtype] if isinstance(mtype, str) else kwargs.get("memory_types")
            res = engine.recall_memories(query=query, top_k=top_k, strategy=strategy, memory_types=mtypes)
            top_mem = res["results"][0].memory if res["results"] else None
            related = res["results"][0].related_memories if res["results"] else []
            return TerminalExecutionResult(
                command=command_text,
                status="success" if res["count"] > 0 else "warning",
                operation="recall",
                memory_id=top_mem.id if top_mem else None,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f'Recalled {res["count"]} memory record(s) via {strategy}',
                result=res,
                related_memories=related,
            )

        if op == "update":
            identifier = args[0] if len(args) >= 1 else kwargs.get("memory_id") or kwargs.get("target")
            new_info = args[1] if len(args) >= 2 else kwargs.get("new_information") or kwargs.get("content")
            if not identifier or not new_info:
                raise ValueError('memory.update requires target and new_information, e.g. memory.update("Redis timeout", "Use pool=50")')
            reason = kwargs.get("reason", "Interactive terminal update")
            res = engine.update_memory(identifier=str(identifier), new_content=str(new_info), change_reason=str(reason))
            mem = res["memory"]
            return TerminalExecutionResult(
                command=command_text,
                status="updated",
                operation="update",
                memory_id=mem.id,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f"Updated {mem.id} to v{mem.version} ({res['change_type']})",
                result=res,
                related_memories=res.get("related_memories", []),
            )

        if op == "consolidate":
            group = args[0] if args else kwargs.get("group") or kwargs.get("group_name")
            mem_ids = kwargs.get("memory_ids")
            res = engine.consolidate_memories(group_name=group, memory_ids=mem_ids)
            cons = res["consolidated_memory"]
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="consolidate",
                memory_id=cons.id,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f"Consolidated {len(res['source_memories'])} memories in '{res['group_name']}' into {cons.id}",
                result=res,
                related_memories=res["source_memories"],
            )

        if op == "forget":
            identifier = args[0] if args else kwargs.get("memory_id")
            if not identifier:
                raise ValueError('memory.forget requires memory_id, e.g. memory.forget("mem_abc123")')
            mode = kwargs.get("mode", "archive")
            reason = kwargs.get("reason", "Manual terminal forget command")
            res = engine.forget_memory(identifier=str(identifier), mode=str(mode), reason=str(reason))
            mem = res["memory"]
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="forget",
                memory_id=mem.id,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f"Memory {mem.id} {res['action']} ({reason})",
                result=res,
            )

        if op == "history":
            identifier = args[0] if args else kwargs.get("memory_id")
            if not identifier:
                raise ValueError('memory.history requires memory_id, e.g. memory.history("mem_abc123")')
            res = engine.get_memory_history(identifier=str(identifier))
            mem = res["memory"]
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="history",
                memory_id=mem.id,
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f"Loaded {len(res['versions'])} temporal version(s) for {mem.id}",
                result=res,
                related_memories=res.get("related_memories", []),
            )

        if op == "link":
            if len(args) < 2:
                raise ValueError('memory.link requires source_id, target_id, and type="SOLVES"')
            rel_type = kwargs.get("type", "SIMILAR_TO")
            edge = engine.create_edge(source_id=str(args[0]), target_id=str(args[1]), relation_type=str(rel_type))
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="link",
                memory_id=edge.source_id,
                timestamp=now,
                latency_ms=round((time.perf_counter() - start) * 1000.0, 2),
                summary=f"Created edge {edge.source_id} --{edge.relation_type}--> {edge.target_id}",
                result=edge,
            )

        if op == "policy":
            dry_run = bool(kwargs.get("dry_run", True))
            threshold = kwargs.get("threshold")
            res = engine.evaluate_retention_policy(dry_run=dry_run, threshold=threshold)
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="policy",
                timestamp=now,
                latency_ms=res["latency_ms"],
                summary=f"Evaluated {res['evaluated_count']} active memories: {res['candidate_count']} below retention threshold {res['threshold']}",
                result=res,
            )

        if op == "list":
            items = engine.list_memories(
                memory_type=kwargs.get("type"),
                status=kwargs.get("status"),
                group_name=kwargs.get("group"),
            )
            return TerminalExecutionResult(
                command=command_text,
                status="success",
                operation="list",
                timestamp=now,
                latency_ms=round((time.perf_counter() - start) * 1000.0, 2),
                summary=f"Listed {len(items)} memory records",
                result={"count": len(items), "memories": items[:15]},
            )

        raise ValueError(f"Unknown operation 'memory.{op}'. Type 'help' to see supported commands.")

    except Exception as exc:
        return TerminalExecutionResult(
            command=command_text,
            status="error",
            operation="error",
            timestamp=now,
            latency_ms=round((time.perf_counter() - start) * 1000.0, 2),
            summary=str(exc),
            result={"error": str(exc), "hint": "Type 'help' for valid syntax."},
        )
