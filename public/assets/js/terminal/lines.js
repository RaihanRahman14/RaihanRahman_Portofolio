/* terminal/lines — the output model. A line is { segs: [segment…], cls? }; a segment is
   { t: text, c?: css class } plus either href (a link, dl = download name) or run (a clickable
   command). Commands return arrays of lines; terminal/output renders them as text only. */
(() => {
  "use strict";
  const OS = (window.RaihanOS = window.RaihanOS || {});
  OS.term = OS.term || {};

  /** Styled text segment. */
  const s = (t, c) => ({ t, c });
  /** Link segment. */
  const a = (t, href) => ({ t, href });
  /** Clickable command segment (runs `run`, defaults to its own text). */
  const k = (t, run) => ({ t, run: run || t });
  /** A line from segments; plain strings become unstyled segments. */
  const ln = (...segs) => ({ segs: segs.map((x) => (typeof x === "string" ? { t: x } : x)) });
  /** A line with a CSS class. */
  const lc = (cls, ...segs) => Object.assign(ln(...segs), { cls });
  /** An empty line. */
  const gap = () => ln();
  /** Pad to a column width (always at least one space). */
  const pad = (str, n) => str + " ".repeat(Math.max(1, n - str.length));

  OS.term.lines = Object.freeze({ s, a, k, ln, lc, gap, pad });
})();
