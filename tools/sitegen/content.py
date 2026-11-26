"""Load content/*.json and validate it (types, URLs, privacy, en/id parity)."""
from __future__ import annotations

import json
from collections.abc import Iterator

from .config import CONTENT, ROOT
from .errors import BuildError
from .security import check_private, check_url

# Fields that hold URLs. Empty string means "none" for the optional ones.
URL_KEYS = {"url", "verify", "demo", "repo", "path", "orgUrl"}
OPTIONAL_URL_KEYS = {"verify", "demo"}
# Fields that must be identical in every language (links, ids, credential numbers).
SHARED_KEYS = (URL_KEYS - {"path"}) | {"id", "alias", "credentialId", "email", "port", "group"}
# Sections that hold only interface labels; their keys (e.g. "demo") are text, not data fields.
LABEL_SECTIONS = ("ui", "cv")
# Top-level sections read from config.CV_LANG only, so the languages need not match there.
SINGLE_LANG_SECTIONS = ("cv",)


def load(lang: str) -> dict:
    """Read and parse content/<lang>.json.

    Args:
        lang: Language code, e.g. "en".

    Returns:
        The parsed content.

    Raises:
        BuildError: If the file is missing, is not valid JSON or has the wrong "lang".
    """
    path = CONTENT / f"{lang}.json"
    rel = path.relative_to(ROOT)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise BuildError(f"missing {rel}") from None
    except json.JSONDecodeError as e:
        raise BuildError(
            f"{rel}: invalid JSON at line {e.lineno}, column {e.colno}: {e.msg}") from None
    if not isinstance(data, dict):
        raise BuildError(f"{rel}: the top level must be an object")
    if data.get("lang") != lang:
        raise BuildError(f"{path.name}: \"lang\" must be {lang!r}")
    return data


def walk(node: object, where: str = "", key: str = "") -> Iterator[tuple[str, str, object]]:
    """Yield every leaf value; list items inherit the list's key.

    Args:
        node: A JSON value.
        where: Dotted path of node.
        key: Key that node is stored under.

    Returns:
        An iterator of (path, key, value) tuples.
    """
    if isinstance(node, dict):
        for k, v in node.items():
            yield from walk(v, f"{where}.{k}" if where else k, k)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            yield from walk(v, f"{where}[{i}]", key)
    else:
        yield where, key, node


def _is_label(path: str) -> bool:
    return path.split(".", 1)[0] in LABEL_SECTIONS


def validate(data: dict, name: str) -> list[str]:
    """Check every leaf: strings only, safe URLs, no private data.

    Args:
        data: Parsed content of one language.
        name: File name used in messages, e.g. "en.json".

    Returns:
        Warnings (leftover TODOs); an empty list when clean.

    Raises:
        BuildError: On a non-string value, a disallowed URL or private data.
    """
    warnings = []
    for path, key, value in walk(data):
        if not isinstance(value, str):
            raise BuildError(f"{name}: {path} must be a string (got {type(value).__name__})")
        optional_empty = value == "" and key in OPTIONAL_URL_KEYS
        if key in URL_KEYS and not _is_label(path) and not optional_empty:
            check_url(value, f"{name}: {path}")
        check_private(value, f"{name}: {path}")
        if "TODO" in value:
            warnings.append(f"{name}: {path} still contains TODO")
    return warnings


def same_shape(a: object, b: object, where: str = "") -> None:
    """Both languages must have identical structure and identical shared fields.

    Args:
        a: English value.
        b: Indonesian value at the same path.
        where: Dotted path, for messages.

    Raises:
        BuildError: On any structural or shared-field difference.
    """
    if type(a) is not type(b):
        raise BuildError(f"en/id mismatch at {where or 'root'}: different types")
    if isinstance(a, dict):
        if set(a) != set(b):
            diff = sorted(set(a) ^ set(b))
            raise BuildError(f"en/id mismatch at {where or 'root'}: keys differ: {', '.join(diff)}")
        for k in a:
            if not where and k in SINGLE_LANG_SECTIONS:
                continue
            sub = f"{where}.{k}" if where else k
            if k in SHARED_KEYS and not _is_label(sub) and a[k] != b[k]:
                raise BuildError(f"en/id mismatch at {sub}: must be identical in both languages")
            same_shape(a[k], b[k], sub)
    elif isinstance(a, list):
        if len(a) != len(b):
            raise BuildError(f"en/id mismatch at {where}: {len(a)} vs {len(b)} items")
        for i, (x, y) in enumerate(zip(a, b)):
            same_shape(x, y, f"{where}[{i}]")


def lookup(data: dict, dotted: str) -> object:
    """Resolve a dotted key such as "meta.title".

    Args:
        data: Parsed content.
        dotted: Dotted key.

    Returns:
        The value found.

    Raises:
        BuildError: If any part of the key is missing.
    """
    node: object = data
    for part in dotted.split("."):
        if not isinstance(node, dict) or part not in node:
            raise BuildError(f"template refers to missing content key {dotted!r}")
        node = node[part]
    return node


def profile(c: dict, pid: str) -> dict:
    """Find a profile link (github, medium, …) by id.

    Args:
        c: Parsed content.
        pid: Profile id.

    Returns:
        The profile entry.

    Raises:
        BuildError: If no profile has that id.
    """
    for pr in c["links"]["profiles"]:
        if pr["id"] == pid:
            return pr
    raise BuildError(f"links.profiles has no entry with id {pid!r}")
