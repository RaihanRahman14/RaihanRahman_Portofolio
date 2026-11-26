"""<link> and <script> tags for the ordered asset lists in config.py."""
from __future__ import annotations

from ..markup import Markup, el
from ..templating import versioned


def stylesheets(paths: tuple[str, ...]) -> Markup:
    """One versioned <link rel="stylesheet"> per path, in order.

    Args:
        paths: Paths relative to public/assets/.

    Returns:
        The tags, one per line.
    """
    return Markup("\n".join(el("link", {"rel": "stylesheet", "href": versioned(p)}) for p in paths))


def scripts(paths: tuple[str, ...]) -> Markup:
    """One versioned deferred <script src> per path, in order (deferred scripts run in order).

    Args:
        paths: Paths relative to public/assets/.

    Returns:
        The tags, one per line.
    """
    return Markup("\n".join(el("script", {"src": versioned(p), "defer": True}) for p in paths))
