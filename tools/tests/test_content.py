"""Content validation, en/id parity and the schema — on the real files and on broken copies."""
from __future__ import annotations

import copy
import unittest

from sitegen.config import CV_LANG, LANGS
from sitegen.content import load, lookup, profile, same_shape, validate
from sitegen.errors import BuildError
from sitegen.schema import check_schema


class RealContentTest(unittest.TestCase):
    """The committed content must always pass every check."""

    def test_every_language_is_valid(self) -> None:
        for lang in LANGS:
            with self.subTest(lang=lang):
                c = load(lang)
                check_schema(c, f"{lang}.json", with_cv=lang == CV_LANG)
                self.assertEqual(validate(c, f"{lang}.json"), [], "unexpected TODO left")

    def test_languages_have_the_same_shape(self) -> None:
        same_shape(load("en"), load("id"))


class ValidateTest(unittest.TestCase):
    def test_non_string_leaf(self) -> None:
        with self.assertRaisesRegex(BuildError, r"x\.json: a\[0\] must be a string \(got int\)"):
            validate({"a": [1]}, "x.json")

    def test_url_fields_are_checked(self) -> None:
        with self.assertRaisesRegex(BuildError, "URL not allowed"):
            validate({"projects": [{"repo": "http://insecure.example"}]}, "x.json")

    def test_optional_url_may_be_empty(self) -> None:
        self.assertEqual(validate({"certs": [{"verify": "", "url": "https://a.b"}]}, "x"), [])

    def test_labels_named_like_url_fields_are_text(self) -> None:
        self.assertEqual(validate({"ui": {"demo": "live demo"}}, "x"), [])

    def test_privacy_guard(self) -> None:
        with self.assertRaisesRegex(BuildError, "phone number"):
            validate({"note": "WA 081234567890"}, "x.json")

    def test_todo_is_a_warning(self) -> None:
        self.assertEqual(validate({"a": "TODO write"}, "x.json"), ["x.json: a still contains TODO"])


class SameShapeTest(unittest.TestCase):
    def test_key_mismatch(self) -> None:
        with self.assertRaisesRegex(BuildError, "keys differ: b, c"):
            same_shape({"a": "", "b": ""}, {"a": "", "c": ""})

    def test_list_length_mismatch(self) -> None:
        with self.assertRaisesRegex(BuildError, r"at certs: 1 vs 2 items"):
            same_shape({"certs": ["x"]}, {"certs": ["x", "y"]})

    def test_shared_fields_must_match(self) -> None:
        with self.assertRaisesRegex(BuildError, "articles\\[0\\]\\.url: must be identical"):
            same_shape({"articles": [{"url": "https://a"}]}, {"articles": [{"url": "https://b"}]})

    def test_translatable_fields_may_differ(self) -> None:
        same_shape({"about": ["Hello"]}, {"about": ["Halo"]})

    def test_cv_is_single_language(self) -> None:
        same_shape({"cv": {"title": "CV", "extra": ["x"]}}, {"cv": {"title": "CV"}})


class SchemaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.en = load(CV_LANG)

    def broken(self, mutate) -> dict:
        c = copy.deepcopy(self.en)
        mutate(c)
        return c

    def assert_rejected(self, mutate, message: str) -> None:
        with self.assertRaisesRegex(BuildError, message):
            check_schema(self.broken(mutate), "en.json", with_cv=True)

    def test_missing_keys_name_the_exact_path(self) -> None:
        self.assert_rejected(lambda c: c["projects"][1].pop("why"),
                             r"en\.json: projects\[1\]: missing required key 'why'")
        self.assert_rejected(lambda c: c.pop("person"), "missing required key 'person'")
        self.assert_rejected(lambda c: c["ui"]["text"].pop("email"),
                             r"ui\.text: missing required key 'email'")
        self.assert_rejected(lambda c: c["cv"].pop("leadership"),
                             "cv: missing required key 'leadership'")

    def test_wrong_types(self) -> None:
        self.assert_rejected(lambda c: c["certs"][0].update(date=2026),
                             r"certs\[0\]\.date must be a string \(got int\)")
        self.assert_rejected(lambda c: c.update(articles={}), "articles must be a list")
        self.assert_rejected(lambda c: c["about"].__setitem__(0, [{"text": "no url"}]),
                             r"about\[0\] must be a string or a list")

    def test_cv_is_only_required_for_the_cv_language(self) -> None:
        check_schema(self.broken(lambda c: c.pop("cv")), "id.json", with_cv=False)


class LookupTest(unittest.TestCase):
    def test_lookup(self) -> None:
        self.assertEqual(lookup({"meta": {"title": "T"}}, "meta.title"), "T")
        with self.assertRaisesRegex(BuildError, "missing content key 'meta.nope'"):
            lookup({"meta": {}}, "meta.nope")

    def test_profile(self) -> None:
        c = {"links": {"profiles": [{"id": "github", "url": "https://github.com"}]}}
        self.assertEqual(profile(c, "github")["url"], "https://github.com")
        with self.assertRaises(BuildError):
            profile(c, "medium")


if __name__ == "__main__":
    unittest.main()
