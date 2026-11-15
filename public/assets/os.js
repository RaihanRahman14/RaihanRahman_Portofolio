/* RaihanOS — window manager, desktop, wallpaper, boot sequence and terminal engine.
   All visible text comes from window.RAIHAN_CONTENT (generated from content/*.json by tools/generate.py).
   Security: the DOM is built with createElement/textContent only — no innerHTML, eval or string timers,
   and no style attributes (CSP has no 'unsafe-inline'); single CSSOM properties are fine. */
(() => {
  "use strict";
  const C = window.RAIHAN_CONTENT;
  if (!C) return;
  const U = C.ui, T = U.term, P = C.person, E = C.education;
  const PHOTO = "/assets/img/raihan-320.webp", PHOTO_SET = "/assets/img/raihan-320.webp 320w, /assets/img/raihan-640.webp 640w";
  const $ = (id) => document.getElementById(id);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const phone = matchMedia("(max-width: 640px)");
  const tablet = matchMedia("(min-width: 641px) and (max-width: 1024px)");
  const live = $("live");

  const own = (obj, key) => Object.hasOwn(obj, key);   // user input never reaches prototype properties
  const fmt = (str, vars) => str.replace(/\{(\w+)\}/g, (m, key) => (own(vars, key) ? String(vars[key]) : m));
  const profile = (id) => C.links.profiles.find((p) => p.id === id);
  const THEMES = Object.fromEntries(C.themes.map((t) => [t.id, t.desc]));

  // The semantic text version stays readable for screen readers, but keyboard focus belongs to the OS.
  document.querySelectorAll("#text a").forEach((a) => { a.tabIndex = -1; });

  /* ---------- tiny DOM builder (textContent only, never innerHTML) ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "on") for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else if (k === "style" || /^on/i.test(k)) throw new Error("h(): '" + k + "' is not allowed (CSP)");
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const ext = (text, href, cls) => h("a", { href, target: "_blank", rel: "noopener noreferrer", class: cls }, text);
  const icon = (id, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("class", "i" + (cls ? " " + cls : "")); s.setAttribute("aria-hidden", "true"); const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + id); s.append(u); return s; };
  const photo = (size, alt) => h("img", { src: PHOTO, srcset: PHOTO_SET, sizes: size + "px", alt, width: size, height: size, decoding: "async" });

  /* =====================================================================
     APPS (GUI)
     ===================================================================== */
  const app = (id, ico, w, hgt, build) => ({ ...U.apps[id], ico, w, h: hgt, build });
  const APPS = {
    terminal:   app("terminal", "term", 880, 580),
    about:      app("about", "file", 640, 560, buildAbout),
    experience: app("experience", "log", 700, 560, buildExperience),
    projects:   app("projects", "folder", 820, 560, buildProjects),
    certs:      app("certs", "shield", 760, 540, buildCerts),
    writing:    app("writing", "pen", 640, 500, buildWriting),
    portscan:   app("portscan", "radar", 700, 600, buildScan),
    contact:    app("contact", "card", 560, 520, buildContact),
    cv:         app("cv", "pdf", 880, 760, buildCV),
  };

  function buildAbout() {
    return h("div", { class: "app pad" },
      h("div", { class: "about" },
        photo(132, P.photoAlt),
        h("div", { class: "txt" },
          h("h2", null, P.name), h("p", { class: "meta" }, P.role + " · " + P.city),
          h("div", { class: "row actions" },
            h("button", { class: "btn primary", type: "button", on: { click: () => openApp("projects") } }, U.about.projects),
            h("button", { class: "btn", type: "button", on: { click: () => openApp("contact") } }, U.about.contact)))),
      C.about.map((p) => h("p", null, p)),
      h("p", { class: "meta mt-18" }, `${E.school} — ${E.degree} · ${E.when}`));
  }

  function buildExperience() {
    return h("div", { class: "app pad log" },
      h("p", { class: "meta" }, U.experience.tail),
      C.experience.map((e) => h("div", { class: "entry" },
        h("div", { class: "ts" }, e.when),
        h("div", null,
          h("div", null, h("span", { class: "lvl" }, U.experience.level), h("b", null, e.role)),
          h("div", { class: "meta" }, `${e.org} · ${e.where}`),
          h("ul", null, e.points.map((p) => h("li", null, p)))))),
      h("p", { class: "meta mt-14" }, `${E.from} → ${E.to}  ${E.school} — ${E.degree}`));
  }

  function buildProjects() {
    const pane = h("div", { class: "pane app pad" });
    const navBtns = [];
    const show = (p) => {
      navBtns.forEach((b) => b.setAttribute("aria-current", b.dataset.id === p.id));
      // replaceChildren() would print a skipped (null) section as the text "null", so drop those first.
      pane.replaceChildren(...[
        h("p", { class: "lbl-sm" }, p.tag), h("h2", null, p.name),
        h("p", { class: "mt-10" }, p.desc), h("p", null, p.more),
        p.why ? h("p", { class: "meta" }, p.why) : null,
        h("div", { class: "row stack" }, p.stack.map((t) => h("span", { class: "chip" }, t))),
        h("div", { class: "row" },
          p.demo ? ext(U.projects.demo, p.demo, "btn primary") : null,
          ext(U.projects.source, p.repo, "btn")),
        p.pipeline.length ? h("div", { class: "pipeline" }, h("div", { class: "dim" }, U.projects.pipeline), p.pipeline.map((s) => h("div", null, h("span", null, "→ "), s))) : null,
      ].filter(Boolean));
      pane.scrollTop = 0;
    };
    const nav = h("nav", { "aria-label": U.projects.nav },
      C.projects.map((p) => { const b = h("button", { type: "button", "data-id": p.id, on: { click: () => show(p) } }, icon("folder"), p.name); navBtns.push(b); return b; }),
      ext(U.projects.more, profile("github").url, "btn more"));
    show(C.projects[0]);
    return h("div", { class: "explorer" }, nav, pane);
  }

  function buildCerts() {
    return h("div", { class: "app pad" },
      h("p", { class: "meta mb-14" }, fmt(U.certs.intro, { n: C.certs.length })),
      h("div", { class: "certs" }, C.certs.map((c) => h("div", { class: "cert" },
        h("div", null, h("h3", null, c.name), h("div", { class: "meta" }, `${c.issuer} · ${c.date}`)),
        c.verify ? ext(U.certs.verified, c.verify, "stamp") : h("span", { class: "stamp idonly" }, fmt(U.certs.id, { id: c.credentialId }))))));
  }

  function buildWriting() {
    return h("div", { class: "app pad feed" },
      h("p", { class: "meta" }, fmt(U.writing.intro, { n: C.articles.length })),
      C.articles.map((x, i) => h("a", { class: "item", href: x.url, target: "_blank", rel: "noopener noreferrer" },
        h("span", { class: "n" }, String(i + 1).padStart(2, "0")), h("span", { class: "t" }, x.title), h("span", { class: "dim go" }, "↗"))),
      h("p", { class: "mt-16" }, ext(U.writing.all, profile("medium").url)));
  }

  function buildContact() {
    const mail = C.links.email;
    const mailEl = h("a", { href: "mailto:" + mail }, mail);
    const copy = h("button", { type: "button", class: "btn sm" }, U.contact.copy);
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(mail); copy.textContent = U.contact.copied; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(mailEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = U.contact.selected; }
      setTimeout(() => { copy.textContent = U.contact.copy; }, 2200);
    });
    return h("div", { class: "app pad" },
      h("div", { class: "vcard" }, photo(84, ""),
        h("div", null, h("h2", null, P.name), h("div", { class: "meta" }, P.cardRole))),
      h("dl", { class: "kv" },
        h("dt", null, U.contact.email), h("dd", null, mailEl, " ", copy),
        C.links.profiles.map((p) => [h("dt", null, p.id.toUpperCase()), h("dd", null, ext(p.text, p.url))])),
      h("p", { class: "meta mt-20" }, U.contact.note));
  }

  /* cv.pdf is shown as a page viewer instead of an embedded PDF: CSP blocks frames/objects and many
     phones can't render PDFs inline. The generator ships the exact markup cv.pdf is printed from in
     <template id="tpl-cv">; here it is laid out onto A4 sheets the same way print does it. */
  function buildCV() {
    const V = U.cvApp;
    const src = document.importNode($("tpl-cv").content, true).firstElementChild;
    src.querySelector(".noprint")?.remove();
    const stack = h("div", { class: "stack" });
    const pages = h("div", { class: "pages" }, stack);
    const scroller = h("div", { class: "scroller", tabindex: "0", role: "document", "aria-label": V.label }, pages);
    const count = h("span", { class: "count", "aria-live": "polite" });
    const pct = h("span", { class: "pct" });
    const tool = (ico, label, fn) => h("button", { type: "button", "aria-label": label, title: label, on: { click: fn } }, icon(ico));
    const STEPS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
    let zoom = 1, fitMode = true, sheets = [];

    // Leaves are kept whole; these containers may continue on the next sheet (as a shallow copy).
    const SPLIT = new Set(["SECTION", "UL", "OL", "DL"]);
    function leaves(node, path, list) {
      for (const kid of node.children) {
        if (SPLIT.has(kid.tagName)) leaves(kid, [...path, kid], list);
        else list.push({ el: kid, path });
      }
      return list;
    }
    function paginate() {
      const all = leaves(src, [], []);
      const groups = [];   // a heading or skill name never ends a sheet on its own
      for (let i = 0; i < all.length; i++) groups.push(/^(H2|DT)$/.test(all[i].el.tagName) && all[i + 1] ? [all[i], all[++i]] : [all[i]]);
      let sheet, copies, limit, used;
      const newSheet = () => {
        sheet = h("div", { class: "cv sheet" }); stack.append(sheet); copies = new Map(); used = false;
        limit = sheet.getBoundingClientRect().top + sheet.clientHeight - parseFloat(getComputedStyle(sheet).paddingBottom);
      };
      const container = (path) => path.reduce((parent, node) => {
        if (!copies.has(node)) { const c = node.cloneNode(false); parent.append(c); copies.set(node, c); }
        return copies.get(node);
      }, sheet);
      const put = (group) => group.map(({ el, path }) => { const c = el.cloneNode(true); container(path).append(c); return c; });
      stack.replaceChildren(); newSheet();
      for (const group of groups) {
        const placed = put(group);
        const overflow = placed.some((c) => c.getBoundingClientRect().bottom > limit + 0.5);
        if (overflow && used) {
          placed.forEach((c) => c.remove());
          for (const [node, c] of [...copies].reverse()) if (!c.childElementCount) { c.remove(); copies.delete(node); }
          newSheet(); put(group);
        }
        used = true;
      }
      sheets = [...stack.children];
    }

    function setZoom(z, fit) {
      fitMode = !!fit;
      const pos = scroller.scrollTop / Math.max(1, scroller.scrollHeight);
      zoom = Math.round(Math.min(2, Math.max(0.25, z)) * 100) / 100;
      stack.style.zoom = zoom;
      pct.textContent = Math.round(zoom * 100) + "%";
      scroller.scrollTop = pos * scroller.scrollHeight;
      updateCount();
    }
    const fitZoom = () => (scroller.clientWidth - 2 * parseFloat(getComputedStyle(pages).paddingLeft)) / (sheets[0] ? sheets[0].offsetWidth : 794);
    function updateCount() {
      const mark = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.4;
      let n = 1; sheets.forEach((s, i) => { if (s.getBoundingClientRect().top <= mark) n = i + 1; });
      count.textContent = fmt(V.page, { n, total: sheets.length });
    }
    scroller.addEventListener("scroll", updateCount, { passive: true });

    const start = () => {
      if (!scroller.isConnected || !scroller.clientWidth) { requestAnimationFrame(start); return; }
      stack.style.zoom = 1; paginate();
      setZoom(Math.min(1, fitZoom()), true);
      new ResizeObserver(() => { if (fitMode && scroller.clientWidth) setZoom(Math.min(1, fitZoom()), true); }).observe(scroller);
    };
    requestAnimationFrame(start);

    return h("div", { class: "pdfv" }, scroller,
      h("a", { class: "btn primary dl", href: "/cv.pdf", download: "Raihan-Rahman-CV.pdf" }, icon("dl"), V.download),
      h("div", { class: "tools", role: "toolbar", "aria-label": V.toolbar },
        count, h("span", { class: "sep", "aria-hidden": "true" }),
        tool("min", V.zoomOut, () => setZoom([...STEPS].reverse().find((s) => s < zoom - 0.001) ?? STEPS[0])),
        pct,
        tool("plus", V.zoomIn, () => setZoom(STEPS.find((s) => s > zoom + 0.001) ?? STEPS[STEPS.length - 1])),
        tool("fit", V.fit, () => setZoom(fitZoom(), true))));
  }

  function buildScan() {
    const S = U.scan;
    const fill = h("i");
    const tbody = h("tbody");
    const status = h("p", { class: "meta" }, S.starting);
    const skills = h("div", { class: "skills", hidden: true },
      h("p", { class: "lbl-sm" }, S.skills),
      C.skills.map((g) => h("div", null, h("div", { class: "p grp" }, g.group), h("div", { class: "row" }, g.items.map((x) => h("span", { class: "chip" }, x))))));
    const rescan = h("button", { type: "button", class: "btn", on: { click: () => run() } }, S.rescan);
    let timer;
    function run() {
      clearInterval(timer); tbody.replaceChildren(); skills.hidden = true; fill.style.width = "0%";
      status.textContent = S.scanning;
      let i = 0;
      const step = () => {
        const { port, service, note } = C.ports[i];
        tbody.append(h("tr", null, h("td", null, port), h("td", { class: "open" }, S.open), h("td", null, service), h("td", { class: "dim" }, note)));
        i++; fill.style.width = (i / C.ports.length * 100) + "%";
        if (i >= C.ports.length) { clearInterval(timer); status.textContent = fmt(S.done, { n: C.ports.length }); skills.hidden = false; }
      };
      if (reduceMotion) { while (i < C.ports.length) step(); } else timer = setInterval(step, 160);
    }
    setTimeout(run, 60);
    return h("div", { class: "app pad scan" },
      h("div", { class: "row spread" }, h("h2", null, S.heading), rescan),
      status, h("div", { class: "bar", role: "presentation" }, fill),
      h("div", { class: "tbl" }, h("table", null, h("thead", null, h("tr", null, h("th", null, S.port), h("th", null, S.state), h("th", null, S.service), h("th", null, S.notes))), tbody)),
      skills);
  }

  /* =====================================================================
     WINDOW MANAGER
     ===================================================================== */
  const desk = $("desk"), taskbar = $("taskbar");
  const wins = new Map();
  let z = 10, cascade = 0;

  function openApp(id) {
    const a = APPS[id]; if (!a) return null;
    let w = wins.get(id);
    if (!w) w = createWin(id, a);
    w.el.classList.remove("min");
    w.task.classList.remove("min");
    focusWin(id);
    updateWall();
    return w;
  }

  function createWin(id, a) {
    const body = h("div", { class: "wbody" });
    const el = h("section", { class: "win", role: "dialog", "aria-label": a.label, tabindex: "-1" },
      h("div", { class: "wbar" },
        h("span", { class: "wi" }, icon(a.ico)), h("span", { class: "wt" }, a.title),
        h("div", { class: "wbtns" },
          h("button", { type: "button", class: "back", "aria-label": U.win.backLabel, on: { click: () => closeWin(id) } }, icon("back"), U.win.back),
          h("button", { type: "button", class: "min", "aria-label": U.win.min, on: { click: () => minWin(id) } }, icon("min")),
          h("button", { type: "button", class: "max", "aria-label": U.win.max, on: { click: () => toggleMax(id) } }, icon("max")),
          h("button", { type: "button", class: "close", "aria-label": U.win.close, on: { click: () => closeWin(id) } }, icon("x")))),
      body);
    body.append(id === "terminal" ? TERM.el : a.build());
    const dw = desk.clientWidth, dh = desk.clientHeight;
    const w = Math.min(a.w, dw - 32), hgt = Math.min(a.h, dh - 32);
    const x = Math.max(8, Math.min(dw - w - 8, 140 + cascade * 30)), y = Math.max(8, Math.min(dh - hgt - 8, 24 + cascade * 26));
    cascade = (cascade + 1) % 6;
    Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: hgt + "px" });
    if (tablet.matches) el.classList.add("max");
    desk.append(el);
    const task = h("button", { type: "button", class: "task", on: { click: () => taskClick(id) } }, icon(a.ico), a.label);
    taskbar.append(task);
    el.addEventListener("pointerdown", () => focusWin(id), true);
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && id !== "terminal") closeWin(id); });
    const bar = el.querySelector(".wbar");
    bar.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toggleMax(id); });
    makeDraggable(el, bar);
    const rec = { el, task };
    wins.set(id, rec);
    return rec;
  }

  function focusWin(id) {
    wins.forEach((w, k) => { w.el.classList.toggle("focused", k === id); w.task.classList.toggle("active", k === id && !w.el.classList.contains("min")); });
    const w = wins.get(id); if (!w) return;
    w.el.style.zIndex = ++z;
    if (id === "terminal") { if (finePointer) TERM.focus(); }
    else if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true });
  }
  function minWin(id) { const w = wins.get(id); if (!w) return; w.el.classList.add("min"); w.task.classList.add("min"); w.task.classList.remove("active"); updateWall(); }
  function toggleMax(id) { const w = wins.get(id); if (w) { w.el.classList.toggle("max"); updateWall(); } }
  function closeWin(id) {
    const w = wins.get(id); if (!w) return;
    w.el.remove(); w.task.remove(); wins.delete(id); updateWall();
    const icn = iconsNav.querySelector(`.icon[data-app="${id}"]`); if (icn && !phone.matches) icn.focus({ preventScroll: true });
  }
  function taskClick(id) {
    const w = wins.get(id);
    if (w.el.classList.contains("min")) { w.el.classList.remove("min"); w.task.classList.remove("min"); focusWin(id); }
    else if (w.el.classList.contains("focused")) minWin(id);
    else focusWin(id);
    updateWall();
  }

  function makeDraggable(el, handle) {
    let sx, sy, ox, oy, dragging = false;
    handle.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button") || el.classList.contains("max") || phone.matches) return;
      dragging = true; el.classList.add("dragging");
      sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const maxX = desk.clientWidth - 80, maxY = desk.clientHeight - 38;
      el.style.left = Math.max(80 - el.offsetWidth, Math.min(maxX, ox + e.clientX - sx)) + "px";
      el.style.top = Math.max(0, Math.min(maxY, oy + e.clientY - sy)) + "px";
    });
    const end = () => { dragging = false; el.classList.remove("dragging"); };
    handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
  }

  /* ---------- desktop icons ---------- */
  const ORDER = ["terminal", "about", "experience", "projects", "certs", "writing", "portscan", "contact", "cv"];
  const iconsNav = $("icons");
  ORDER.forEach((id) => iconsNav.append(h("button", { type: "button", class: "icon", "data-app": id, on: { click: () => openApp(id) } },
    h("span", { class: "glyph" }, icon(APPS[id].ico)), h("span", { class: "lbl" }, APPS[id].label))));

  /* ---------- top bar: clock + brand menu; desktop context menu ---------- */
  const clock = $("clock");
  const tick = () => { try { clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date()) + " WIB"; } catch (e) { /* no Intl tz */ } };
  tick(); setInterval(tick, 20000);

  let menuEl = null;
  function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; $("brand").setAttribute("aria-expanded", "false"); } }
  function showMenu(x, y) {
    closeMenu();
    const cur = document.body.dataset.term || "nightshift";
    menuEl = h("div", { class: "menu", role: "menu" },
      h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); openApp("terminal"); } } }, icon("term"), U.menu.terminal),
      h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); openApp("about"); } } }, icon("file"), U.menu.about),
      h("hr"), h("div", { class: "sub" }, U.menu.theme),
      Object.keys(THEMES).map((t) => h("button", { type: "button", role: "menuitemradio", "aria-checked": String(t === cur), class: t === cur ? "on" : null, on: { click: () => { closeMenu(); setTheme(t); } } }, t)),
      h("hr"), h("div", { class: "sub" }, U.menu.lang),
      h("button", { type: "button", role: "menuitemradio", "aria-checked": "true", class: "on", lang: C.lang, on: { click: closeMenu } }, U.menu.langSelf),
      h("button", { type: "button", role: "menuitemradio", "aria-checked": "false", lang: C.alt.lang, on: { click: () => { closeMenu(); location.assign(C.alt.path); } } }, C.alt.name),
      h("hr"),
      h("button", { type: "button", role: "menuitem", on: { click: () => { closeMenu(); restart(); } } }, U.menu.restart));
    document.body.append(menuEl);
    const r = menuEl.getBoundingClientRect();
    menuEl.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + "px";
    menuEl.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y)) + "px";
    menuEl.querySelector("button").focus();
  }
  $("brand").addEventListener("click", (e) => { e.stopPropagation(); if (menuEl) return closeMenu(); const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 4); $("brand").setAttribute("aria-expanded", "true"); });
  desk.addEventListener("contextmenu", (e) => { if (e.target.closest(".win")) return; e.preventDefault(); showMenu(e.clientX, e.clientY); });
  document.addEventListener("pointerdown", (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest("#brand")) closeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  /* ---------- theme ---------- */
  function setTheme(name) {
    if (name === "nightshift") delete document.body.dataset.term; else document.body.dataset.term = name;
    try { localStorage.setItem("term-theme", name); } catch (e) { /* storage unavailable */ }
    readWallColors();
  }
  try { const t = localStorage.getItem("term-theme"); if (t && own(THEMES, t)) { if (t !== "nightshift") document.body.dataset.term = t; } } catch (e) { /* ignore */ }

  /* =====================================================================
     WALLPAPER — a slow network of nodes; paused when hidden or covered
     ===================================================================== */
  const cv = $("wall"), ctx = cv.getContext("2d");
  let nodes = [], W = 0, H = 0, dpr = 1, wallColors = {}, running = false, last = 0;
  function readWallColors() { const cs = getComputedStyle(document.body); wallColors = { line: cs.getPropertyValue("--border").trim(), node: cs.getPropertyValue("--path").trim(), hot: cs.getPropertyValue("--user").trim() }; drawWall(); }
  function sizeWall() {
    dpr = Math.min(2, devicePixelRatio || 1); W = desk.clientWidth; H = desk.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(48, Math.max(18, (W * H) / 26000)));
    nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18, hot: Math.random() < .08 }));
    drawWall();
  }
  function drawWall() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const R = 150;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < R) { ctx.globalAlpha = (1 - d / R) * .55; ctx.strokeStyle = wallColors.line; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (const p of nodes) { ctx.globalAlpha = p.hot ? .9 : .5; ctx.fillStyle = p.hot ? wallColors.hot : wallColors.node; ctx.beginPath(); ctx.arc(p.x, p.y, p.hot ? 2.6 : 1.6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function loop(t) {
    if (!running) return;
    if (t - last > 33) {          // ~30 fps is plenty for a drifting wallpaper
      last = t;
      for (const p of nodes) { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
      drawWall();
    }
    requestAnimationFrame(loop);
  }
  function updateWall() {
    let covered = false;
    wins.forEach((w) => { if (!w.el.classList.contains("min") && (w.el.classList.contains("max") || phone.matches)) covered = true; });
    const should = !reduceMotion && !document.hidden && !covered;
    if (should && !running) { running = true; requestAnimationFrame(loop); }
    else if (!should) running = false;
  }
  document.addEventListener("visibilitychange", updateWall);
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { sizeWall(); updateWall(); }, 150); });

  /* =====================================================================
     TERMINAL APP
     ===================================================================== */
  const TERM = (() => {
    const el = document.importNode($("tpl-term").content, true).firstElementChild;
    const q = (sel) => el.querySelector(sel);
    const out = q("#out"), bootEl = q("#bootout"), screen = q("#screen"), input = q("#cmd"), form = q("#form");

    const s = (t, c) => ({ t, c });
    const a = (t, href) => ({ t, href });
    const k = (t, run) => ({ t, run: run || t });
    const ln = (...segs) => ({ segs: segs.map((x) => (typeof x === "string" ? { t: x } : x)) });
    const lc = (cls, ...segs) => Object.assign(ln(...segs), { cls });
    const gap = () => ln();
    const pad = (str, n) => str + " ".repeat(Math.max(1, n - str.length));
    const certLine = (c) => [ln(s("● ", "ok"), s(c.name, "b")),
      ln("  ", s(`${c.issuer} · ${c.date}`, "dim"), "  ", c.verify ? a(T.certVerify, c.verify) : s(fmt(T.certId, { id: c.credentialId }), "dim"))];
    const github = profile("github"), medium = profile("medium");

    const BANNER = [
      "██████╗  █████╗ ██╗██╗  ██╗ █████╗ ███╗   ██╗",
      "██╔══██╗██╔══██╗██║██║  ██║██╔══██╗████╗  ██║",
      "██████╔╝███████║██║███████║███████║██╔██╗ ██║",
      "██╔══██╗██╔══██║██║██╔══██║██╔══██║██║╚██╗██║",
      "██║  ██║██║  ██║██║██║  ██║██║  ██║██║ ╚████║",
      "╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝",
      "",
      "██████╗  █████╗ ██╗  ██╗███╗   ███╗ █████╗ ███╗   ██╗",
      "██╔══██╗██╔══██╗██║  ██║████╗ ████║██╔══██╗████╗  ██║",
      "██████╔╝███████║███████║██╔████╔██║███████║██╔██╗ ██║",
      "██╔══██╗██╔══██║██╔══██║██║╚██╔╝██║██╔══██║██║╚██╗██║",
      "██║  ██║██║  ██║██║  ██║██║ ╚═╝ ██║██║  ██║██║ ╚████║",
      "╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝",
    ];
    const FILES = { "about.txt": "about", "experience.log": "experience", "projects/": "projects", "certs/": "certs",
      "skills.md": "skills", "writing/": "writing", "contact.vcf": "contact", "cv.pdf": "cv" };

    const COMMANDS = {
      help: () => [ln(s(T.helpTitle, "h")), gap(),
        ...T.help.map((r) => ln(k(r.cmd, r.run), " ".repeat(Math.max(2, 18 - r.cmd.length)), s(r.desc, "dim"))),
        gap(), ln(s(T.helpKeys, "dim")),
        ln(s(T.helpHidden, "dim"))],
      about: () => [ln(s(P.name, "h"), s(" — " + P.role, "dim")), gap(), ...C.about.flatMap((p) => [ln(p), gap()]).slice(0, -1)],
      experience: () => C.experience.flatMap((e, i) => [
        ln(s(e.role, "b"), s(T.experienceAt + e.org, "p")), ln(s(`${e.when} · ${e.where}`, "dim")),
        ...e.points.map((p) => ln("  - " + p)), ...(i < C.experience.length - 1 ? [gap()] : [])]),
      education: () => [ln(s(E.school, "b"), " — " + E.degree), ln(s(E.when + " · " + P.city, "dim"))],
      projects: () => [...C.projects.flatMap((p, i) => {
        const l = ln("    ");
        if (p.demo) l.segs.push(a(T.projectDemo, p.demo), { t: "  " });
        l.segs.push(a(T.projectSource, p.repo), { t: "  " }, k(`open ${p.id}`));
        return [ln(s(`[${i + 1}] `, "dim"), s(p.name, "h"), s(`  (${p.tag})`, "dim")), ln("    " + p.desc), ln(s("    " + p.more, "dim")),
          ln(s(T.projectStack, "dim"), p.stack.join(" · ").toLowerCase()), l, gap()];
      }), ln(s(T.projectsMore, "dim"), a(github.text + " ↗", github.url))],
      open: (args) => {
        const qy = (args[0] || "").toLowerCase();
        if (qy === "github") return openUrl(github.url, "GitHub");
        const p = C.projects.find((x, i) => x.id === qy || x.alias.includes(qy) || String(i + 1) === qy);
        if (!p) return [ln(s(fmt(T.openNone, { name: args[0] || "" }), "err"), T.openTry, k("open ioc-router"), T.openOr, k("open hackngo"), ".")];
        return openUrl(args.includes("--source") || !p.demo ? p.repo : p.demo, p.name);
      },
      certs: () => [ln(s(fmt(T.certsTitle, { n: C.certs.length }), "h")), gap(), ...C.certs.flatMap(certLine)],
      skills: () => C.skills.map((g) => ln(s(pad(g.group, 14), "p"), g.items.join(", "))),
      writing: () => [ln(s(T.writingTitle, "h")), gap(), ...C.articles.map((x, i) => ln(s(`${String(i + 1).padStart(2, "0")}  `, "dim"), a(x.title, x.url))),
        gap(), ln(s(T.writingAll, "dim"), a(medium.text + " ↗", medium.url))],
      contact: () => [ln(s(pad(T.contactEmail, 11), "p"), a(C.links.email, "mailto:" + C.links.email)),
        ...C.links.profiles.map((p) => ln(s(pad(p.id, 11), "p"), a(p.text, p.url))),
        gap(), ln(s(U.contact.note, "dim"))],
      cv: () => { setTimeout(() => openApp("cv"), 120); return [ln(s("→ ", "ok"), T.cvA, { ...a("cv.pdf", "/cv.pdf"), dl: "Raihan-Rahman-CV.pdf" }, s(T.cvB, "dim"))]; },
      gui: () => { setTimeout(() => minWin("terminal"), reduceMotion ? 0 : 450); return [ln(s("→ ", "ok"), T.gui)]; },
      start: (args) => {
        const id = (args[0] || "").toLowerCase().replace(/[/.].*$/, "");
        const map = { about: "about", experience: "experience", projects: "projects", certs: "certs", writing: "writing", portscan: "portscan", scanner: "portscan", contact: "contact", cv: "cv" };
        if (!own(map, id)) return [ln(T.startUsage, ...ARGS.start.flatMap((x) => [k(x, "start " + x), { t: " " }]))];
        setTimeout(() => openApp(map[id]), 120);
        return [ln(s("→ ", "ok"), fmt(T.starting, { label: APPS[map[id]].label }))];
      },
      lang: (args) => {
        const want = (args[0] || "").toLowerCase();
        if (want === C.alt.lang) {
          setTimeout(() => location.assign(C.alt.path), reduceMotion ? 0 : 700);
          return [ln(fmt(T.langSwitch, { name: C.alt.name }), a(C.alt.path, C.alt.path))];
        }
        if (want === C.lang) return [ln(s(T.langSame, "dim"), k("lang " + C.alt.lang))];
        return [ln(T.langUsage, k("lang en"), " | ", k("lang id"), s(T.langUsageNote, "dim"))];
      },
      theme: (args) => {
        const name = (args[0] || "").toLowerCase();
        if (!name) { const cur = document.body.dataset.term || "nightshift";
          return [ln(s(T.themesTitle, "h"), s(fmt(T.themesCurrent, { name: cur }), "dim")), gap(), ...Object.entries(THEMES).map(([n, d]) => ln(k(`theme ${n}`), " ".repeat(Math.max(2, 18 - n.length)), s(d, "dim")))]; }
        if (!own(THEMES, name)) return [ln(s(fmt(T.themeUnknown, { name: args[0] }), "err"), T.themeUnknownA, k("theme"), T.themeUnknownB)];
        setTheme(name); return [ln(s("✓ ", "ok"), fmt(T.themeSet, { name }))];
      },
      whoami: () => [ln("hacker"), ln(s(T.whoami, "dim"), k("about"))],
      pwd: () => [ln("/home/hacker/raihan")],
      ls: () => [ln(...Object.keys(FILES).flatMap((f) => [k(f, FILES[f]), { t: "  " }]))],
      cat: (args) => {
        const f = args[0];
        if (!f) return [ln(T.catUsageA, k("ls"), T.catUsageB)];
        if (f === "/etc/shadow" || f === "/etc/passwd") return [ln(s(fmt(T.catDenied, { file: f }), "err")), ln(s(T.catNice, "dim"))];
        const t = own(FILES, f) ? FILES[f] : own(FILES, f + "/") ? FILES[f + "/"] : null; if (!t) return [ln(s(fmt(T.catMissing, { file: f }), "err"))];
        const [c, ...r] = t.split(" "); return COMMANDS[c](r);
      },
      cd: () => [ln(s(T.cd, "dim"), k("ls"))],
      history: () => hist.length ? hist.map((x, i) => ln(s(String(i + 1).padStart(4) + "  ", "dim"), x)) : [ln(s(T.historyEmpty, "dim"))],
      clear: () => "CLEAR",
      sudo: () => [ln(s(T.sudo, "err")), ln(s(T.sudoNote, "dim"))],
      nmap: () => [ln(T.nmapStart), ln(T.nmapUp), gap(), ln(s("PORT       STATE  SERVICE", "b")),
        ...C.ports.map((x) => ln(pad(x.port, 11), s(pad("open", 7), "ok"), `${x.service} (${x.note})`)),
        gap(), ln(fmt(T.nmapDone, { n: C.ports.length })), ln(s(T.nmapGui, "dim"), k("start portscan"))],
      rm: () => [ln(s(T.rm, "err")), ln(s(T.rmNote, "dim"))],
      exit: () => [ln(T.exit, k("gui"), T.exitB)],
    };
    Object.assign(COMMANDS, { socials: COMMANDS.contact, email: COMMANDS.contact, certifications: COMMANDS.certs, resume: COMMANDS.cv, logout: COMMANDS.exit });
    const HIDDEN = new Set(["sudo", "nmap", "rm", "exit", "logout", "socials", "email", "certifications", "resume", "pwd", "cd"]);
    const ARGS = { open: ["ioc-router", "hackngo", "github"], theme: Object.keys(THEMES), lang: ["en", "id"], cat: Object.keys(FILES),
      start: ["about", "experience", "projects", "certs", "writing", "portscan", "contact", "cv"] };

    function openUrl(url, label) {
      let w = null; try { w = window.open(url, "_blank", "noopener"); } catch (e) { /* blocked */ }
      return [ln(s("→ ", "ok"), fmt(T.opening, { label }), a(url.replace(/^https?:\/\//, "") + " ↗", url)), ...(w ? [] : [ln(s(T.openBlocked, "dim"))])];
    }

    /* renderer */
    let busy = false, skip = false, current = Promise.resolve();
    const hist = []; let hIdx = 0;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    const stick = () => { screen.scrollTop = screen.scrollHeight; };
    function makeNode(seg) {
      let n;
      if (seg.href) { n = document.createElement("a"); n.href = seg.href; if (seg.dl) n.download = seg.dl; if (/^https?:/.test(seg.href)) { n.target = "_blank"; n.rel = "noopener noreferrer"; } }
      else if (seg.run) { n = document.createElement("button"); n.type = "button"; n.dataset.run = seg.run; }
      else n = document.createElement("span");
      if (seg.c) n.className = seg.c;
      return n;
    }
    async function print(lines, speed, target = out) {
      for (const line of lines) {
        const div = document.createElement("div"); div.className = "ln" + (line.cls ? " " + line.cls : ""); target.appendChild(div);
        const parts = line.segs.map((seg) => { const n = makeNode(seg); div.appendChild(n); return [n, seg.t]; });
        if (reduceMotion || skip || !speed || document.hidden) { parts.forEach(([n, t]) => { n.textContent = t; }); continue; }
        for (const [n, t] of parts) for (let i = 0; i < t.length;) {
          if (skip) { n.textContent = t; break; }
          i = Math.min(t.length, i + speed); n.textContent = t.slice(0, i); stick(); await frame();
        }
      }
      stick();
    }
    function echo(cmd) {
      out.append(h("div", { class: "ln" }, h("span", { class: "u" }, "hacker@raihanrahman"), ":", h("span", { class: "p" }, "~"), "$ ", cmd));
    }
    async function run(raw) {
      const line = raw.trim(); echo(line);
      if (!line) { stick(); return; }
      if (hist[hist.length - 1] !== line) hist.push(line);
      hIdx = hist.length;
      const [name, ...args] = line.split(/\s+/);
      const fn = own(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;
      const res = fn ? fn(args) : [ln(s(fmt(T.notFound, { name }), "err"), T.notFoundA, k("help"), T.notFoundB)];
      if (res === "CLEAR") { out.replaceChildren(); return; }
      res.push(gap());
      busy = true; skip = false;
      await print(res, 9);
      busy = false; skip = false;
      live.textContent = res.map((l) => l.segs.map((x) => x.t).join("")).join("\n");
    }
    const enqueue = (cmd) => { if (busy) skip = true; current = current.then(() => run(cmd)); return current; };

    form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; enqueue(v); });
    input.addEventListener("keydown", (e) => {
      const key = e.key.toLowerCase();
      if (e.key === "ArrowUp") { if (hIdx > 0) input.value = hist[--hIdx]; e.preventDefault(); }
      else if (e.key === "ArrowDown") { if (hIdx < hist.length - 1) input.value = hist[++hIdx]; else { hIdx = hist.length; input.value = ""; } e.preventDefault(); }
      else if (e.key === "Tab" || (e.ctrlKey && key === "i")) { e.preventDefault(); complete(); }
      else if (e.ctrlKey && key === "l") { e.preventDefault(); out.replaceChildren(); }
      else if (e.ctrlKey && key === "c" && !getSelection().toString()) { e.preventDefault(); if (busy) skip = true; else { echo(input.value + "^C"); input.value = ""; stick(); } }
    });
    function complete() {
      const v = input.value.replace(/^\s+/, ""), parts = v.split(/\s+/);
      const prefix = parts[parts.length - 1].toLowerCase();
      let pool, head = "";
      if (parts.length <= 1) pool = Object.keys(COMMANDS).filter((n) => !HIDDEN.has(n));
      else { const cmd = parts[0].toLowerCase(); pool = own(ARGS, cmd) ? ARGS[cmd] : []; head = parts.slice(0, -1).join(" ") + " "; }
      const hits = pool.filter((x) => x.startsWith(prefix));
      if (hits.length === 1) input.value = head + hits[0] + (parts.length <= 1 && own(ARGS, hits[0]) ? " " : "");
      else if (hits.length > 1) {
        let common = hits[0]; hits.forEach((x) => { while (!x.startsWith(common)) common = common.slice(0, -1); });
        if (common.length > prefix.length) input.value = head + common;
        else { echo(input.value); print([ln(s(hits.join("  "), "dim"))], 0); }
      }
      stick();
    }

    el.addEventListener("keydown", (e) => { if (busy && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) skip = true; });
    screen.addEventListener("pointerdown", () => { if (busy) skip = true; });
    const tabBtn = el.querySelector('[data-act="tab"]');
    tabBtn.addEventListener("pointerdown", (e) => e.preventDefault()); // keep the phone keyboard open
    tabBtn.addEventListener("click", () => { complete(); if (finePointer) input.focus({ preventScroll: true }); });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-run]");
      if (b) { enqueue(b.dataset.run); if (finePointer) input.focus({ preventScroll: true }); return; }
      if (finePointer && e.target.closest(".screen") && !e.target.closest("a") && getSelection().isCollapsed) input.focus({ preventScroll: true });
    });

    async function boot() {
      busy = true;
      await print(BANNER.map((b) => lc("banner", b)), 18, bootEl);
      await print([gap(), ln(s(P.name, "b"), " · " + P.role), gap(),
        ln(s(T.welcome, "b"), T.welcomeA, k("help"), T.welcomeB),
        ln(s(T.guiA, "dim"), k("gui"), s(T.guiB, "dim")), gap()], 7, bootEl);
      busy = false; skip = false;
    }
    return { el, focus: () => input.focus({ preventScroll: true }), start: () => { current = boot(); } };
  })();

  /* =====================================================================
     BOOT SEQUENCE (POST → login → desktop with terminal maximised)
     ===================================================================== */
  const bootScr = $("boot"), bootLog = $("bootlog");
  let bootSkip = false, booting = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, bootSkip ? 0 : ms));
  async function bootSequence() {
    booting = true; bootSkip = reduceMotion; bootScr.classList.remove("out"); bootLog.replaceChildren();
    for (const line of U.boot) {
      const t = fmt(line.t, { n: C.certs.length });
      bootLog.append(h("div", { class: line.tag === "warn" ? "w" : null }, t, line.tag === "ok" ? h("span", { class: "ok" }, "[ OK ]") : null));
      await sleep(t ? 110 : 60);
    }
    await sleep(260);
    bootScr.classList.add("out"); booting = false;
    setTimeout(() => bootScr.setAttribute("hidden", ""), reduceMotion ? 0 : 360);
  }
  const skipBoot = () => { if (booting) bootSkip = true; };
  addEventListener("keydown", skipBoot); bootScr.addEventListener("pointerdown", skipBoot);

  async function restart() {
    wins.forEach((_, id) => closeWin(id));
    bootScr.removeAttribute("hidden");
    await bootSequence();
    launchTerminal();
  }
  function launchTerminal() {
    const w = openApp("terminal"); w.el.classList.add("max"); updateWall();
  }

  /* ---------- go ---------- */
  readWallColors(); sizeWall();
  let seen = false; try { seen = sessionStorage.getItem("raihanos-booted") === "1"; sessionStorage.setItem("raihanos-booted", "1"); } catch (e) { /* ignore */ }
  (seen ? Promise.resolve(bootScr.setAttribute("hidden", "")) : bootSequence()).then(() => { launchTerminal(); TERM.start(); });
})();
