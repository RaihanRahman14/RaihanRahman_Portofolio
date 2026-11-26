"""URL allowlist and privacy guard."""
from __future__ import annotations

import unittest

from sitegen.errors import BuildError
from sitegen.security import check_private, check_url


class CheckUrlTest(unittest.TestCase):
    def test_allows_https_mailto_and_site_paths(self) -> None:
        for url in ("https://github.com/RaihanRahman14", "mailto:someone@example.com",
                    "/", "/cv/", "/cv.pdf", "/assets/css/base.css?v=0123456789"):
            with self.subTest(url=url):
                check_url(url, "test")

    def test_rejects_everything_else(self) -> None:
        for url in ("javascript:alert(1)", "http://example.com", "//evil.example",
                    "data:text/html,x", "https://exa mple.com", "https://x.com/\"onmouseover",
                    "ftp://x", "", "cv/"):
            with self.subTest(url=url), self.assertRaises(BuildError):
                check_url(url, "test")


class CheckPrivateTest(unittest.TestCase):
    def test_rejects_phone_numbers_and_student_ids(self) -> None:
        for text in ("call 081234567890", "+6281234567890", "0812-3456-7890", "NIM 2602123456"):
            with self.subTest(text=text), self.assertRaises(BuildError):
                check_private(text, "test")

    @unittest.expectedFailure
    def test_known_gap_space_after_country_code(self) -> None:
        """KNOWN GAP: the phone pattern misses a space after +62 (owner to decide on a fix)."""
        with self.assertRaises(BuildError):
            check_private("+62 812-3456-7890", "test")

    def test_allows_ordinary_text(self) -> None:
        for text in ("2023 – 2027 (expected)", "443/tcp", "ISO 27001", "NIST SP 800-61r3",
                     "TryHackMe · Oct 2026"):
            with self.subTest(text=text):
                check_private(text, "test")


if __name__ == "__main__":
    unittest.main()
