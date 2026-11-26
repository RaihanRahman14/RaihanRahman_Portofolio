"""Security policy: which URLs may be published and what must never appear in content."""
from __future__ import annotations

import re

from .errors import BuildError

# Only https:, mailto: and site-relative /paths (never protocol-relative //host).
SAFE_URL = re.compile(r"^(?:https://[^\s\"'<>`\\]+|mailto:[^\s\"'<>`\\]+|/(?!/)[^\s\"'<>`\\]*)$")

# Privacy guard: things that must never be published (see CLAUDE.md).
PRIVATE_PATTERNS = {
    "phone number": re.compile(r"(?:\+62|\b0)8\d{1,2}[\s.-]?\d{3,4}[\s.-]?\d{3,5}\b"),
    "10-digit number (student ID?)": re.compile(r"(?<![\w-])\d{10}(?![\w-])"),
}


def check_url(url: str, where: str) -> None:
    """Reject any URL outside the allowlist.

    Args:
        url: The URL to check.
        where: Human-readable location used in the error message.

    Raises:
        BuildError: If the URL is not https:, mailto: or a site-relative path.
    """
    if not SAFE_URL.match(url):
        raise BuildError(f"{where}: URL not allowed: {url!r} (only https:, mailto: or /path)")


def check_private(value: str, where: str) -> None:
    """Reject text that looks like private data.

    Args:
        value: The text to scan.
        where: Human-readable location used in the error message.

    Raises:
        BuildError: If the text looks like a phone number or a student ID.
    """
    for label, pattern in PRIVATE_PATTERNS.items():
        if pattern.search(value):
            raise BuildError(f"{where} looks like it contains a {label} — never publish that")
