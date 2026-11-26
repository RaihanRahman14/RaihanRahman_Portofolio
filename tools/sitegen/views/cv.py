"""CV markup (A4, light, ATS-friendly: one column, real text, no photo/phone/ID numbers).

The same markup is used by /cv/, by cv.pdf (printed from /cv/) and by the cv.pdf viewer app
(shipped inside every page as <template id="tpl-cv">).
"""
from __future__ import annotations

from ..markup import Markup, el, ext, join


def _section(title: str, *body: object) -> Markup:
    return el("section", None, el("h2", None, title), *body)


def _head(title: list | str, when: str) -> Markup:
    return el("div", {"class": "head"}, el("h3", None, title), el("span", {"class": "when"}, when))


def _cert_list(certs: list, v: dict) -> Markup:
    return el("ul", {"class": "certs"}, [el("li", None,
        el("b", None, x["name"]), " — ", x["issuer"], ", ", x["date"],
        [" · ", ext(v["verifyLabel"], x["verify"])] if x["verify"]
        else [" · ", v["idLabel"], x["credentialId"]])
        for x in certs])


def _projects(c: dict, v: dict) -> list[Markup]:
    projects = []
    for pr in c["projects"]:
        links = ([[v["demoLabel"], ext(pr["demo"].removeprefix("https://"), pr["demo"])]]
                 if pr["demo"] else [])
        links.append([v["repoLabel"], ext(pr["repo"].removeprefix("https://"), pr["repo"])])
        projects.append(el("div", {"class": "item"},
            _head(pr["name"], pr["tag"]),
            el("p", None, pr["desc"], " ", pr["more"]),
            el("p", {"class": "small"}, v["stackLabel"], ", ".join(pr["stack"])),
            el("p", {"class": "small"}, join(links))))
    return projects


def cv_block(c: dict) -> Markup:
    """The CV as one <main class="cv"> element.

    Args:
        c: Parsed content (the CV language).

    Returns:
        The <main> element.
    """
    v, edu = c["cv"], c["education"]
    email = c["links"]["email"]
    contacts = [v["location"], el("a", {"href": "mailto:" + email}, email)]
    contacts += [ext(pr["text"], pr["url"]) for pr in c["links"]["profiles"]
                 if pr["id"] != "instagram"]

    return el("main", {"class": "cv"},
        el("header", None,
            el("h1", None, c["person"]["name"]),
            el("p", {"class": "headline"}, v["headline"]),
            el("p", {"class": "contact"}, join(contacts))),
        _section(v["summaryHeading"], el("p", None, v["summary"])),
        _section(v["experienceHeading"], [el("div", {"class": "item"},
            _head([e["role"], " — ", e["org"]], e["when"]),
            el("p", {"class": "small"}, e["where"]),
            el("ul", None, [el("li", None, pt) for pt in e["points"]]))
            for e in c["experience"]]),
        _section(v["projectsHeading"], _projects(c, v)),
        _section(v["educationHeading"], el("div", {"class": "item"},
            _head(edu["school"], edu["when"]), el("p", None, edu["degree"]))),
        _section(v["certsHeading"], _cert_list(c["certs"], v)),
        _section(v["skillsHeading"], el("dl", {"class": "skills"},
            [[el("dt", None, s["label"]), el("dd", None, ", ".join(s["items"]))]
             for s in c["skills"]])),
        el("footer", {"class": "noprint"},
            el("p", None, v["printHint"]),
            el("p", None, el("a", {"href": "/"}, v["backLink"]))))
