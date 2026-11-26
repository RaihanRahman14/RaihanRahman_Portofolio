"""Escaped HTML builder. Every string is HTML-escaped unless it is Markup produced by el()."""
from __future__ import annotations

import html

from .errors import BuildError
from .security import check_url

VOID = {"meta", "link", "img", "br", "hr", "input"}


class Markup(str):
    """A string that is already safe HTML (only ever produced by el())."""


def esc(value: object) -> str:
    """Escape a value for use in HTML text or a quoted attribute.

    Args:
        value: Any value; it is converted with str() first.

    Returns:
        The escaped string.
    """
    return html.escape(str(value), quote=True)


def render(child: object) -> str:
    """Render a child node: Markup as-is, lists recursively, anything else escaped.

    Args:
        child: Markup, a string/number, a list/tuple of children, or None/False/"" for nothing.

    Returns:
        Safe HTML.
    """
    if child is None or child is False or child == "":
        return ""
    if isinstance(child, Markup):
        return child
    if isinstance(child, (list, tuple)):
        return "".join(render(c) for c in child)
    return esc(child)


def el(tag: str, attrs: dict | None = None, *children: object) -> Markup:
    """Build one HTML element.

    Args:
        tag: Element name.
        attrs: Attributes; None/False values are skipped, True renders a bare attribute.
        *children: Child nodes, rendered with render().

    Returns:
        The element as Markup.

    Raises:
        BuildError: For on* or style attributes (CSP) or a disallowed href/src URL.
    """
    parts = [tag]
    for key, value in (attrs or {}).items():
        if value is None or value is False:
            continue
        if key.lower().startswith("on") or key.lower() == "style":
            raise BuildError(f"attribute {key!r} is not allowed (CSP)")
        if key in ("href", "src"):
            check_url(str(value), f"<{tag} {key}>")
        parts.append(key if value is True else f'{key}="{esc(value)}"')
    opening = "<" + " ".join(parts) + ">"
    if tag in VOID:
        return Markup(opening)
    return Markup(opening + render(children) + f"</{tag}>")


def ext(text: object, url: str, attrs: dict | None = None) -> Markup:
    """External link: always a new tab, never leaks the opener or referrer.

    Args:
        text: Link text.
        url: Target URL (checked against the allowlist).
        attrs: Extra attributes.

    Returns:
        The <a> element as Markup.
    """
    base = {"href": url, "target": "_blank", "rel": "noopener noreferrer"}
    return el("a", {**base, **(attrs or {})}, text)


def join(items: list, sep: str = " · ") -> list:
    """Interleave a separator between items (for inline lists of links or facts).

    Args:
        items: Child nodes.
        sep: Separator text.

    Returns:
        A new list with sep between every pair of items.
    """
    out: list = []
    for i, item in enumerate(items):
        if i:
            out.append(sep)
        out.append(item)
    return out
