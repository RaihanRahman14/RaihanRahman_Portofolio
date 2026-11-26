"""Escaped HTML builder: nothing from content can become markup."""
from __future__ import annotations

import unittest

from sitegen.errors import BuildError
from sitegen.markup import Markup, el, esc, ext, join


class EscapeTest(unittest.TestCase):
    def test_text_and_attributes_are_escaped(self) -> None:
        html = el("p", {"title": '"><script>x</script>'}, "<b>&</b>")
        self.assertEqual(html, '<p title="&quot;&gt;&lt;script&gt;x&lt;/script&gt;">'
                               '&lt;b&gt;&amp;&lt;/b&gt;</p>')

    def test_esc_quotes(self) -> None:
        self.assertEqual(esc("a'b\"c"), "a&#x27;b&quot;c")

    def test_markup_children_are_not_escaped_twice(self) -> None:
        self.assertEqual(el("div", None, el("i", None, "x")), "<div><i>x</i></div>")

    def test_plain_strings_are_never_trusted(self) -> None:
        self.assertEqual(el("div", None, "<i>x</i>"), "<div>&lt;i&gt;x&lt;/i&gt;</div>")
        self.assertIsInstance(el("br"), Markup)


class AttributeRulesTest(unittest.TestCase):
    def test_csp_forbidden_attributes(self) -> None:
        for attr in ("style", "onclick", "OnLoad"):
            with self.subTest(attr=attr), self.assertRaises(BuildError):
                el("p", {attr: "x"})

    def test_href_and_src_go_through_the_allowlist(self) -> None:
        with self.assertRaises(BuildError):
            el("a", {"href": "javascript:alert(1)"})
        with self.assertRaises(BuildError):
            el("img", {"src": "http://example.com/x.png"})

    def test_boolean_and_missing_attributes(self) -> None:
        self.assertEqual(el("script", {"src": "/a.js", "defer": True, "async": False}),
                         '<script src="/a.js" defer></script>')
        self.assertEqual(el("p", {"class": None}, "x"), "<p>x</p>")

    def test_void_elements_have_no_closing_tag(self) -> None:
        self.assertEqual(el("link", {"rel": "stylesheet", "href": "/a.css"}),
                         '<link rel="stylesheet" href="/a.css">')


class HelpersTest(unittest.TestCase):
    def test_external_links_never_leak_opener_or_referrer(self) -> None:
        self.assertEqual(ext("GitHub", "https://github.com"),
                         '<a href="https://github.com" target="_blank" '
                         'rel="noopener noreferrer">GitHub</a>')

    def test_join(self) -> None:
        self.assertEqual(join(["a", "b", "c"]), ["a", " · ", "b", " · ", "c"])
        self.assertEqual(join([]), [])


if __name__ == "__main__":
    unittest.main()
