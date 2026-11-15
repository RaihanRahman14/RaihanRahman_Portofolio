# RaihanOS — portfolio of Raihan Rahman

A tiny browser "OS": the site boots into an interactive terminal, with a desktop of windowed apps
behind it. Plain HTML, CSS and JavaScript with no frameworks or packages and no backend. It is hosted on
Cloudflare Pages at **https://raihanrahman.pages.dev**.

| URL | What it is |
| --- | --- |
| `/` | English site |
| `/id/` | Bahasa Indonesia site |
| `/cv/` | Printable A4 CV (English) |
| `/cv.pdf` | The CV exported as PDF |

Only the `public/` folder is deployed. Everything else in the repository is source material and tooling.

## Repository layout

```
content/en.json, id.json   ← ALL site text. Edit here.
templates/                 page skeletons (page.html, cv.html)
tools/generate.py          content + templates → generated files (Python 3.10+, stdlib only)
tools/make_images.py       optional: rebuild photos / OG image (needs Pillow)
.githooks/pre-commit       blocks commits when generated files are stale
reference/                 approved prototype + original photo (not deployed)
public/                    the deployed site
  index.html, id/index.html, cv/index.html   GENERATED, do not edit
  assets/content.en.js, content.id.js         GENERATED, do not edit
  assets/os.js, os.css, nojs.css, cv.css      hand-written
  404.html, _headers, robots.txt, sitemap.xml hand-written
```

## Editing content

1. Edit `content/en.json` and the matching entry in `content/id.json`. Both files must keep the
   same structure: the same keys and the same number of items in every list. Links, IDs and
   credential numbers must be identical in both files. The generator stops if they differ.
2. Run the generator:
   ```
   python tools/generate.py
   ```
   On Windows you can also use `py tools/generate.py`.
3. Preview the site (see below), then commit the JSON together with the regenerated files.

Common edits:

- **Add a certificate:** add an object to `certs` in both files (newest first; the list order is
  the display order on the site and the CV). Use `verify` for a verification URL, or leave it `""` and fill `credentialId` instead.
- **Add an article:** add `{ "title": …, "url": … }` to `articles`.
- **Add a project:** copy an entry in `projects`. Use `""` for `demo` or `why` and `[]` for
  `pipeline` when the project doesn't have one.

What the generator enforces:

- All text is HTML-escaped. You cannot (and should not) put HTML in the JSON.
- URLs must be `https://…`, `mailto:…` or a site path such as `/cv/`. Anything else is rejected.
- Privacy guard: it refuses to build if it finds something that looks like a phone number or a
  10-digit student ID. It also warns about any leftover `TODO`.
- Output is deterministic, with LF line endings and no timestamps. Asset URLs carry a content
  hash (`os.js?v=…`), so the one-week browser cache never serves stale files.

## Pre-commit hook

Enable it once per clone:

```
git config core.hooksPath .githooks
```

On every commit the hook runs `python tools/generate.py --check`. The commit is refused when:

- any generated file doesn't match the content, or
- `content/`, `templates/`, `tools/` or `public/` has unstaged or untracked changes. The check
  reads the working tree, so the working tree must equal what is being committed.

## Preview locally

```
python -m http.server 8000 --directory public
```

Then open http://localhost:8000/. Python's server ignores `_headers`, so the CSP is only active
on Cloudflare. Check the browser console there after deploying.

## CV and cv.pdf

`/cv/` is generated from `content/en.json` (the `cv` section plus the shared experience, projects,
certs and skills). To refresh `public/cv.pdf`:

1. Run `python tools/generate.py`, start the preview server and open http://localhost:8000/cv/ in Chrome.
2. Press Ctrl+P and choose **Save as PDF**, paper **A4**, margins **None**, with
   **Background graphics** turned off.
3. Save it as `public/cv.pdf` and commit it.

The cv.pdf app inside RaihanOS is a page viewer, not an embedded PDF (the CSP blocks frames and
many phones can't show PDFs inline). The generator puts the same CV markup into every page as
`<template id="tpl-cv">` and `os.js` lays it out on A4 sheets, so the viewer always matches
`/cv/`. Re-export `cv.pdf` whenever the CV content changes so the download matches too.

## Images

`public/assets/img/` holds `raihan-320.webp`, `raihan-640.webp`, `og-image.png` (1200×630, the
link preview), `apple-touch-icon.png` and `favicon.svg`. To rebuild them after changing
`reference/raihan-profile.jpg`, install Pillow and run `python tools/make_images.py`. Pillow is
used only by this script. The images are committed, so the site never needs it.

## Fonts

JetBrains Mono (SIL Open Font License) is self-hosted from `public/assets/fonts/`:
`jetbrains-mono-400.woff2`, `jetbrains-mono-600.woff2`, `jetbrains-mono-700.woff2` and `OFL.txt`.
These come from the official release at https://github.com/JetBrains/JetBrainsMono/releases, in
the `fonts/webfonts/` folder of the zip. Rename them to the names above.

## Deploy (Cloudflare Pages)

- Project: `raihanrahman`, connected to this GitHub repository.
- Build command: **empty**. Build output directory: **`public`**.
- Every push to `main` deploys. There is no build step, because the generated files are committed.
- Security headers live in `public/_headers`.

## Security notes

- There is no backend and no forms, and nothing is sent off the page. Terminal input is matched
  against a fixed command list in the browser and printed back as text only.
- There is no `innerHTML`, `eval` or inline script/style anywhere. The CSP allows only `'self'`
  and requires Trusted Types.
- Never publish a phone number, student ID (NIM), address or date of birth. The generator guards
  against the first two.
