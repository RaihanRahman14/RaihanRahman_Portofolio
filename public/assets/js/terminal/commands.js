/* terminal/commands — the whitelist of terminal commands. Each command takes the argument list
   and returns lines to print (or "CLEAR"). User input is only ever matched against these names
   with own-property checks and printed back as text. */
(() => {
  "use strict";
  const OS = window.RaihanOS;
  const { own, fmt } = OS.text;
  const { s, a, k, ln, gap, pad } = OS.term.lines;

  /** Fake file system for ls / cat, in `ls` order: file name → the command it prints. */
  const FILES = {
    "about.txt": "about", "experience.log": "experience", "projects/": "projects", "certs/": "certs",
    "skills.md": "skills", "writing/": "writing", "connections/": "connections", "contact.vcf": "contact",
    "cv.pdf": "cv",
  };
  /** Alternative command names → the command they run (hidden from Tab completion). */
  const ALIASES = { socials: "contact", email: "contact", certifications: "certs", resume: "cv", logout: "exit" };
  /** Commands that exist but are not offered by Tab completion. */
  const HIDDEN = new Set(["sudo", "nmap", "rm", "exit", "pwd", "cd", ...Object.keys(ALIASES)]);

  /** Delays (ms) that let the typed reply appear before something else happens. */
  const DELAY = { openApp: 120, gui: 450, lang: 700 };
  /** Column widths for aligned terminal output. */
  const COL = { help: 18, skills: 14, contact: 11, nmapPort: 11, nmapState: 7 };
  /** Pad a command name to the help column (always at least two spaces). */
  const toColumn = (name) => " ".repeat(Math.max(2, COL.help - name.length));

  /** `start <name>` lookup: every startable app id plus its registry aliases → app id. */
  function startTable(apps) {
    const table = {};
    for (const id of OS.startableApps(apps)) {
      table[id] = id;
      for (const alias of apps[id].aliases) table[alias] = id;
    }
    return table;
  }

  /**
   * @param {object} deps
   * @param {object} deps.content
   * @param {object} deps.env
   * @param {object} deps.theme     services/theme
   * @param {object} deps.apps      app registry (for labels)
   * @param {string[]} deps.history the engine's command history (read by `history`)
   * @param {(id: string) => void} deps.openApp
   * @param {(id: string) => void} deps.minWin
   * @returns {{COMMANDS: object, HIDDEN: Set<string>, ARGS: object}}
   */
  OS.term.createCommands = ({ content, env, theme, apps, history: hist, openApp, minWin }) => {
    const { C, U, T, P, E, profile, rich } = content;
    const { reduceMotion } = env;
    const THEMES = theme.THEMES;
    const certLine = (c) => [ln(s("● ", "ok"), s(c.name, "b")),
      ln("  ", s(`${c.issuer} · ${c.date}`, "dim"), "  ",
        c.verify ? a(T.certVerify, c.verify) : s(fmt(T.certId, { id: c.credentialId }), "dim"))];
    const github = profile("github"), medium = profile("medium");
    const START = startTable(apps);

    function openUrl(url, label) {
      let w = null; try { w = window.open(url, "_blank", "noopener"); } catch (e) { /* blocked */ }
      return [ln(s("→ ", "ok"), fmt(T.opening, { label }), a(url.replace(/^https?:\/\//, "") + " ↗", url)),
        ...(w ? [] : [ln(s(T.openBlocked, "dim"))])];
    }

    const COMMANDS = {
      help: () => [ln(s(T.helpTitle, "h")), gap(),
        ...T.help.map((r) => ln(k(r.cmd, r.run), toColumn(r.cmd), s(r.desc, "dim"))),
        gap(), ln(s(T.helpKeys, "dim")),
        ln(s(T.helpHidden, "dim"))],
      about: () => {
        const paragraphs = C.about.map((para) => ln(...rich(para, (part) => a(part.text, part.url))));
        // one empty line between paragraphs, none after the last
        return [ln(s(P.name, "h"), s(" — " + P.role, "dim")), gap(),
          ...paragraphs.flatMap((l) => [l, gap()]).slice(0, -1)];
      },
      experience: () => C.experience.flatMap((e, i) => [
        ln(s(e.role, "b"), s(T.experienceAt + e.org, "p")), ln(s(`${e.when} · ${e.where}`, "dim")),
        ...e.points.map((p) => ln("  - " + p)), ...(i < C.experience.length - 1 ? [gap()] : [])]),
      education: () => [ln(s(E.school, "b"), " — " + E.degree), ln(s(E.when + " · " + P.city, "dim"))],
      projects: () => [...C.projects.flatMap((p, i) => {
        const l = ln("    ");
        if (p.demo) l.segs.push(a(T.projectDemo, p.demo), { t: "  " });
        l.segs.push(a(T.projectSource, p.repo), { t: "  " }, k(`open ${p.id}`));
        return [
          ln(s(`[${i + 1}] `, "dim"), s(p.name, "h"), s(`  (${p.tag})`, "dim")),
          ln("    " + p.desc),
          ln(s("    " + p.more, "dim")),
          ln(s(T.projectStack, "dim"), p.stack.join(" · ").toLowerCase()),
          l, gap()];
      }), ln(s(T.projectsMore, "dim"), a(github.text + " ↗", github.url))],
      open: (args) => {
        const qy = (args[0] || "").toLowerCase();
        if (qy === "github") return openUrl(github.url, "GitHub");
        const p = C.projects.find((x, i) => x.id === qy || x.alias.includes(qy) || String(i + 1) === qy);
        if (!p)
          return [ln(s(fmt(T.openNone, { name: args[0] || "" }), "err"),
            T.openTry, k("open ioc-router"), T.openOr, k("open hackngo"), ".")];
        return openUrl(args.includes("--source") || !p.demo ? p.repo : p.demo, p.name);
      },
      certs: () => [ln(s(fmt(T.certsTitle, { n: C.certs.length }), "h")), gap(), ...C.certs.flatMap(certLine)],
      skills: () => C.skills.map((g) => ln(s(pad(g.group, COL.skills), "p"), g.items.join(", "))),
      writing: () => [ln(s(T.writingTitle, "h")), gap(),
        ...C.articles.map((x, i) => ln(s(`${String(i + 1).padStart(2, "0")}  `, "dim"), a(x.title, x.url))),
        gap(), ln(s(T.writingAll, "dim"), a(medium.text + " ↗", medium.url))],
      connections: () => [ln(s(T.connectionsTitle, "h")),
        ...C.connections.flatMap((g) => [gap(), ln(s(g.label, "p")),
          ...g.people.flatMap((p) => [
            ln("  ", a(p.name + " ↗", p.url)),
            ln("  ", s(p.role + U.connections.at, "dim"), a(p.org, p.orgUrl)),
            ln("  ", s(p.note, "dim"))])])],
      contact: () => [ln(s(pad(T.contactEmail, COL.contact), "p"), a(C.links.email, "mailto:" + C.links.email)),
        ...C.links.profiles.map((p) => ln(s(pad(p.id, COL.contact), "p"), a(p.text, p.url))),
        gap(), ln(s(U.contact.note, "dim"))],
      cv: () => {
        setTimeout(() => openApp("cv"), DELAY.openApp);
        return [ln(s("→ ", "ok"), T.cvA,
          { ...a("cv.pdf", OS.config.cvUrl), dl: OS.config.cvDownloadName }, s(T.cvB, "dim"))];
      },
      gui: () => {
        setTimeout(() => minWin("terminal"), reduceMotion ? 0 : DELAY.gui);
        return [ln(s("→ ", "ok"), T.gui)];
      },
      start: (args) => {
        const id = (args[0] || "").toLowerCase().replace(/[/.].*$/, "");
        if (!own(START, id)) return [ln(T.startUsage, ...ARGS.start.flatMap((x) => [k(x, "start " + x), { t: " " }]))];
        setTimeout(() => openApp(START[id]), DELAY.openApp);
        return [ln(s("→ ", "ok"), fmt(T.starting, { label: apps[START[id]].label }))];
      },
      lang: (args) => {
        const want = (args[0] || "").toLowerCase();
        if (want === C.alt.lang) {
          setTimeout(() => location.assign(C.alt.path), reduceMotion ? 0 : DELAY.lang);
          return [ln(fmt(T.langSwitch, { name: C.alt.name }), a(C.alt.path, C.alt.path))];
        }
        if (want === C.lang) return [ln(s(T.langSame, "dim"), k("lang " + C.alt.lang))];
        return [ln(T.langUsage, k("lang en"), " | ", k("lang id"), s(T.langUsageNote, "dim"))];
      },
      theme: (args) => {
        const name = (args[0] || "").toLowerCase();
        if (!name) {
          const cur = theme.current();
          return [ln(s(T.themesTitle, "h"), s(fmt(T.themesCurrent, { name: cur }), "dim")), gap(),
            ...Object.entries(THEMES).map(([n, d]) => ln(k(`theme ${n}`), toColumn(n), s(d, "dim")))];
        }
        if (!theme.has(name))
          return [ln(s(fmt(T.themeUnknown, { name: args[0] }), "err"), T.themeUnknownA, k("theme"), T.themeUnknownB)];
        theme.set(name); return [ln(s("✓ ", "ok"), fmt(T.themeSet, { name }))];
      },
      whoami: () => [ln("hacker"), ln(s(T.whoami, "dim"), k("about"))],
      pwd: () => [ln("/home/hacker/raihan")],
      ls: () => [ln(...Object.keys(FILES).flatMap((f) => [k(f, FILES[f]), { t: "  " }]))],
      cat: (args) => {
        const f = args[0];
        if (!f) return [ln(T.catUsageA, k("ls"), T.catUsageB)];
        if (f === "/etc/shadow" || f === "/etc/passwd")
          return [ln(s(fmt(T.catDenied, { file: f }), "err")), ln(s(T.catNice, "dim"))];
        // "projects" works as well as "projects/"
        const t = own(FILES, f) ? FILES[f] : own(FILES, f + "/") ? FILES[f + "/"] : null;
        if (!t) return [ln(s(fmt(T.catMissing, { file: f }), "err"))];
        const [c, ...r] = t.split(" "); return COMMANDS[c](r);
      },
      cd: () => [ln(s(T.cd, "dim"), k("ls"))],
      history: () => hist.length
        ? hist.map((x, i) => ln(s(String(i + 1).padStart(4) + "  ", "dim"), x))
        : [ln(s(T.historyEmpty, "dim"))],
      clear: () => "CLEAR",
      // easter eggs (hidden from help and tab completion)
      sudo: () => [ln(s(T.sudo, "err")), ln(s(T.sudoNote, "dim"))],
      nmap: () => [ln(T.nmapStart), ln(T.nmapUp), gap(), ln(s("PORT       STATE  SERVICE", "b")),
        ...C.ports.map((x) =>
          ln(pad(x.port, COL.nmapPort), s(pad("open", COL.nmapState), "ok"), `${x.service} (${x.note})`)),
        gap(), ln(fmt(T.nmapDone, { n: C.ports.length })), ln(s(T.nmapGui, "dim"), k("start portscan"))],
      rm: () => [ln(s(T.rm, "err")), ln(s(T.rmNote, "dim"))],
      exit: () => [ln(T.exit, k("gui"), T.exitB)],
    };
    for (const [alias, target] of Object.entries(ALIASES)) COMMANDS[alias] = COMMANDS[target];

    /** Tab-completion candidates for each command's argument. */
    const ARGS = {
      open: [...C.projects.map((p) => p.id), "github"],
      theme: Object.keys(THEMES),
      lang: ["en", "id"],
      cat: Object.keys(FILES),
      start: OS.startableApps(apps),
    };

    return Object.freeze({ COMMANDS, HIDDEN, ARGS });
  };
})();
