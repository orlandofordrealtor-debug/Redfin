/* Template Shelf UI: gallery, detail editor, live previews in shadow roots, copy actions. */
(function () {
"use strict";
const S = window.SHELF, esc = S.esc, main = document.getElementById("main");
const KEY = "template-shelf-v1";
let state = { kit: "market", accent: "", cat: "All", globals: {}, fields: {}, data: {} };
function load(d) { if (d && typeof d === "object") { ["kit", "accent", "cat"].forEach(k => { if (typeof d[k] === "string") state[k] = d[k]; }); ["globals", "fields", "data"].forEach(k => { if (d[k] && typeof d[k] === "object") state[k] = d[k]; }); } if (!S.KITS[state.kit]) state.kit = "market"; }
try { load(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) {}
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 250); }
const byId = id => S.T.find(t => t.id === id);
const SIZE = t => t.w === 816 ? "Letter · 8.5 × 11 in" : t.w === t.h ? "Square · " + t.w + " px" : t.w > t.h ? "16:9 · " + t.w + " × " + t.h : "4:5 · " + t.w + " × " + t.h;

/* ---------- previews ---------- */
const mounted = new Set();
const ro = new ResizeObserver(es => es.forEach(e => fit(e.target)));
function paint(pv) {
  const tpl = byId(pv.dataset.tpl); if (!tpl) return;
  let host = pv.firstElementChild;
  if (!host) { host = document.createElement("div"); host.className = "pv-host"; host.attachShadow({ mode: "open" }); pv.appendChild(host); }
  host.style.width = tpl.w + "px"; host.style.height = tpl.h + "px";
  host.shadowRoot.innerHTML = "<style>" + S.css(tpl, state) + "</style>" + S.markup(tpl, state);
}
function fit(box) {
  const pv = box.querySelector(".pv"); if (!pv) return; const tpl = byId(pv.dataset.tpl); if (!tpl) return;
  const cs = getComputedStyle(box), pad = box.classList.contains("stage") ? 22 : 0;
  const aw = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - pad * 2;
  const ah = box.classList.contains("stage") ? box.clientHeight - pad * 2 : Infinity;
  const k = Math.max(0.05, Math.min(aw / tpl.w, ah / tpl.h, 1));
  pv.style.width = tpl.w * k + "px"; pv.style.height = tpl.h * k + "px"; pv.firstElementChild.style.transform = "scale(" + k + ")";
}
function mountAll() {
  mounted.forEach(b => ro.unobserve(b)); mounted.clear();
  main.querySelectorAll(".stage,.dstage").forEach(b => { paint(b.querySelector(".pv")); fit(b); ro.observe(b); mounted.add(b); });
}
function repaint() { main.querySelectorAll(".pv").forEach(paint); }

/* ---------- shared controls ---------- */
function kitBar() {
  return '<div class="group" role="group" aria-label="Style kit"><span class="lbl">Kit</span>' + Object.keys(S.KITS).map(id => { const k = S.KITS[id];
    return '<button class="kit" data-kit="' + id + '" aria-pressed="' + (state.kit === id) + '" title="' + esc(k.use) + '"><span class="sw"><i style="background:' + k.t.ground + '"></i><i style="background:' + k.t.accent + '"></i></span>' + esc(k.name) + "</button>"; }).join("") + "</div>" +
    '<div class="group accent"><label class="lbl" for="accent">Accent</label><input type="color" id="accent" value="' + esc(state.accent || S.KITS[state.kit].t.accent) + '">' + (state.accent ? '<button class="link" data-act="accent-reset">Reset to kit</button>' : "") + "</div>";
}
function copy(text, btn) {
  const ok = () => { const o = btn.textContent; btn.textContent = "Copied"; btn.classList.add("done"); setTimeout(() => { btn.textContent = o; btn.classList.remove("done"); }, 1600); };
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { btn.textContent = "Open the prompt below and copy it"; } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); }
}

/* ---------- views ---------- */
function route() { const h = (location.hash || "#home").slice(1); if (h.indexOf("t-") === 0 && byId(h.slice(2))) return { v: "t", id: h.slice(2) }; return { v: "home" }; }
function home() {
  const cats = ["All"].concat([...new Set(S.T.map(t => t.cat))]);
  const list = S.T.filter(t => state.cat === "All" || t.cat === state.cat);
  return '<div class="controls">' + kitBar() + '<div class="group" role="group" aria-label="Category"><span class="lbl">Show</span>' +
    cats.map(c => '<button class="chipb" data-cat="' + c + '" aria-pressed="' + (state.cat === c) + '">' + c + " " + (c === "All" ? S.T.length : S.T.filter(t => t.cat === c).length) + "</button>").join("") + "</div></div>" +
    '<div class="grid">' + list.map(t => '<a class="card" href="#t-' + t.id + '"><div class="stage"><div class="pv" data-tpl="' + t.id + '"></div></div><div class="cap"><b>' + esc(t.name) + "</b><span>" + SIZE(t) + '</span></div><div class="sub">' + esc(t.audience) + "</div></a>").join("") + "</div>" +
    '<p class="sample" style="margin-top:18px">Names and figures in the previews are sample data. Your prompt replaces every one.</p>' +
    '<section class="below"><div><h2>How it works</h2><ol><li><b>Pick a page</b> and the kit that fits the audience.</li><li><b>Type your details.</b> The preview updates as you type, with no AI involved.</li><li><b>Paste your numbers</b>, copy the prompt, and paste it into Claude. You get the same page with your data.</li></ol></div>' +
    "<div><h2>Design rules in every prompt</h2><ul>" + S.HOUSE_RULES.slice(0, 4).map(r => "<li>" + esc(r) + "</li>").join("") + "</ul></div>" +
    "<div><h2>Data and compliance in every prompt</h2><ul>" + S.DATA_RULES.slice(0, 2).concat(S.FLOOR.slice(0, 3)).map(r => "<li>" + esc(r) + "</li>").join("") + "</ul></div></section>";
}
function field(id, label, val, ph) { return '<label class="f">' + esc(label) + '<input id="' + id + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" autocomplete="off"></label>'; }
function detail(id) {
  const t = byId(id), i = S.T.indexOf(t), prev = S.T[(i + S.T.length - 1) % S.T.length], next = S.T[(i + 1) % S.T.length];
  const mine = state.fields[id] || {};
  return '<div class="crumb"><a href="#home">← All templates</a><span><a href="#t-' + prev.id + '">← ' + esc(prev.name) + '</a> &nbsp;·&nbsp; <a href="#t-' + next.id + '">' + esc(next.name) + " →</a></span></div>" +
    '<div class="dhead"><h1>' + esc(t.name) + '</h1><span class="tag">' + esc(t.cat) + '</span><span class="tag">' + SIZE(t) + '</span><span class="tag">For: ' + esc(t.audience) + "</span></div>" +
    '<p class="purpose">' + esc(t.purpose) + "</p>" +
    '<div class="detail"><div class="dstage"><div class="pv" data-tpl="' + id + '"></div><p class="sample" style="margin:10px 0 0;text-align:center">Sample data shown</p></div>' +
    '<div class="panel"><div class="controls" style="margin:0;padding:0 0 14px;border-top:0">' + kitBar() + "</div>" +
    '<div><h2>Your details</h2><div class="fields" style="margin-top:10px">' + t.fields.map(x => field("f-" + x.key, x.label, mine[x.key] || "", x.def)).join("") + "</div></div>" +
    '<details><summary>Team details, used on every page</summary><div class="fields" style="margin-top:10px">' + S.GLOBAL_FIELDS.map(g => field("g-" + g.key, g.label, state.globals[g.key] || "", g.def)).join("") + "</div></details>" +
    '<label class="f"><span style="font-weight:600;color:var(--fg);font-size:.95rem">Your data</span><span>' + esc(t.dataHint) + '</span><textarea id="d-data" placeholder="Paste rows, notes, or numbers. The prompt tells the AI to use only this.">' + esc(state.data[id] || "") + "</textarea></label>" +
    '<div class="actions"><button class="btn primary" data-act="copy-prompt">Copy prompt</button><button class="btn" data-act="copy-html">Copy finished HTML</button></div>' +
    '<div class="meta" id="meta"></div>' +
    '<details id="pd"><summary>Read the prompt</summary><pre class="prompt" id="prompt" tabindex="0"></pre></details>' +
    "<div><h2>Before this page goes out</h2><ul class=\"comp\">" + t.compliance.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul></div>" +
    "</div></div>";
}
function meta() {
  const r = route(); if (r.v !== "t") return; const t = byId(r.id), p = S.prompt(t, state), m = document.getElementById("meta");
  if (m) m.textContent = "Prompt is " + p.length.toLocaleString() + " characters: your details, structure, rules, the " + S.KITS[state.kit].name + " style file, and the finished markup. " + ((state.data[r.id] || "").trim() ? "Your data is included." : "No data pasted yet, so the prompt carries a paste-here slot.") + (S.blankCount(t, state) ? " " + S.blankCount(t, state) + " of your details are blank; the prompt tells the AI to fill those from your data, not from the sample text in the preview." : "");
  const pre = document.getElementById("prompt"); if (pre && document.getElementById("pd").open) pre.textContent = p;
}
function render() { const r = route(); main.innerHTML = r.v === "t" ? detail(r.id) : home(); mountAll(); meta(); }

/* ---------- events ---------- */
let raf; function live() { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { repaint(); meta(); }); save(); }
main.addEventListener("input", e => {
  const el = e.target, r = route();
  if (el.id === "accent") { state.accent = el.value; live(); return; }
  if (r.v !== "t") return;
  if (el.id.indexOf("f-") === 0) { (state.fields[r.id] = state.fields[r.id] || {})[el.id.slice(2)] = el.value; live(); }
  else if (el.id.indexOf("g-") === 0) { state.globals[el.id.slice(2)] = el.value; live(); }
  else if (el.id === "d-data") { state.data[r.id] = el.value; save(); meta(); }
});
main.addEventListener("click", e => {
  const k = e.target.closest("[data-kit]"); if (k) { state.kit = k.dataset.kit; state.accent = ""; save(); render(); return; }
  const c = e.target.closest("[data-cat]"); if (c) { state.cat = c.dataset.cat; save(); render(); return; }
  const a = e.target.closest("[data-act]"); if (!a) return; const r = route(), t = byId(r.id);
  if (a.dataset.act === "accent-reset") { state.accent = ""; save(); render(); }
  if (a.dataset.act === "copy-prompt" && t) copy(S.prompt(t, state), a);
  if (a.dataset.act === "copy-html" && t) copy(S.standalone(t, state), a);
});
main.addEventListener("toggle", e => { if (e.target.id === "pd") meta(); }, true);
main.addEventListener("change", e => { if (e.target.id === "accent") render(); });
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

/* keep typed values across a republish */
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => state);
if (hot && hot.ready) hot.ready(d => { load(d); render(); }); else render();
})();
