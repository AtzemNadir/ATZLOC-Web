// Pre-renders the roadmap and devlog from development.json into static HTML, so the content is
// crawlable without JavaScript. Mirrors renderDevelopment() in app.js: the client re-renders the
// same markup after loading development.json, so both must stay in step (tests compare them).
// Used by tools/build_hu.mjs for index.html (en) and hu/index.html (hu).
import { PAGES } from "./pages.mjs";
import { excerpt } from "./render_devlog.mjs";

const STATUSES = ["planned", "in_progress", "implemented", "verified", "available"];
const isDate = v => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const pick = (o, l) => (o && typeof o === "object" && typeof o[l] === "string" && o[l].trim() ? o[l] : null);
const bilingual = o => Boolean(pick(o, "en") && pick(o, "hu"));
const validId = v => typeof v === "string" && /^[a-z0-9][a-z0-9-]{1,63}$/.test(v);
const validRoadmapItem = i => Boolean(i && validId(i.id) && STATUSES.includes(i.status) && bilingual(i.title) && bilingual(i.description)
  && (!(i.status === "verified" || i.status === "available") || bilingual(i.evidence)));
const validDevlogEntry = e => Boolean(e && validId(e.id) && isDate(e.date) && bilingual(e.title) && bilingual(e.body));
function uniqueValid(items, valid, ids) {
  return (Array.isArray(items) ? items : []).filter(i => { if (!valid(i) || ids.has(i.id)) return false; ids.add(i.id); return true; });
}
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtDate = (v, lang) => new Intl.DateTimeFormat(lang === "hu" ? "hu-HU" : "en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(v + "T00:00:00Z"));
function safeLink(link, lang) {
  const label = pick(link && link.label, lang), raw = link && link.url;
  if (typeof raw !== "string" || !raw.startsWith("https://") || !label) return "";
  let url; try { url = new URL(raw); } catch { return ""; }
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return "";
  return `<a class="text-link" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

// Inner HTML of the element with id="<id>" (tag-balanced) replaced by `inner`.
function setInner(html, id, inner) {
  const open = new RegExp(`<([a-z0-9]+)\\b[^>]*\\sid="${id}"[^>]*>`).exec(html);
  if (!open) throw new Error(`#${id} not found`);
  const tag = open[1], start = open.index + open[0].length, tagRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g");
  tagRe.lastIndex = start;
  let depth = 1, end = -1;
  for (let t; (t = tagRe.exec(html)); ) { if (t[1]) { if (--depth === 0) { end = t.index; break; } } else depth++; }
  if (end < 0) throw new Error(`#${id} not closed`);
  return html.slice(0, start) + inner + html.slice(end);
}
// Sets or removes the boolean `hidden` attribute on the opening tag of #id.
function setHidden(html, id, hidden) {
  const re = new RegExp(`(<[a-z0-9]+\\b[^>]*\\sid="${id}")((?:\\s[^>]*?)?)(\\s?>)`);
  if (!re.test(html)) throw new Error(`#${id} not found`);
  return html.replace(re, (_, a, rest, close) => a + rest.replace(/\shidden\b/, "") + (hidden ? " hidden" : "") + close.trim());
}
// Same for the parent <p> of #current-updated (the "Last updated" line).
function setUpdated(html, date, lang) {
  const re = /<p class="current-meta"( hidden)?>([\s\S]*?)<time id="current-updated"[^>]*>[^<]*<\/time><\/p>/;
  if (!re.test(html)) throw new Error("current-meta not found");
  return html.replace(re, (_, _h, label) => date
    ? `<p class="current-meta">${label}<time id="current-updated" datetime="${date}">${esc(fmtDate(date, lang))}</time></p>`
    : `<p class="current-meta" hidden>${label}<time id="current-updated"></time></p>`);
}

export function renderDevelopment(html, data, lang, statusLabels) {
  const d = data && typeof data === "object" && data.schema === 1 ? data : {};
  const ids = new Set(), items = uniqueValid(d.roadmap, validRoadmapItem, ids);
  const entries = uniqueValid(d.devlog, validDevlogEntry, ids).sort((a, b) => b.date.localeCompare(a.date));
  const roadmap = items.map(i => {
    const desc = pick(i.description, lang), ev = (i.status === "verified" || i.status === "available") ? pick(i.evidence, lang) : null;
    return `<li class="roadmap-item${i.id === d.current ? " current" : ""}" id="m-${i.id}"><details${i.id === d.current ? " open" : ""}>`
      + `<summary class="roadmap-head"><strong>${esc(pick(i.title, lang))}</strong><span class="status status-${i.status}">${esc(statusLabels[i.status])}</span></summary>`
      + (desc ? `<p>${esc(desc)}</p>` : "") + (ev ? `<p class="evidence">${esc(ev)}</p>` : "") + safeLink(i.link, lang) + `</details></li>`;
  }).join("");
  const time = e => `<time datetime="${e.date}">${esc(fmtDate(e.date, lang))}</time>`;
  const readLabel = lang === "hu" ? "A teljes bejegyzés" : "Read the full update";
  // data-path pair lets the homepage language switch retarget the link (app.js mirrors this markup).
  const readLink = e => { const page = PAGES.find(p => p.entryId === e.id); return page ? `<p><a class="text-link" href="${page[lang]}" data-path-en="${page.en}" data-path-hu="${page.hu}">${readLabel}</a></p>` : ""; };
  const body = e => { const t = pick(e.body, lang); return (t ? `<p>${esc(t)}</p>` : "") + safeLink(e.link, lang) + readLink(e); };
  const teaser = e => { const t = pick(e.body, lang); return (t ? `<p>${esc(excerpt(t))}</p>` : "") + safeLink(e.link, lang) + readLink(e); };
  const latest = entries.slice(0, 1).map(e => `<li class="devlog-entry" id="log-${e.id}">${time(e)}<div><h3>${esc(pick(e.title, lang))}</h3>${body(e)}</div></li>`).join("");
  const archive = entries.slice(1).map(e => `<li class="archive-entry" id="log-${e.id}"><details><summary>${time(e)}<span class="archive-title">${esc(pick(e.title, lang))}</span></summary><div class="archive-body">${teaser(e)}</div></details></li>`).join("");
  const cur = items.find(i => i.id === d.current && i.status === "in_progress");

  let out = setInner(html, "roadmap-list", roadmap);
  out = setInner(out, "devlog-list", latest);
  out = setInner(out, "devlog-archive-list", archive);
  out = setInner(out, "devlog-archive-count", String(Math.max(0, entries.length - 1)));
  out = setHidden(out, "devlog-archive", entries.length <= 1);
  out = setInner(out, "current-title", cur ? esc(pick(cur.title, lang)) : "");
  out = setInner(out, "current-desc", cur ? esc(pick(cur.description, lang) || "") : "");
  out = setUpdated(out, cur && isDate(d.updated) ? d.updated : null, lang);
  return out;
}
