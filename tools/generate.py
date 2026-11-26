#!/usr/bin/env python3
"""Build RaihanOS pages from content/*.json.

    python tools/generate.py            write every generated file
    python tools/generate.py --check    exit 1 if any generated file is stale (writes nothing)

Python 3.10+, standard library only. Every string from the content files is
HTML-escaped (html.escape, quote=True) or JSON-encoded; nothing is ever inserted
as raw markup. The generator itself lives in tools/sitegen/; see README.md.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from sitegen.build import build
from sitegen.config import ROOT
from sitegen.errors import BuildError


def _rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def stale_files(outputs: dict[Path, str], write: bool) -> list[Path]:
    """Compare generated text with the files on disk, optionally writing the differences.

    Args:
        outputs: {path: expected text}.
        write: Write every stale file when True; only compare when False.

    Returns:
        The paths whose bytes on disk differ (or that do not exist).
    """
    stale = []
    for path, text in outputs.items():
        data = text.encode("utf-8")
        current = path.read_bytes() if path.exists() else None
        if current == data:
            continue
        stale.append(path)
        if write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    return stale


def main() -> int:
    """Command-line entry point.

    Returns:
        0 when done or up to date, 1 when --check finds stale files, 2 on a build error.
    """
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--check", action="store_true",
                        help="verify generated files are up to date; write nothing")
    args = parser.parse_args()
    try:
        outputs, warnings = build()
    except BuildError as e:
        print(f"generate.py: error: {e}", file=sys.stderr)
        return 2
    for w in warnings:
        print(f"generate.py: warning: {w}", file=sys.stderr)

    stale = stale_files(outputs, write=not args.check)

    if args.check:
        if stale:
            print("generate.py: generated files are out of date:", file=sys.stderr)
            for p in stale:
                print(f"  {_rel(p)}", file=sys.stderr)
            print("Run: python tools/generate.py   (then git add the result)", file=sys.stderr)
            return 1
        print(f"generate.py: {len(outputs)} generated files are up to date.")
        return 0
    for p in stale:
        print(f"wrote {_rel(p)}")
    if not stale:
        print("generate.py: nothing to do, all files up to date.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
