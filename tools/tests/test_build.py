"""The whole build: deterministic, marked, safe, and in sync with the committed files."""
from __future__ import annotations

import json
import re
import unittest

from sitegen.build import build, js_data
from sitegen.config import ASSETS, MARKER, NOJS_STYLE, OS_SCRIPTS, PAGE_STYLES, PUBLIC
from sitegen.templating import versioned


class BuildTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.outputs, cls.warnings = build()

    def test_expected_files(self) -> None:
        rel = sorted(p.relative_to(PUBLIC).as_posix() for p in self.outputs)
        self.assertEqual(rel, sorted([
            "index.html", "id/index.html", "cv/index.html", "404.html",
            "assets/data/content.en.js", "assets/data/content.id.js"]))

    def test_deterministic(self) -> None:
        again, _ = build()
        self.assertEqual(again, self.outputs)

    def test_committed_files_are_up_to_date(self) -> None:
        stale = [p.relative_to(PUBLIC).as_posix() for p, text in self.outputs.items()
                 if not p.exists() or p.read_bytes() != text.encode("utf-8")]
        self.assertEqual(stale, [], "run: python tools/generate.py")

    def test_every_file_carries_the_marker(self) -> None:
        for path, text in self.outputs.items():
            with self.subTest(path=path.name):
                # HTML: the line right after <!DOCTYPE html>; JS: the first line
                marker_line = text.split("\n")[1 if path.suffix == ".html" else 0]
                self.assertIn(MARKER, marker_line)

    def test_lf_line_endings(self) -> None:
        for path, text in self.outputs.items():
            with self.subTest(path=path.name):
                self.assertNotIn("\r", text)

    def test_no_inline_script_style_or_handlers(self) -> None:
        for path, text in self.outputs.items():
            if path.suffix != ".html":
                continue
            with self.subTest(path=path.relative_to(PUBLIC).as_posix()):
                self.assertNotRegex(text, r"<script(?![^>]*\ssrc=)[^>]*>", "inline <script>")
                self.assertNotIn("<style", text)
                self.assertNotRegex(text, r"\sstyle=", "style attribute")
                self.assertNotRegex(text, r"\son[a-z]+=", "on* handler attribute")

    def test_assets_are_listed_in_order_and_versioned(self) -> None:
        page = self.outputs[PUBLIC / "index.html"]
        link = r'<link rel="stylesheet" href="/assets/([^"?]+)\?v=[0-9a-f]{10}">'
        styles = re.findall(link, page)
        self.assertEqual(styles, [*PAGE_STYLES, NOJS_STYLE])   # nojs.css sits inside <noscript>
        scripts = re.findall(r'<script src="/assets/([^"?]+)\?v=[0-9a-f]{10}" defer>', page)
        self.assertEqual(scripts, ["data/content.en.js", *OS_SCRIPTS])
        for rel in (*PAGE_STYLES, *OS_SCRIPTS):
            with self.subTest(asset=rel):
                self.assertTrue((ASSETS / rel).is_file())

    def test_external_links_are_safe(self) -> None:
        for path, text in self.outputs.items():
            if path.suffix != ".html":
                continue
            for tag in re.findall(r'<a [^>]*target="_blank"[^>]*>', text):
                with self.subTest(tag=tag):
                    self.assertIn('rel="noopener noreferrer"', tag)


class JsDataTest(unittest.TestCase):
    def test_cannot_break_out_of_the_script(self) -> None:
        js = js_data({"x": "</script><b>&  "})
        self.assertNotIn("</script>", js)
        for ch in "<>&  ":
            self.assertNotIn(ch, js.split("\n", 1)[1])
        payload = js.split("window.RAIHAN_CONTENT = ", 1)[1].rstrip(";\n")
        self.assertEqual(json.loads(payload), {"x": "</script><b>&  "})


class VersionedTest(unittest.TestCase):
    def test_hash_changes_with_content(self) -> None:
        a = versioned("x.js", b"one")
        self.assertRegex(a, r"^/assets/x\.js\?v=[0-9a-f]{10}$")
        self.assertNotEqual(a, versioned("x.js", b"two"))
        self.assertEqual(a, versioned("x.js", b"one"))


if __name__ == "__main__":
    unittest.main()
