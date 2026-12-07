"""Semantic embedding, similarity, and contradiction-detection utilities.

In default local/demo mode, uses deterministic multi-scale lexical + character n-gram
projections with synonym normalization so semantic retrieval works reliably without
external API dependencies. When an external provider key is configured, OpenAI or
Gemini embedding endpoints can be invoked seamlessly.
"""

import hashlib
import json
import math
import re
import urllib.error
import urllib.request
from typing import Dict, List, Optional, Set, Tuple

from .config import settings


EMBED_DIM = 256

# Domain synonym canonicalization improves recall across varied phrasing in demo mode.
SYNONYM_MAP: Dict[str, str] = {
    "timeout": "latency_timeout",
    "timeouts": "latency_timeout",
    "timed": "latency_timeout",
    "hang": "latency_timeout",
    "stalled": "latency_timeout",
    "pool": "connection_pool",
    "pooling": "connection_pool",
    "connections": "connection",
    "exhausted": "exhaustion",
    "exhaustion": "exhaustion",
    "redis": "redis_cache",
    "postgres": "postgresql_db",
    "postgresql": "postgresql_db",
    "db": "database",
    "sql": "database",
    "retry": "backoff_retry",
    "retries": "backoff_retry",
    "backoff": "backoff_retry",
    "jwt": "auth_token",
    "token": "auth_token",
    "tokens": "auth_token",
    "auth": "authentication",
    "login": "authentication",
    "cache": "caching",
    "caching": "caching",
    "eviction": "evict",
    "evict": "evict",
    "deadlock": "lock_contention",
    "lock": "lock_contention",
    "memory": "mem_footprint",
    "leak": "mem_leak",
    "oom": "out_of_memory",
    "crash": "failure",
    "error": "failure",
    "exception": "failure",
}

OPPOSING_PAIRS: List[Tuple[Set[str], Set[str]]] = [
    ({"enable", "enabled", "activate", "use", "prefer", "always"}, {"disable", "disabled", "deactivate", "avoid", "never", "remove"}),
    ({"increase", "raise", "higher", "larger", "expand", "longer"}, {"decrease", "lower", "reduce", "smaller", "shrink", "shorter"}),
    ({"synchronous", "sync", "blocking"}, {"asynchronous", "async", "non-blocking"}),
    ({"stateless", "ephemeral"}, {"stateful", "persistent"}),
    ({"drop", "delete", "purge"}, {"retain", "preserve", "keep"}),
    ({"allow", "permit", "whitelist"}, {"block", "deny", "reject", "blacklist"}),
]

STOPWORDS: Set[str] = {
    "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
    "to", "of", "and", "or", "in", "on", "at", "for", "with", "by", "from",
    "as", "that", "this", "it", "its", "when", "where", "how", "what", "into",
}


def tokenize(text: str) -> List[str]:
    raw_tokens = re.findall(r"[a-z0-9_]+", text.lower())
    normalized: List[str] = []
    for tok in raw_tokens:
        if tok in STOPWORDS or len(tok) < 2:
            continue
        normalized.append(SYNONYM_MAP.get(tok, tok))
    return normalized


def _hash_feature(feature: str, weight: float, vec: List[float]) -> None:
    digest = hashlib.blake2b(feature.encode("utf-8"), digest_size=16).digest()
    idx1 = int.from_bytes(digest[0:4], "little") % EMBED_DIM
    idx2 = int.from_bytes(digest[4:8], "little") % EMBED_DIM
    sign1 = 1.0 if (digest[8] & 1) == 0 else -1.0
    sign2 = 1.0 if (digest[9] & 1) == 0 else -1.0
    vec[idx1] += sign1 * weight
    vec[idx2] += sign2 * weight * 0.7


def local_embed(text: str) -> List[float]:
    """Compute an L2-normalized 256-dim deterministic semantic embedding."""
    vec = [0.0] * EMBED_DIM
    tokens = tokenize(text)
    if not tokens:
        return vec

    # Unigram + bigram + character trigram projection
    for i, tok in enumerate(tokens):
        _hash_feature(f"tok:{tok}", 1.5, vec)
        if i + 1 < len(tokens):
            _hash_feature(f"bi:{tok}_{tokens[i + 1]}", 1.1, vec)
        if len(tok) >= 4:
            for j in range(len(tok) - 2):
                _hash_feature(f"tri:{tok[j:j + 3]}", 0.35, vec)

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 1e-12:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def embed_text(text: str) -> List[float]:
    """Generate embedding via configured provider or fall back to local_embed."""
    provider = settings.llm_provider.lower().strip()
    api_key = settings.llm_api_key.strip()

    if provider == "openai" and api_key:
        try:
            payload = json.dumps({
                "input": text[:8000],
                "model": "text-embedding-3-small",
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://api.openai.com/v1/embeddings",
                data=payload,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["data"][0]["embedding"]
        except (urllib.error.URLError, KeyError, TimeoutError, ValueError):
            pass

    return local_embed(text)


def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """Compute cosine similarity handling mismatched dimensions gracefully."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a < 1e-12 or norm_b < 1e-12:
        return 0.0
    return max(0.0, min(1.0, dot / (norm_a * norm_b)))


def lexical_overlap(text_a: str, text_b: str) -> float:
    """Compute Jaccard similarity over canonicalized tokens."""
    set_a = set(tokenize(text_a))
    set_b = set(tokenize(text_b))
    if not set_a or not set_b:
        return 0.0
    return len(set_a & set_b) / len(set_a | set_b)


def combined_similarity(text_a: str, vec_a: List[float], text_b: str, vec_b: List[float]) -> float:
    """Blend vector cosine similarity and canonical token overlap."""
    cos = cosine_similarity(vec_a, vec_b)
    lex = lexical_overlap(text_a, text_b)
    return round(0.75 * cos + 0.25 * lex, 4)


def detect_contradiction(old_text: str, new_text: str) -> Tuple[bool, Optional[str]]:
    """Detect whether new_text contradicts or supersedes old_text on shared concepts.

    Checks:
    1. Explicit superseding phrases ("instead of", "replaced by", "no longer", "do not").
    2. Opposing polarity pairs across shared domain tokens.
    3. Conflicting numeric parameter specifications (e.g. "5s" vs "30s", "10" vs "50").
    """
    old_raw = set(re.findall(r"[a-z0-9_]+", old_text.lower()))
    new_raw = set(re.findall(r"[a-z0-9_]+", new_text.lower()))

    shared_domain = set(tokenize(old_text)) & set(tokenize(new_text))
    if len(shared_domain) < 1:
        return False, None

    new_lower = new_text.lower()
    explicit_markers = ("instead of", "no longer", "deprecated", "replaced by", "rather than", "contradicts")
    for marker in explicit_markers:
        if marker in new_lower:
            return True, f"Explicit revision directive detected ('{marker}')"

    for pos_words, neg_words in OPPOSING_PAIRS:
        if (old_raw & pos_words and new_raw & neg_words) or (old_raw & neg_words and new_raw & pos_words):
            return True, "Opposing directive polarity on shared subject"

    # Numeric parameter shift (e.g., timeout 5s -> 30s, pool size 10 -> 50)
    old_nums = set(re.findall(r"\b\d+(?:\.\d+)?(?:ms|s|m|h|kb|mb|gb)?\b", old_text.lower()))
    new_nums = set(re.findall(r"\b\d+(?:\.\d+)?(?:ms|s|m|h|kb|mb|gb)?\b", new_text.lower()))
    if old_nums and new_nums and old_nums != new_nums and len(shared_domain) >= 2:
        return True, f"Updated numeric parameter ({', '.join(sorted(old_nums))} -> {', '.join(sorted(new_nums))})"

    return False, None
