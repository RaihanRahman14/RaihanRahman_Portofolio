"""Semantic text version of the site (read by search engines, screen readers, no-JS visitors)."""
from __future__ import annotations

from ..content import profile
from ..markup import Markup, el, ext, join


def cert_items(certs: list, t: dict) -> Markup:
    """List of certifications with a verification link or the credential ID.

    Args:
        certs: The content "certs" list.
        t: The ui.text labels.

    Returns:
        A <ul> element.
    """
    items = []
    for c in certs:
        proof = (ext(t["verify"], c["verify"]) if c["verify"]
                 else [t["credentialId"], el("span", {"class": "mono"}, c["credentialId"])])
        items.append(el("li", None,
            el("b", None, c["name"]), " — ", c["issuer"], " · ", c["date"], " · ", proof))
    return el("ul", None, items)


def rich(para: str | list) -> list[object]:
    """Children for a paragraph that may contain links.

    Args:
        para: A plain string, or a list of strings and {"text", "url"} link parts.

    Returns:
        Text and <a> elements, in order.
    """
    parts = [para] if isinstance(para, str) else para
    return [p if isinstance(p, str) else ext(p["text"], p["url"]) for p in parts]


def _projects(c: dict, t: dict) -> list[Markup]:
    projects = []
    for pr in c["projects"]:
        links = [ext(t["demo"], pr["demo"])] if pr["demo"] else []
        links.append(ext(t["source"], pr["repo"]))
        pipeline = ([el("h4", None, t["pipeline"]),
                     el("ol", None, [el("li", None, s) for s in pr["pipeline"]])]
                    if pr["pipeline"] else None)
        projects.append(el("article", None,
            el("h3", None, pr["name"]),
            el("p", {"class": "meta"}, pr["tag"]),
            el("p", None, pr["desc"]),
            el("p", None, pr["more"]),
            el("p", None, pr["why"]) if pr["why"] else None,
            el("p", None, t["stack"], ", ".join(pr["stack"])),
            pipeline,
            el("p", None, join(links))))
    return projects


def text_block(c: dict) -> Markup:
    """The whole site as one semantic <main id="text"> element.

    Args:
        c: Parsed content of one language.

    Returns:
        The <main> element.
    """
    t, p = c["ui"]["text"], c["person"]

    def section(sid: str, *body: object) -> Markup:
        return el("section", {"aria-labelledby": f"t-{sid}"},
                  el("h2", {"id": f"t-{sid}"}, t[sid]), *body)

    edu = c["education"]
    email = c["links"]["email"]
    alt = c["alt"]
    return el("main", {"id": "text", "class": "text", "aria-label": t["label"]},
        el("header", None,
            el("h1", None, p["name"]),
            el("p", {"class": "role"}, p["role"], " · ", p["city"]),
            el("noscript", None, el("p", {"class": "note"}, t["noscript"])),
            el("p", None, join([
                el("a", {"href": alt["path"], "hreflang": alt["lang"], "lang": alt["lang"]},
                   t["langLink"]),
                el("a", {"href": "/cv/"}, t["cvLink"]),
                el("a", {"href": "/cv.pdf"}, t["cvPdf"]),
            ]))),
        section("about", [el("p", None, rich(para)) for para in c["about"]]),
        section("experience", [el("article", None,
            el("h3", None, e["role"], " — ", e["org"]),
            el("p", {"class": "meta"}, e["when"], " · ", e["where"]),
            el("ul", None, [el("li", None, pt) for pt in e["points"]]))
            for e in c["experience"]]),
        section("projects", _projects(c, t)),
        section("education", el("p", None,
            el("b", None, edu["school"]), " — ", edu["degree"], " · ", edu["when"])),
        section("certs", cert_items(c["certs"], t)),
        section("skills", el("dl", None,
            [[el("dt", None, s["label"]), el("dd", None, ", ".join(s["items"]))]
             for s in c["skills"]])),
        section("writing",
            el("ol", None, [el("li", None, ext(a["title"], a["url"])) for a in c["articles"]]),
            el("p", None, ext(t["allArticles"], profile(c, "medium")["url"]))),
        section("connections", [el("section", None,
            el("h3", None, g["label"]),
            el("ul", None, [el("li", None,
                el("b", None, ext(pe["name"], pe["url"])), el("br", None),
                pe["role"], c["ui"]["connections"]["at"], ext(pe["org"], pe["orgUrl"]),
                el("br", None), pe["note"]) for pe in g["people"]]))
            for g in c["connections"]]),
        section("contact", el("dl", None,
            el("dt", None, t["email"]),
            el("dd", None, el("a", {"href": "mailto:" + email}, email)),
            [[el("dt", None, pr["name"]), el("dd", None, ext(pr["text"], pr["url"]))]
             for pr in c["links"]["profiles"]])))
