# RaihanOS

> The portfolio of **Raihan Rahman** (SOC Analyst L1 · Cybersecurity student at BINUS University),
> built as a tiny browser "operating system".

The site boots into an interactive terminal. Behind it sits a desktop with windowed apps for the
same content. It is plain HTML, CSS and JavaScript: no frameworks, no packages, no build step on
the server and no backend.

**Live site:** https://raihanrahman.pages.dev

| URL       | Page                          |
| --------- | ----------------------------- |
| `/`       | English site                  |
| `/id/`    | Bahasa Indonesia site         |
| `/cv/`    | Printable A4 CV (English)     |
| `/cv.pdf` | The CV exported as PDF        |

---

## Contents

- [Features](#features)
- [Design principles](#design-principles)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Editing content](#editing-content)
- [Front-end changes](#front-end-changes)
- [Tests](#tests)
- [Pre-commit hook](#pre-commit-hook)
- [CV and cv.pdf](#cv-and-cvpdf)
- [Images and fonts](#images-and-fonts)
- [Deployment](#deployment)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Credits and licences](#credits-and-licences)

---

## Features

- **Boot sequence**: POST/BIOS lines, then a login, then the desktop with the terminal open and
  maximised. It plays once per browser session and any key or tap skips it.
- **Terminal**: typing effect (any key skips it), history (↑/↓), Tab completion, Ctrl+L, Ctrl+C,
  clickable commands and a chips bar for touch screens.
  Commands: `help`, `about`, `experience`, `education`, `projects`, `open <name>`, `certs`,
  `skills`, `writing`, `contact`, `cv`, `gui`, `start <app>`, `theme <name>`, `lang id|en`,
  `whoami`, `ls`, `cat`, `pwd`, `cd`, `history`, `clear`. There are also a few hidden easter eggs.
- **Desktop**: draggable windows with focus, minimise, maximise (double-click the title bar too),
  a taskbar, a right-click menu, and an animated node-network wallpaper.
- **Apps**: about.txt, experience.log, projects/, certs/, writing/, Port Scanner, contact.vcf and a
  cv.pdf page viewer with zoom and download.
- **Five themes**: nightshift (default), sentinel, matrix, amber and paper (light). Your choice is
  remembered.
- **Two languages**: English and Bahasa Indonesia.
- **Responsive**: phones get a home-screen grid with full-screen apps, tablets open windows
  maximised, and desktops get floating windows.
- **Accessible**: all content also exists as semantic HTML for screen readers, search engines and
  visitors without JavaScript. Everything works by keyboard and `prefers-reduced-motion` is
  respected.

## Design principles

| Principle | What it means in this repository |
| --- | --- |
| Zero dependencies | No npm, no frameworks, no CDN scripts, no third-party requests. Fonts are self-hosted. |
| No server-side build | Cloudflare Pages serves `public/` as it is. Generated files are committed. |
| Single source of truth | All text lives in `content/en.json` and `content/id.json`. |
| Strict CSP | `script-src 'self'`, no `'unsafe-inline'`, Trusted Types required. |
| Built to last | There is nothing to patch, so the site keeps working for years without updates. |

## Quick start

**Prerequisite:** Python 3.10 or newer. Only the standard library is used, so you do not need pip
or a virtualenv.

```sh
git clone <this repository>
cd <repository folder>
git config core.hooksPath .githooks      # enable the pre-commit hook (once per clone)

python tools/generate.py                 # content/*.json → generated pages
python tools/serve.py                    # preview at http://localhost:8000/
```

On Windows, `py` works wherever `python` is written.

`tools/serve.py` applies the headers from `public/_headers` (CSP, Trusted Types and so on), so
any policy violation shows up in the browser console exactly as it would on Cloudflare. A plain
`python -m http.server 8000 --directory public` also works, but it ignores those headers.

## Project structure

```text
.
├── content/                 SINGLE SOURCE OF TRUTH for all site text
│   ├── en.json              English
│   └── id.json              Bahasa Indonesia (same shape as en.json)
├── templates/               page skeletons that the generator fills
│   ├── page.html            the OS page (/ and /id/)
│   ├── cv.html              the printable CV (/cv/)
│   └── 404.html             "command not found" page
├── tools/                   local tooling (never deployed)
│   ├── generate.py          CLI: build or --check the generated files
│   ├── serve.py             local preview server that applies _headers
│   ├── make_images.py       optional: rebuild images (needs Pillow)
│   ├── sitegen/             the generator package (see Architecture)
│   └── tests/               unit tests for the generator (standard-library unittest)
├── .githooks/pre-commit     refuses commits whose generated files are stale
├── reference/               approved prototype and source photo (not deployed)
└── public/                  THE DEPLOYED SITE (Cloudflare Pages output directory)
    ├── index.html           GENERATED (English)
    ├── id/index.html        GENERATED (Indonesian)
    ├── cv/index.html        GENERATED (CV)
    ├── 404.html             GENERATED (from templates/404.html)
    ├── cv.pdf               exported from /cv/
    ├── _headers             security and cache headers
    ├── robots.txt, sitemap.xml
    └── assets/
        ├── data/            GENERATED: content.en.js, content.id.js
        ├── css/             stylesheets, one per component
        ├── js/              front-end modules (see Architecture)
        ├── fonts/           JetBrains Mono (woff2) and OFL.txt
        └── img/             photo, favicon, touch icon, OG image
```

> **Never edit files marked GENERATED.** The generator overwrites them and the pre-commit hook
> rejects the commit if they drift from the content.

## Architecture

```text
 content/*.json ──► tools/sitegen ──► public/  (HTML + assets/data/content.*.js)
                    (local, Python)        │
                                           ▼
                        browser: assets/js/* reads window.RAIHAN_CONTENT
```

### Generator (`tools/sitegen/`)

Each module only depends on the modules listed above it:

| Module | Responsibility |
| --- | --- |
| `config.py` | Paths, site URL, languages and the **ordered lists of stylesheets and scripts** |
| `errors.py` | `BuildError`, the only error the CLI reports |
| `security.py` | URL allowlist (`https:`, `mailto:`, `/path`) and the privacy guard |
| `markup.py` | Escaped HTML builder (`el`, `ext`). The only way markup is produced |
| `content.py` | Loading and validating JSON: types, URLs, privacy, en/id parity |
| `schema.py` | The required shape of the content. A missing or mistyped field fails with its exact path |
| `templating.py` | `{{ key }}` / `{{> block }}` template filling and content-hashed asset URLs |
| `views/` | Pure functions from content to markup: `semantic.py` (the no-JS page), `cv.py`, `head.py` |
| `build.py` | Puts everything together into `{output path: text}` |

`tools/generate.py` is a thin command-line wrapper around `sitegen.build`.

### Front end (`public/assets/js/`)

The code is plain classic scripts. Every file is an IIFE that registers itself on one namespace
(`window.RaihanOS`). They load with `defer` in the order listed in `tools/sitegen/config.py`, and
`main.js` runs last.

```text
lib/         dom.js (h(), ext(), icon()), text.js (fmt(), own())  ← pure helpers, no state
core/        config.js, env.js (media queries), content.js         ← configuration & data access
services/    theme.js, wallpaper.js, clock.js                      ← stateful features, no window chrome
apps/        one builder per window + registry.js                  ← (ctx) => HTMLElement
terminal/    lines.js, banner.js, output.js, commands.js,
             completion.js, terminal.js                            ← terminal engine
shell/       window-manager.js, desktop.js, menu.js, boot.js       ← the OS chrome
main.js      composition root: creates every module, wires them together, starts the OS
```

**Dependency rule:** `lib ← core ← services / apps / terminal / shell ← main`. Modules never reach
for each other directly. Whatever one module needs from another is passed in by `main.js`
(dependency injection), and that file is the only place that knows the whole graph.

**Single list of apps:** `apps/registry.js` is the only place the apps are listed. Desktop icon
order, `start <app>`, its aliases (for example `scanner`) and Tab completion are all derived from
it. Tuning values such as delays, typing speeds and window cascade offsets are named constants at
the top of the module that uses them.

### Stylesheets (`public/assets/css/`)

`base.css` (fonts, theme tokens, reset) → `shell.css` → `window.css` → `terminal.css` →
`apps.css` → `menu.css` → `boot.css` → `responsive.css` (it must stay last). Then come
`cv.css` (scoped to `.cv`), `nojs.css` (only inside `<noscript>`) and `error-page.css`
(404 only). A theme is a set of custom properties on `body[data-term]`.

## Editing content

1. Edit `content/en.json` **and** the matching entry in `content/id.json`. Both files must have
   the same structure (the same keys and the same number of list items), and links, IDs and
   credential numbers must be identical.
2. Regenerate:
   ```sh
   python tools/generate.py
   ```
3. Preview with `python tools/serve.py`, then commit the JSON together with the regenerated files.

| Task | How |
| --- | --- |
| Add a certificate | Add an object to `certs` in both files, newest first (list order = display order). Use `verify` for a URL, or leave it `""` and fill `credentialId`. |
| Add an article | Add `{ "title": …, "url": … }` to `articles`. |
| Add a connection | Add a person (`name`, `url`, `role`, `org`, `orgUrl`, `note`) to a group's `people` in `connections`, or add a new group `{ "group", "label", "people": [] }`. |
| Add a project | Copy an entry in `projects`. Use `""` for `demo`/`why` and `[]` for `pipeline` when unused. |
| Change a label | Interface text lives under `ui` (terminal text under `ui.term`). |

The generator enforces:

- **Escaping:** all text is HTML-escaped. JSON can never contain markup.
- **URL allowlist:** only `https://…`, `mailto:…` or a site path such as `/cv/`.
- **Schema:** every required field must exist with the right type. For example, a project without
  `why` fails with `en.json: projects[1]: missing required key 'why'`.
- **Privacy guard:** the build fails on anything that looks like a phone number or a 10-digit
  student ID, and it warns about leftover `TODO`s.
- **Determinism:** no timestamps, LF line endings and a stable key order. Asset URLs carry a
  content hash (`base.css?v=…`), so the one-week browser cache never serves stale files.

`python tools/generate.py --check` writes nothing. It exits with `0` when everything is up to
date, `1` when files are stale (and lists them) and `2` on a content error.

## Front-end changes

- **Add a script or stylesheet:** create the file, add it to `OS_SCRIPTS` or `OS_STYLES` in
  `tools/sitegen/config.py` in the right position, then run the generator.
- **Add a terminal command:** add it to `COMMANDS` in `js/terminal/commands.js`. Put its labels in
  `ui.term` in both JSON files. Add it to `HIDDEN` if Tab completion should not offer it, or to
  `ALIASES` if it is just another name for an existing command.
- **Add a GUI app:** create `js/apps/<name>.js` (`OS.apps.<name> = (ctx) => element`) and list it
  in `OS_SCRIPTS`. Add one line to `APPS` in `js/apps/registry.js` and put its labels in `ui.apps`.
  The desktop icon, `start <name>` and Tab completion follow automatically. Add a `FILES` entry in
  `commands.js` only if it should also appear in `ls`.
- **Rules:** build the DOM with `h()` and `textContent`. Never use `innerHTML`, `eval`, string
  timers or `style` attributes. Setting single CSSOM properties (`el.style.left = …`) is fine.

## Tests

The generator has unit tests that use only the standard library (`unittest`), so there is nothing
to install:

```sh
python -m unittest discover -s tools/tests -t tools
```

They cover the URL allowlist and privacy guard, HTML escaping, content validation, en/id parity,
the schema, and the whole build. The build tests check that output is deterministic, that every
generated file carries its marker, that there is no inline script, style or handler, that asset
order is correct and that the committed files are up to date. One test is marked
`expectedFailure` on purpose. It documents a known gap in the phone-number pattern, which misses
a space after `+62`.

## Pre-commit hook

Enable it once per clone with `git config core.hooksPath .githooks`. On every commit it refuses
when:

- `content/`, `templates/`, `tools/` or `public/` has unstaged or untracked changes (the check
  reads the working tree, so the working tree must equal what is being committed), or
- `python tools/generate.py --check` reports stale generated files.

## CV and cv.pdf

`/cv/` is generated from the `cv` section of `content/en.json`, which holds the resume's own
summary, experience, projects, education, certifications, leadership and skills (so the CV can be
worded differently from the site). Only the name, email, profile links (`cv.profiles` picks which)
and project URLs are taken from the rest of the file. The CV is English-only; `id.json` does not
need a matching `cv` section shape. To refresh `public/cv.pdf`:

1. Run `python tools/generate.py`, start the preview and open http://localhost:8000/cv/ in Chrome.
2. Press **Ctrl+P → Save as PDF**. Use paper **A4**, margins **None** and **Background graphics** off.
3. Save it as `public/cv.pdf`.

The cv.pdf app inside RaihanOS is a page viewer, not an embedded PDF, because the CSP blocks
frames and many phones cannot show PDFs inline. Every page contains the same CV markup as
`<template id="tpl-cv">`, and `js/apps/cv-viewer.js` lays it out on A4 sheets. Re-export `cv.pdf`
whenever the CV content changes so the download matches.

## Images and fonts

- **Images** live in `public/assets/img/`: `raihan-320.webp`, `raihan-640.webp`, `og-image.png`
  (1200×630 link preview), `apple-touch-icon.png` and `favicon.svg`. To rebuild them from
  `reference/raihan-profile.jpg`, run `pip install pillow`, then `python tools/make_images.py`.
  Only this script uses Pillow. The site does not.
- **Fonts:** JetBrains Mono v2.304 (400/600/700) is self-hosted in `public/assets/fonts/`. The
  files come from the official release at https://github.com/JetBrains/JetBrainsMono/releases
  (the `fonts/webfonts/` folder), renamed to `jetbrains-mono-<weight>.woff2`.

## Deployment

Hosting is Cloudflare Pages:

| Setting | Value |
| --- | --- |
| Project | `raihanrahman`, connected to this GitHub repository |
| Build command | *(empty)* |
| Build output directory | `public` |

Every push to `main` deploys. No build runs on Cloudflare because the generated files are
committed. Security and cache headers live in `public/_headers`.

## Security

- No backend, no forms and no network requests (`connect-src 'none'`). Terminal input is matched
  against a fixed command whitelist in the browser and only ever printed back as text.
- No `innerHTML`, `eval`, inline scripts, inline styles or `style` attributes. The CSP allows only
  `'self'` and requires Trusted Types.
- External links always use `target="_blank" rel="noopener noreferrer"`.
- Never publish a phone number, student ID (NIM), address or date of birth. The generator guards
  against the first two.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Commit rejected: "generated files are out of date" | Run `python tools/generate.py`, stage the result, commit again. |
| Commit rejected: "unstaged changes" | Stage (or stash) the listed files. The hook checks the working tree. |
| `en/id mismatch at …` | Make both JSON files match at that path (keys, list lengths, shared fields). |
| `URL not allowed` | Use `https://`, `mailto:` or a `/path`. |
| CSP error in the console | Something is using an inline script/style or an HTML sink. Fix the code rather than relaxing `_headers`. |
| Old CSS/JS after deploy | Run the generator. Asset URLs are versioned by content hash. |

## Credits and licences

- Content and code © Raihan Rahman. This repository has no licence file, so no reuse licence is
  granted.
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) is used under the SIL Open Font
  License 1.1 (`public/assets/fonts/OFL.txt`).
