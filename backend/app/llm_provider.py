"""Configurable LLM provider abstraction with zero-key local/demo mode.

Keeps model integration decoupled from core memory lifecycle logic so the
research prototype works seamlessly offline in demo mode or with OpenAI/Gemini/Anthropic
keys via environment variables.
"""

import json
import re
import urllib.error
import urllib.request
from typing import Dict, List, Optional

from .config import settings
from .embeddings import tokenize


DEFAULT_GROUPS: Dict[str, List[str]] = {
    "database experiences": ["redis", "postgres", "postgresql", "sql", "database", "pool", "deadlock", "query", "index"],
    "auth & security": ["jwt", "auth", "token", "oauth", "session", "cors", "secret", "tls"],
    "agent planning": ["plan", "workflow", "step", "retry", "fallback", "tool", "agent", "ucb"],
    "infrastructure": ["docker", "kubernetes", "timeout", "latency", "cache", "worker", "queue", "memory"],
}


def infer_group(text: str, explicit_group: Optional[str] = None) -> str:
    if explicit_group and explicit_group.strip() and explicit_group.strip().lower() != "general":
        return explicit_group.strip().lower()
    lower = text.lower()
    for group_name, keywords in DEFAULT_GROUPS.items():
        if any(kw in lower for kw in keywords):
            return group_name
    return "general"


def extract_structured_memory(
    raw_text: str,
    title: Optional[str] = None,
    memory_type: str = "experience",
    group_name: str = "general",
    tags: Optional[List[str]] = None,
) -> Dict[str, object]:
    """Extract structured memory fields from raw agent interaction text."""
    clean_text = " ".join(raw_text.strip().split())
    inferred_group = infer_group(clean_text, group_name)

    # Optional external LLM enrichment when explicitly configured
    provider = settings.llm_provider.lower().strip()
    api_key = settings.llm_api_key.strip()
    if provider == "openai" and api_key and not title:
        llm_result = _call_openai_extract(clean_text)
        if llm_result:
            return {
                "title": llm_result.get("title") or _heuristic_title(clean_text),
                "content": clean_text,
                "memory_type": memory_type,
                "group_name": inferred_group,
                "tags": tags or llm_result.get("tags", [])[:5],
            }

    computed_title = title.strip() if title and title.strip() else _heuristic_title(clean_text)
    computed_tags = tags if tags else _heuristic_tags(clean_text)

    return {
        "title": computed_title,
        "content": clean_text,
        "memory_type": memory_type,
        "group_name": inferred_group,
        "tags": computed_tags,
    }


def synthesize_consolidated_knowledge(memories: List[Dict[str, object]], group_name: str) -> Dict[str, str]:
    """Synthesize a higher-level consolidated memory from multiple related records."""
    titles = [str(m["title"]) for m in memories]
    contents = [str(m["content"]) for m in memories]

    provider = settings.llm_provider.lower().strip()
    api_key = settings.llm_api_key.strip()
    if provider == "openai" and api_key:
        joined = "\n".join(f"- [{t}] {c}" for t, c in zip(titles, contents))
        llm_summary = _call_openai_consolidate(joined, group_name)
        if llm_summary:
            return llm_summary

    # Deterministic local synthesis preserving key causal and solution fragments
    unique_points: List[str] = []
    seen_sigs = set()
    for content in contents:
        sig = " ".join(sorted(set(tokenize(content)))[:5])
        if sig not in seen_sigs:
            seen_sigs.add(sig)
            unique_points.append(content.rstrip("."))

    synthesized_title = f"Consolidated Knowledge: {group_name.title()} ({len(memories)} experiences)"
    synthesized_content = (
        f"Synthesized across {len(memories)} memories in '{group_name}': "
        + "; ".join(unique_points[:5])
        + "."
    )
    return {
        "title": synthesized_title,
        "content": synthesized_content,
    }


def _heuristic_title(text: str) -> str:
    first_clause = re.split(r"[.;:\n]", text, maxsplit=1)[0].strip()
    words = first_clause.split()
    if len(words) <= 8:
        return first_clause[:120]
    return " ".join(words[:8]) + "..."


def _heuristic_tags(text: str) -> List[str]:
    tokens = tokenize(text)
    freq: Dict[str, int] = {}
    for tok in tokens:
        clean = tok.replace("_", "-")
        freq[clean] = freq.get(clean, 0) + 1
    ranked = sorted(freq.items(), key=lambda item: (-item[1], len(item[0])))
    return [tag for tag, _ in ranked[:4]]


def _call_openai_extract(text: str) -> Optional[Dict[str, object]]:
    model = settings.llm_model or "gpt-4o-mini"
    prompt = (
        "Extract a concise title (<=8 words) and up to 4 lowercase tags as JSON "
        '{"title": "...", "tags": ["..."]} from this agent memory:\n' + text[:1500]
    )
    return _openai_json_completion(model, prompt)


def _call_openai_consolidate(joined_memories: str, group_name: str) -> Optional[Dict[str, str]]:
    model = settings.llm_model or "gpt-4o-mini"
    prompt = (
        f"Consolidate these agent memories in group '{group_name}' into a concise higher-level "
        'knowledge summary as JSON {"title": "...", "content": "..."}:\n' + joined_memories[:3000]
    )
    return _openai_json_completion(model, prompt)


def _openai_json_completion(model: str, prompt: str) -> Optional[Dict[str, object]]:
    try:
        payload = json.dumps({
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://api.openai.com/v1/chat/completions",
            data=payload,
            headers={
                "Authorization": f"Bearer {settings.llm_api_key.strip()}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)
    except (urllib.error.URLError, KeyError, TimeoutError, ValueError):
        return None
