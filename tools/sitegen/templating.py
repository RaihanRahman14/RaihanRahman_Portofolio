"""Template filling and cache-busting asset URLs.

Template syntax:  {{ content.key }} inserts an escaped content string,
                  {{> block }} inserts generated markup by name.
"""
from __future__ import annotations

import hashlib
import re

from .config import ASSETS, TEMPLATES
from .content import lookup
from .errors import BuildError
from .markup import esc

TOKEN = re.compile(r"\{\{(>?)\s*([\w.]+)\s*\}\}")


def fill(template_name: str, data: dict, blocks: dict[str, str]) -> str:
    """Fill templates/<template_name> with content values and generated blocks.

    Args:
        template_name: File name inside templates/.
        data: Content used for {{ key }} tokens.
        blocks: Markup used for {{> name }} tokens.

    Returns:
        The filled template text.

    Raises:
        BuildError: On an unknown block, a missing key or a non-string value.
    """
    text = (TEMPLATES / template_name).read_text(encoding="utf-8")

    def sub(m: re.Match) -> str:
        raw, key = m.group(1), m.group(2)
        if raw:
            if key not in blocks:
                raise BuildError(f"{template_name}: unknown block {{{{> {key} }}}}")
            return blocks[key]
        value = lookup(data, key)
        if not isinstance(value, str):
            raise BuildError(f"{template_name}: {key!r} is not a string")
        return esc(value)

    return TOKEN.sub(sub, text)


def versioned(rel: str, payload: bytes | None = None) -> str:
    """Asset URL with a content hash, so the 1-week cache never serves stale files.

    Args:
        rel: Path relative to public/assets/.
        payload: File bytes, for files that are generated in memory; read from disk if None.

    Returns:
        A site-relative URL such as /assets/css/base.css?v=0123456789.

    Raises:
        BuildError: If payload is None and the file does not exist.
    """
    if payload is None:
        path = ASSETS / rel
        if not path.exists():
            raise BuildError(f"missing asset public/assets/{rel}")
        payload = path.read_bytes()
    return f"/assets/{rel}?v={hashlib.sha256(payload).hexdigest()[:10]}"
