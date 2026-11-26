"""The single error type the generator raises for bad content, templates or assets."""
from __future__ import annotations


class BuildError(Exception):
    """Raised when the site cannot be built safely; the CLI prints it and exits with code 2."""
