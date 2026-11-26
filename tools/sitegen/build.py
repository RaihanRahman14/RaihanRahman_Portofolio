"""Compose content, templates and views into the generated files (in memory)."""
from __future__ import annotations

import json
from pathlib import Path

from . import config
from .config import ASSETS, CV_LANG, LANGS, MARKER, PUBLIC, SITE
from .content import load, same_shape, validate
from .markup import el
from .schema import check_schema
from .templating import fill, versioned
from .views.cv import cv_block
from .views.head import scripts, stylesheets
from .views.semantic import text_block

# json.dumps output is embedded in a <script src> file; these never appear raw in it.
_JS_ESCAPES = (("<", "\\u003c"), (">", "\\u003e"), ("&", "\\u0026"),
               (" ", "\\u2028"), (" ", "\\u2029"))


def js_data(c: dict) -> str:
    """Content as a script that sets window.RAIHAN_CONTENT (read by the front end).

    Args:
        c: Parsed content of one language.

    Returns:
        The JavaScript source.
    """
    data = json.dumps(c, ensure_ascii=False, separators=(",", ":"))
    for ch, rep in _JS_ESCAPES:
        data = data.replace(ch, rep)
    return f"// {MARKER}\nwindow.RAIHAN_CONTENT = {data};\n"


def page_url(c: dict) -> str:
    """Absolute URL of a language's page.

    Args:
        c: Parsed content of one language.

    Returns:
        The URL, e.g. https://raihanrahman.pages.dev/id/.
    """
    return SITE + c["path"]


def build() -> tuple[dict[Path, str], list[str]]:
    """Load, validate and render everything.

    Returns:
        ({output path: file text}, warnings).

    Raises:
        BuildError: On invalid content, templates or missing assets.
    """
    content = {lang: load(lang) for lang in LANGS}
    warnings: list[str] = []
    for lang, c in content.items():
        check_schema(c, f"{lang}.json", with_cv=lang == CV_LANG)
        warnings += validate(c, f"{lang}.json")
    same_shape(content["en"], content["id"])

    outputs: dict[Path, str] = {}
    common = {
        "marker": f"<!-- {MARKER} -->",
        "url_en": page_url(content["en"]),
        "url_id": page_url(content["id"]),
        "og_image": SITE + "/assets/img/og-image.png",
        "css_nojs": versioned(config.NOJS_STYLE),
        "css_cv": versioned(config.CV_STYLE),
    }
    cv = content[CV_LANG]
    cv_markup = cv_block(cv)
    page_styles = stylesheets(config.PAGE_STYLES)
    os_scripts = scripts(config.OS_SCRIPTS)

    for lang, c in content.items():
        rel = config.CONTENT_SCRIPT.format(lang=lang)
        js = js_data(c)
        outputs[ASSETS / rel] = js
        blocks = {**common,
                  "canonical": page_url(c),
                  "styles": page_styles,
                  "js_content": versioned(rel, js.encode("utf-8")),
                  "scripts": os_scripts,
                  "text": text_block(c),
                  # Same markup as /cv/ and cv.pdf, inert until the cv.pdf viewer lays it out.
                  "cv_tpl": el("template", {"id": "tpl-cv"}, cv_markup)}
        page_dir = PUBLIC / c["path"].strip("/")
        outputs[page_dir / "index.html"] = fill("page.html", c, blocks)

    outputs[PUBLIC / "cv" / "index.html"] = fill(
        "cv.html", cv, {**common, "canonical": SITE + "/cv/", "cv": cv_markup})
    outputs[PUBLIC / "404.html"] = fill(
        "404.html", content["en"], {**common, "styles": stylesheets(config.ERROR_PAGE_STYLES)})
    return outputs, warnings
