"""CV markup (A4, light, ATS-friendly: one column, real text, no photo/phone/ID numbers).

The same markup is used by /cv/, by cv.pdf (printed from /cv/) and by the cv.pdf viewer app
(shipped inside every page as <template id="tpl-cv">).

The CV body (summary, experience, projects, …) lives in the "cv" section of the content so it can
follow the owner's resume wording independently of the site. Shared facts (name, email, profile
links, project URLs) are still taken from the rest of the content.
"""
from __future__ import annotations

from ..content import profile
from ..errors import BuildError
from ..markup import Markup, el, ext, join


def _section(title: str, *body: object) -> Markup:
    return el("section", None, el("h2", None, title), *body)


def _head(title: object, when: str) -> Markup:
    return el("div", {"class": "head"},
        el("h3", None, title), el("span", {"class": "when"}, when) if when else None)


def _bullets(points: list[str]) -> Markup:
    return el("ul", None, [el("li", None, pt) for pt in points])


def _project_links(c: dict, pid: str, v: dict) -> Markup:
    for pr in c["projects"]:
        if pr["id"] == pid:
            links = ([[v["demoLabel"], ext(pr["demo"].removeprefix("https://"), pr["demo"])]]
                     if pr["demo"] else [])
            links.append([v["repoLabel"], ext(pr["repo"].removeprefix("https://"), pr["repo"])])
            return el("p", {"class": "small"}, join(links))
    raise BuildError(f"cv.projects: no project with id {pid!r}")


def _certs(certs: list, v: dict) -> Markup:
    return el("ul", {"class": "certs"}, [el("li", None,
        el("div", {"class": "row"},
            el("span", None, x["name"], " – ", x["issuer"],
               [" · ", ext(v["verifyLabel"], x["verify"])] if x["verify"] else None),
            el("span", {"class": "when"}, x["date"])))
        for x in certs])


def cv_block(c: dict) -> Markup:
    """The CV as one <main class="cv"> element.

    Args:
        c: Parsed content (the CV language).

    Returns:
        The <main> element.

    Raises:
        BuildError: If cv.profiles or cv.projects refer to an unknown id.
    """
    v = c["cv"]
    email = c["links"]["email"]
    contacts = [v["location"], el("a", {"href": "mailto:" + email}, email)]
    contacts += [ext(pr["text"], pr["url"]) for pr in (profile(c, pid) for pid in v["profiles"])]
    edu = v["education"]

    return el("main", {"class": "cv"},
        el("header", None,
            el("h1", None, c["person"]["name"]),
            el("p", {"class": "contact"}, join(contacts))),
        _section(v["summaryHeading"], el("p", None, v["summary"])),
        _section(v["experienceHeading"], [el("div", {"class": "item"},
            _head(e["role"], e["when"]),
            el("p", {"class": "sub"}, e["org"]),
            _bullets(e["points"]))
            for e in v["experience"]]),
        _section(v["projectsHeading"], [el("div", {"class": "item"},
            _head(pr["name"], pr["tag"]),
            _bullets(pr["points"]),
            _project_links(c, pr["id"], v))
            for pr in v["projects"]]),
        _section(v["educationHeading"], el("div", {"class": "item"},
            _head(edu["degree"], edu["when"]),
            el("p", {"class": "sub"}, edu["coursework"]))),
        _section(v["certsHeading"], _certs(v["certs"], v)),
        _section(v["leadershipHeading"], [el("div", {"class": "item"},
            _head(x["role"], x["when"]),
            _bullets(x["points"]))
            for x in v["leadership"]]),
        _section(v["skillsHeading"], el("ul", {"class": "skills"},
            [el("li", None, el("b", None, s["label"], ":"), " ", s["items"])
             for s in v["skills"]])),
        el("footer", {"class": "noprint"},
            el("p", None, v["printHint"]),
            el("p", None, el("a", {"href": "/"}, v["backLink"]))))
