"""The required shape of content/*.json, checked before anything is rendered.

A missing or mistyped field becomes a BuildError that names the exact path (for example
`en.json: projects[1]: missing required key 'why'`) instead of a Python KeyError traceback.

Spec language:
    TEXT            a string
    RICH            a paragraph: a string, or a list of strings and {"text", "url"} link parts
    [spec]          a list whose every item matches spec
    {"key": spec}   an object that has at least these keys (extra keys are allowed)
"""
from __future__ import annotations

from .errors import BuildError

TEXT = "text"
RICH = "rich"

_LINK_PART = {"text": TEXT, "url": TEXT}

SCHEMA: dict = {
    "lang": TEXT,
    "ogLocale": TEXT,
    "path": TEXT,
    "alt": {"lang": TEXT, "path": TEXT, "name": TEXT},
    "meta": {"title": TEXT, "description": TEXT},
    "person": {"name": TEXT, "role": TEXT, "city": TEXT, "cardRole": TEXT, "photoAlt": TEXT},
    "links": {"email": TEXT, "profiles": [{"id": TEXT, "name": TEXT, "text": TEXT, "url": TEXT}]},
    "about": [RICH],
    "education": {"school": TEXT, "degree": TEXT, "when": TEXT, "from": TEXT, "to": TEXT},
    "experience": [{"when": TEXT, "role": TEXT, "org": TEXT, "where": TEXT, "points": [TEXT]}],
    "projects": [{"id": TEXT, "alias": [TEXT], "name": TEXT, "tag": TEXT, "desc": TEXT,
                  "more": TEXT, "why": TEXT, "stack": [TEXT], "pipeline": [TEXT],
                  "demo": TEXT, "repo": TEXT}],
    "certs": [{"name": TEXT, "issuer": TEXT, "date": TEXT, "verify": TEXT, "credentialId": TEXT}],
    "skills": [{"group": TEXT, "label": TEXT, "items": [TEXT]}],
    "ports": [{"port": TEXT, "service": TEXT, "note": TEXT}],
    "articles": [{"title": TEXT, "url": TEXT}],
    "connections": [{"group": TEXT, "label": TEXT, "people": [
        {"name": TEXT, "url": TEXT, "role": TEXT, "org": TEXT, "orgUrl": TEXT, "note": TEXT}]}],
    "themes": [{"id": TEXT, "desc": TEXT}],
    "ui": {
        "connections": {"at": TEXT},
        "text": {key: TEXT for key in (
            "label", "noscript", "langLink", "cvLink", "cvPdf", "about", "experience",
            "projects", "education", "certs", "skills", "writing", "connections", "contact",
            "demo", "source", "stack", "pipeline", "verify", "credentialId", "allArticles",
            "email")},
    },
}


# The "cv" section, required only in the CV language (config.CV_LANG): /cv/, cv.pdf and the
# cv.pdf viewer are built from that one file.
CV_SCHEMA: dict = {
    **{key: TEXT for key in (
        "title", "description", "location", "summary", "summaryHeading", "experienceHeading",
        "projectsHeading", "educationHeading", "certsHeading", "leadershipHeading",
        "skillsHeading", "demoLabel", "repoLabel", "verifyLabel", "printHint", "backLink")},
    "profiles": [TEXT],
    "experience": [{"role": TEXT, "when": TEXT, "org": TEXT, "points": [TEXT]}],
    "projects": [{"id": TEXT, "name": TEXT, "tag": TEXT, "points": [TEXT]}],
    "education": {"degree": TEXT, "when": TEXT, "coursework": TEXT},
    "certs": [{"name": TEXT, "issuer": TEXT, "date": TEXT, "verify": TEXT}],
    "leadership": [{"role": TEXT, "when": TEXT, "points": [TEXT]}],
    "skills": [{"label": TEXT, "items": TEXT}],
}


def _type_name(value: object) -> str:
    names = {dict: "an object", list: "a list", str: "a string"}
    return names.get(type(value), type(value).__name__)


def _is_rich(value: object) -> bool:
    if isinstance(value, str):
        return True
    return isinstance(value, list) and all(
        isinstance(part, str) or (isinstance(part, dict) and set(_LINK_PART) <= set(part))
        for part in value)


def check(node: object, spec: object, where: str) -> None:
    """Check one value against a spec, recursively.

    Args:
        node: The value from the content file.
        spec: TEXT, RICH, [spec] or {key: spec}.
        where: Path used in messages, e.g. "en.json: projects[1]".

    Raises:
        BuildError: If the value does not have the required shape.
    """
    if spec == TEXT:
        if not isinstance(node, str):
            raise BuildError(f"{where} must be a string (got {_type_name(node)})")
    elif spec == RICH:
        if not _is_rich(node):
            raise BuildError(f"{where} must be a string or a list of strings and "
                             "{\"text\", \"url\"} links")
    elif isinstance(spec, list):
        if not isinstance(node, list):
            raise BuildError(f"{where} must be a list (got {_type_name(node)})")
        for i, item in enumerate(node):
            check(item, spec[0], f"{where}[{i}]")
    elif isinstance(spec, dict):
        if not isinstance(node, dict):
            raise BuildError(f"{where} must be an object (got {_type_name(node)})")
        for key, sub in spec.items():
            if key not in node:
                raise BuildError(f"{where}: missing required key {key!r}")
            check(node[key], sub, f"{where}.{key}")


def check_schema(data: dict, name: str, with_cv: bool = False) -> None:
    """Check a whole content file against SCHEMA.

    Args:
        data: Parsed content of one language.
        name: File name used in messages, e.g. "en.json".
        with_cv: Also require the "cv" section (CV_SCHEMA); true for the CV language.

    Raises:
        BuildError: On the first missing or mistyped field.
    """
    if not isinstance(data, dict):
        raise BuildError(f"{name}: the top level must be an object")
    schema = {**SCHEMA, "cv": CV_SCHEMA} if with_cv else SCHEMA
    for key, spec in schema.items():
        if key not in data:
            raise BuildError(f"{name}: missing required key {key!r}")
        check(data[key], spec, f"{name}: {key}")
