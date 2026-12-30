/* Post Relay UI. drafts/<id>: manager only. drops/<id>: approved, readable by the team. people/<uid>: each person's
   signature details and what they marked posted; written by that person, read by the manager. Nothing is posted from here. */
(function () {
"use strict";
const R = window.RELAY, TYPES = R.TYPES, P = R.PLATFORMS, ORDER = R.ORDER;
const main = document.getElementById("main"), nav = document.getElementById("nav"), connEl = document.getElementById("conn"), toastEl = document.getElementById("toast");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0"), ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), today = () => ymd(new Date());
const fmtDate = s => { if (!s) return "No date"; const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let drops = new Map(), drafts = new Map(), people = new Map(), loaded = false, sessionOnly = false;
let db = null, sample = null, me = "local", canDesign = true, canWrite = true;
let comp = newComp(), plat = "linkedin", busy = "", edits = {};
function newComp() { return { id: "", type: "market", title: "", source: "", facts: "", link: "", asset: "", postOn: today(), drafts: {}, gaps: [], allowed: [] }; }
const profile = () => people.get(me) || { id: me, name: "", dre: "", phone: "", done: {} };

function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("on"), 2800); }
function copy(text, btn, quiet) {
  const ok = () => { if (quiet) return; if (!btn) return toast("Copied"); const o = btn.textContent; btn.textContent = "Copied"; btn.classList.add("done"); setTimeout(() => { btn.textContent = o; btn.classList.remove("done"); }, 1500); };
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Copy is blocked here. Select the text and copy it."); } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); }
}
const queue = new Map();
function write(path, data) {
  if (!db) return Promise.resolve();
  const p = (queue.get(path) || Promise.resolve()).catch(() => {}).then(() => data === null ? db.doc(path).delete() : db.doc(path).set(data)).catch(e => { toast(e && e.code === "quota_exceeded" ? "Storage is full." : "That did not save. You may have view-only access."); throw e; });
  queue.set(path, p); return p;
}
function saveMe(p) { p.up = new Date().toISOString(); people.set(me, p); return write("people/" + me, { name: p.name || "", dre: p.dre || "", phone: p.phone || "", done: p.done || {}, up: p.up }).catch(() => {}); }

/* ---------- shared pieces ---------- */
function checksHtml(list) { return list.length ? list.map(c => '<div class="chk ' + c.level + '">' + esc(c.text) + "</div>").join("") : '<div class="chk">Nothing flagged.</div>'; }
function allowedFor(c) { return c.source.trim() ? R.allowedNumbers(c.source + "\n" + c.facts + "\n" + c.link) : c.allowed || []; }
function compChecks(k, al) { const t = k === "email" ? comp.drafts.email : comp.drafts[k]; return R.check(k, t, { allowed: al.length ? al : null }); }
function pills(keys, dot) { return '<div class="pt" role="group" aria-label="Platform">' + keys.map(k => '<button data-plat="' + k + '" aria-pressed="' + (plat === k) + '"><i class="' + dot(k) + '"></i>' + esc(P[k].label) + "</button>").join("") + "</div>"; }
function counter(k, len, signed) { const max = P[k].limit - (signed ? 0 : P[k].reserve); return '<div class="count' + (len > max ? " over" : "") + '" id="count">' + len.toLocaleString() + " / " + max.toLocaleString() + "</div>"; }

/* ---------- views ---------- */
function route() { const h = (location.hash || "#queue").slice(1); if (h.indexOf("d-") === 0 && drops.has(h.slice(2))) return { v: "drop", id: h.slice(2) }; const ok = ["queue", "me"].concat(canDesign ? ["new", "drafts", "team"] : []); return { v: ok.indexOf(h) >= 0 ? h : "queue" }; }
function renderNav(r) {
  const cur = r.v === "drop" ? "queue" : r.v, items = [["queue", "Ready to post" + (drops.size ? '<span class="n">' + drops.size + "</span>" : "")]].concat(canDesign ? [["new", comp.id ? "Edit post" : "New post"], ["drafts", "Drafts" + (drafts.size ? '<span class="n">' + drafts.size + "</span>" : "")], ["team", "Team"]] : []).concat([["me", "My profile"]]);
  nav.innerHTML = items.map(x => '<a href="#' + x[0] + '"' + (cur === x[0] ? ' aria-current="page"' : "") + ">" + x[1] + "</a>").join("");
}
function myCount(d) { const done = profile().done || {}; return ORDER.filter(k => done[R.key(d.id, k)]).length; }
function sortedDrops() { return [...drops.values()].sort((a, b) => String(b.postOn || "").localeCompare(String(a.postOn || "")) || String(b.approvedAt || "").localeCompare(String(a.approvedAt || ""))); }
function viewQueue() {
  const gaps = R.profileGaps(profile());
  let h = '<div class="h"><h2>Ready to post</h2></div><p class="sub">Each post is approved and checked. Open one, copy your signed version, post it yourself, and mark it posted.</p>';
  if (gaps.length && loaded) h += '<div class="banner">Add ' + esc(gaps.join(" and ")) + ' in <a href="#me">My profile</a> so every post is signed correctly.</div>';
  if (!loaded) return h + '<div class="panel note">Loading…</div>';
  const list = sortedDrops();
  if (!list.length) return h + '<div class="panel empty">Nothing is ready yet.' + (canDesign ? " Start with New post: paste a source and it becomes nine checked drafts." : " Your manager has not approved a post yet.") + "</div>" + (canDesign ? '<div class="btns" style="margin-top:14px"><a class="btn primary" href="#new">New post</a></div>' : "");
  return h + '<div class="list">' + list.map(d => { const n = myCount(d); return '<a class="row" href="#d-' + esc(d.id) + '"><div class="when">' + esc(fmtDate(d.postOn)) + '</div><div class="grow"><div class="t">' + esc(d.title) + '</div><div class="m">' + esc((TYPES[d.type] || TYPES.market).label) + " · " + ORDER.filter(k => !P[k].internal && d.drafts[k]).length + " versions</div></div>" + (n ? '<span class="chip ok">You posted ' + n + "</span>" : d.postOn && d.postOn <= today() ? '<span class="chip warn">Due</span>' : "") + "</a>"; }).join("") + "</div>";
}
function viewDrop(id) {
  const d = drops.get(id), T = TYPES[d.type] || TYPES.market, pr = profile(), done = pr.done || {};
  const keys = ORDER.filter(k => d.drafts[k] && (canDesign || !P[k].internal)); if (keys.indexOf(plat) < 0) plat = keys[0] || "linkedin";
  const text = edits[id + ":" + plat] != null ? edits[id + ":" + plat] : R.personalize(plat, d.drafts[plat], pr), posted = done[R.key(id, plat)], url = R.composer(plat, text, d.link), ck = R.check(plat, text, { signed: true, allowed: (d.allowed || []).length ? d.allowed.concat(R.allowedNumbers([pr.dre, pr.phone].join(" "))) : null });
  let h = '<p style="margin:0 0 10px"><a href="#queue">← Ready to post</a></p><div class="h"><h2>' + esc(d.title) + '</h2></div><p class="sub"><span class="chip">' + esc(T.label) + "</span> Post on " + esc(fmtDate(d.postOn)) + (R.https(d.asset) ? ' · <a href="' + esc(d.asset) + '" target="_blank" rel="noopener">Open the graphic</a>' : "") + "</p>";
  if (T.note) h += '<div class="banner">' + esc(T.note) + "</div>";
  h += '<div class="cols"><div>' + pills(keys, k => done[R.key(id, k)] ? "done" : "");
  if (plat === "email" && d.drafts.emailSubject) h += '<label class="f" style="margin-bottom:10px">Subject<input type="text" readonly value="' + esc(d.drafts.emailSubject) + '"></label>';
  h += '<textarea class="post" id="mine" aria-label="' + esc(P[plat].label) + ' text">' + esc(text) + "</textarea>" + counter(plat, text.length, true) + (P[plat].hint ? '<p class="note" style="margin:6px 0 0">' + esc(P[plat].hint) + "</p>" : "");
  h += '<div class="btns" style="margin-top:12px"><button class="btn primary" data-act="copy-mine">Copy</button>' + (url ? '<a class="btn" data-act="open" href="' + esc(url) + '" target="_blank" rel="noopener">Copy and open ' + esc(P[plat].label) + "</a>" : "") + (P[plat].internal ? "" : '<button class="btn' + (posted ? " done" : "") + '" data-act="mark">' + (posted ? "Posted " + esc(fmtDate(posted)) + " · undo" : "Mark posted") + "</button>") + "</div>";
  h += '<p class="note" style="margin:12px 0 0">You can edit this before you copy it. Your edits stay on this screen and are checked again.</p></div><div><div class="sec"><h3>Checks on this version</h3><div class="panel" id="checks">' + checksHtml(ck) + '</div></div><div class="sec"><h3>Before you post</h3><div class="panel"><ul class="sum"><li>You post it. Nothing here posts for you.</li><li>Keep your name, Redfin, and your DRE number on it.</li><li>Client names, photos, and addresses need the client\'s permission.</li><li>Follow Redfin\'s social media policy; if you are unsure, ask before posting.</li></ul></div></div></div></div>';
  if (canDesign) {
    const a = R.adoption(d, [...people.values()]), mx = Math.max(1, ...ORDER.map(k => a.by[k]));
    h += '<div class="sec" style="margin-top:26px"><h3>Who has posted · ' + a.posted + " of " + a.total + '</h3><div class="cols"><div class="panel">' + (a.total ? ORDER.filter(k => !P[k].internal && d.drafts[k]).map(k => '<div class="bar"><span>' + esc(P[k].label) + '</span><i style="width:' + Math.round(a.by[k] / mx * 100) + '%"></i><b>' + a.by[k] + "</b></div>").join("") : '<span class="note">No one has opened Post Relay yet.</span>') + '</div><div class="panel">' + (a.rows.length ? '<ul class="plain">' + a.rows.map(r => "<li>" + esc(r.name) + ' <span class="note">' + (r.on.length ? esc(r.on.map(k => P[k].label).join(", ")) : "not yet") + "</span></li>").join("") + "</ul>" : '<span class="note">People appear here once they open the page.</span>') + '</div></div></div><div class="btns"><button class="btn" data-act="copy-slack">Copy the team Slack post</button><button class="btn" data-act="unapprove">Move back to drafts</button><button class="btn danger" data-act="del-drop">Delete</button></div>';
  }
  return h;
}
function viewCompose() {
  const al = allowedFor(comp), has = ORDER.some(k => (comp.drafts[k] || "").trim()), stops = ORDER.filter(k => R.worst(compChecks(k, al)) === "stop");
  let h = '<div class="h"><h2>' + (comp.id ? "Edit post" : "New post") + '</h2></div><p class="sub">One source in, nine checked drafts out. You approve; each agent posts their own signed copy.</p>';
  h += '<div class="panel"><div class="form"><label class="f">Kind<select id="c-type">' + Object.keys(TYPES).map(k => '<option value="' + k + '"' + (comp.type === k ? " selected" : "") + ">" + esc(TYPES[k].label) + "</option>").join("") + '</select></label><label class="f">Post on<input type="date" id="c-postOn" value="' + esc(comp.postOn) + '"></label><label class="f w2">Title for the team<input type="text" id="c-title" value="' + esc(comp.title) + '" placeholder="Written for you if left blank"></label><label class="f w2">Link to include, optional<input type="text" id="c-link" value="' + esc(comp.link) + '" placeholder="https://"></label><label class="f w2">Link to the graphic, optional<input type="text" id="c-asset" value="' + esc(comp.asset) + '" placeholder="https://"></label><label class="f w4">Key facts and angle<textarea id="c-facts" rows="2" placeholder="Who this is for, the one point to land, anything that must be said.">' + esc(comp.facts) + '</textarea></label><label class="f w4">Source<textarea id="c-source" rows="7" placeholder="Paste the report takeaways, the closing or listing details, an article, or a transcript. Every number in the drafts is checked against this.">' + esc(comp.source) + "</textarea></label></div>";
  if (TYPES[comp.type].note) h += '<p class="note">' + esc(TYPES[comp.type].note) + "</p>";
  h += '<div class="btns" style="margin-top:12px">' + (sample ? '<button class="btn primary" data-act="remix"' + (busy ? " disabled" : "") + ">" + (busy || (has ? "Remix again" : "Write the drafts")) + "</button>" : "") + (comp.source ? "" : '<button class="link" data-act="sample">Load a sample market report (fictional)</button>') + "</div>" + (sample ? "" : '<p class="note" style="margin:10px 0 0">Claude is not available in this view, so write the drafts below yourself. The checks still run.</p>') + "</div>";
  h += '<div class="sec" style="margin-top:22px"><h3>Drafts</h3>' + pills(ORDER, k => (comp.drafts[k] || "").trim() ? R.worst(compChecks(k, al)) : "");
  const t = comp.drafts[plat] || "";
  h += '<div class="cols"><div>' + (plat === "email" ? '<label class="f" style="margin-bottom:10px">Subject<input type="text" id="c-subject" value="' + esc(comp.drafts.emailSubject || "") + '"></label>' : "") + '<textarea class="post" id="c-draft" aria-label="' + esc(P[plat].label) + ' draft" placeholder="' + esc(P[plat].label) + ' draft">' + esc(t) + "</textarea>" + counter(plat, t.length, false) + (P[plat].hint ? '<p class="note" style="margin:6px 0 0">' + esc(P[plat].hint) + "</p>" : "") + '</div><div><div class="panel" id="checks">' + (t.trim() ? checksHtml(compChecks(plat, al)) : '<span class="note">Empty. Agents will not see this version.</span>') + "</div>" + (comp.gaps.length ? '<div class="panel" style="margin-top:12px"><b style="font-size:.9rem">The source leaves out</b><ul class="sum">' + comp.gaps.map(g => "<li>" + esc(g) + "</li>").join("") + "</ul></div>" : "") + "</div></div></div>";
  h += '<div class="btns"><button class="btn primary" data-act="approve"' + (!has || stops.length ? " disabled" : "") + '>Approve for the team</button><button class="btn" data-act="save-draft"' + (has || comp.source.trim() ? "" : " disabled") + '>Save as draft</button><button class="btn" data-act="discard">' + (comp.id ? "Close" : "Clear") + "</button></div>";
  if (stops.length) h += '<p class="note" style="color:var(--behind)">Fix the red checks before approving: ' + esc(stops.map(k => P[k].label).join(", ")) + ".</p>";
  return h + '<p class="note">Approving shows the drafts to everyone who can open this page. The source and key facts stay with you.</p>';
}
function viewDrafts() {
  const list = [...drafts.values()].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return '<div class="h"><h2>Drafts</h2></div><p class="sub">Only you and editors see these.</p>' + (list.length ? '<div class="list">' + list.map(d => '<button class="row" data-draft="' + esc(d.id) + '" style="width:100%;text-align:left;font:inherit;background:none;border:0;border-top:1px solid var(--line);cursor:pointer;color:inherit"><div class="when">' + esc(fmtDate(d.postOn)) + '</div><div class="grow"><div class="t">' + esc(d.title || "Untitled") + '</div><div class="m">' + esc((TYPES[d.type] || TYPES.market).label) + "</div></div></button>").join("") + "</div>" : '<div class="panel empty">No drafts.</div>');
}
function viewTeam() {
  const ps = [...people.values()], since = ymd(new Date(Date.now() - 30 * 864e5)), cnt = p => Object.values(p.done || {}).filter(d => d >= since).length, last = p => Object.values(p.done || {}).sort().pop() || "";
  let h = '<div class="h"><h2>Team</h2></div><p class="sub">Who is set up and who is posting. Only you and editors see this.</p><div class="sec"><div class="stat"><div><b>' + ps.length + "</b><span>Opened Post Relay</span></div><div><b>" + ps.filter(p => !R.profileGaps(p).length).length + "</b><span>Signature complete</span></div><div><b>" + ps.filter(p => cnt(p)).length + "</b><span>Posted in 30 days</span></div><div><b>" + ps.reduce((n, p) => n + cnt(p), 0) + "</b><span>Posts in 30 days</span></div></div></div>";
  if (!ps.length) return h + '<div class="panel empty">No one yet. Share this page with your agents as Contributors; each person appears here after saving their profile.</div>';
  h += '<div class="sec"><h3>By agent</h3><div class="scroll"><table class="tbl"><thead><tr><th>Agent</th><th>Signature</th><th>Posts, 30 days</th><th>Last posted</th></tr></thead><tbody>' + ps.sort((a, b) => cnt(b) - cnt(a) || String(a.name).localeCompare(String(b.name))).map(p => { const g = R.profileGaps(p); return '<tr style="cursor:default"><td><b>' + esc(p.name || "No name yet") + "</b></td><td>" + (g.length ? '<span class="chip warn">Missing ' + esc(g.join(", ").replace(/your /g, "")) + "</span>" : '<span class="chip ok">Complete</span>') + '</td><td class="num">' + cnt(p) + "</td><td>" + esc(last(p) ? fmtDate(last(p)) : "Not yet") + "</td></tr>"; }).join("") + "</tbody></table></div></div>";
  const ds = sortedDrops(); if (ds.length) h += '<div class="sec"><h3>By post</h3><div class="list">' + ds.map(d => { const a = R.adoption(d, ps); return '<a class="row" href="#d-' + esc(d.id) + '"><div class="when">' + esc(fmtDate(d.postOn)) + '</div><div class="grow"><div class="t">' + esc(d.title) + '</div></div><span class="chip' + (a.posted ? " ok" : "") + '">' + a.posted + " of " + a.total + " posted</span></a>"; }).join("") + "</div></div>";
  return h;
}
function viewMe() {
  const p = profile(), sig = R.personalize("linkedin", "Your post text.", p).split("\n\n").slice(1).join("\n\n");
  return '<div class="h"><h2>My profile</h2></div><p class="sub">This signs every post you copy. Only you and your manager see it.</p><div class="panel"><div class="form"><label class="f w2">Name as you post it<input type="text" id="m-name" value="' + esc(p.name) + '"></label><label class="f">DRE license number<input type="text" inputmode="numeric" id="m-dre" value="' + esc(p.dre) + '" placeholder="8 digits"></label><label class="f">Phone, optional<input type="text" id="m-phone" value="' + esc(p.phone) + '"></label></div><div class="btns" style="margin-top:14px"><button class="btn primary" data-act="save-me">Save</button></div><p class="note" style="margin:14px 0 4px">Your signature</p><pre class="answer" style="font:inherit;margin:0;white-space:pre-wrap">' + esc(sig || "Add your name to see it.") + '</pre><p class="note" style="margin:12px 0 0">California expects your license number on advertising that is a first point of contact. Confirm the exact wording your broker wants.</p></div>';
}

/* ---------- render ---------- */
let wait = false;
const typing = () => { const el = document.activeElement; return el && main.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName); };
function schedule() { if (typing()) { wait = true; return; } render(); }
function render() {
  wait = false; const r = route(); renderNav(r);
  main.innerHTML = (sessionOnly ? '<div class="banner">Storage is not available in this view, so nothing here is kept after you close the page.</div>' : "") + (r.v === "drop" ? viewDrop(r.id) : r.v === "new" ? viewCompose() : r.v === "drafts" ? viewDrafts() : r.v === "team" ? viewTeam() : r.v === "me" ? viewMe() : viewQueue());
}
function refreshSide(k, text, ctx) { const c = document.getElementById("checks"), n = document.getElementById("count"); if (c) c.innerHTML = text.trim() ? checksHtml(R.check(k, text, ctx)) : '<span class="note">Empty.</span>'; if (n) { const max = P[k].limit - (ctx.signed ? 0 : P[k].reserve); n.textContent = text.length.toLocaleString() + " / " + max.toLocaleString(); n.className = "count" + (text.length > max ? " over" : ""); } }

function syncCompose() {
  const al = allowedFor(comp), has = ORDER.some(k => (comp.drafts[k] || "").trim()), stops = ORDER.filter(k => R.worst(compChecks(k, al)) === "stop");
  main.querySelectorAll(".pt button").forEach(b => { const k = b.dataset.plat, i = b.querySelector("i"); if (i) i.className = (comp.drafts[k] || "").trim() ? R.worst(compChecks(k, al)) : ""; });
  const a = main.querySelector('[data-act="approve"]'), sv = main.querySelector('[data-act="save-draft"]'); if (a) a.disabled = !has || stops.length > 0; if (sv) sv.disabled = !(has || comp.source.trim());
}
/* ---------- actions ---------- */
async function remix() {
  if (comp.source.trim().length < 60) return toast("Paste more source to work from."); busy = "Writing nine drafts…"; render();
  try { const out = R.shape(await sample.json(R.buildPrompt({ type: comp.type, source: comp.source.slice(0, 60000), facts: comp.facts.slice(0, 2000), link: R.https(comp.link) }))); comp.drafts = out.drafts; comp.gaps = out.gaps; if (!comp.title.trim()) comp.title = out.title; }
  catch (e) { const c = e && e.code; toast(c === "not_granted" ? "Claude was not allowed for this page." : c === "rate_limited" ? "You have hit a usage limit. Try again later." : c === "prompt_too_large" ? "That source is too long. Paste the key section." : "The drafts did not come back. Try again."); }
  busy = ""; render();
}
function compDoc(withSource) { const d = { kind: "drop", type: comp.type, title: comp.title.trim() || TYPES[comp.type].label + " · " + fmtDate(comp.postOn), link: R.https(comp.link), asset: R.https(comp.asset), postOn: comp.postOn || today(), drafts: comp.drafts, allowed: allowedFor(comp), at: new Date().toISOString(), by: me }; if (withSource) { d.source = comp.source; d.facts = comp.facts; d.gaps = comp.gaps; } return d; }
main.addEventListener("input", e => {
  const el = e.target, r = route();
  if (el.id === "c-draft") { comp.drafts[plat] = el.value; refreshSide(plat, el.value, { allowed: (a => a.length ? a : null)(allowedFor(comp)) }); syncCompose(); }
  else if (el.id === "c-subject") comp.drafts.emailSubject = el.value;
  else if (el.id && el.id.indexOf("c-") === 0 && el.tagName !== "SELECT") { comp[el.id.slice(2)] = el.value; syncCompose(); }
  else if (el.id === "mine" && r.v === "drop") { const d = drops.get(r.id), pr = profile(); edits[r.id + ":" + plat] = el.value; refreshSide(plat, el.value, { signed: true, allowed: (d.allowed || []).length ? d.allowed.concat(R.allowedNumbers([pr.dre, pr.phone].join(" "))) : null }); }
});
main.addEventListener("change", e => { if (e.target.id === "c-type") { comp.type = e.target.value; render(); } });
main.addEventListener("focusout", () => setTimeout(() => { if (wait && !typing()) render(); }, 60));
main.addEventListener("click", e => {
  const t = e.target.closest("button,a[data-act]"); if (!t) return; const r = route(), act = t.dataset.act, d = r.v === "drop" ? drops.get(r.id) : null, mine = () => (document.getElementById("mine") || {}).value || "";
  if (t.dataset.plat) { plat = t.dataset.plat; render(); }
  else if (t.dataset.draft) { const x = drafts.get(t.dataset.draft); if (x) { comp = Object.assign(newComp(), JSON.parse(JSON.stringify(x)), { id: x.id }); plat = "linkedin"; location.hash = "new"; render(); } }
  else if (act === "sample") { comp = Object.assign(comp, R.SAMPLE, { drafts: comp.drafts }); render(); toast("Sample loaded. It is fictional."); }
  else if (act === "remix") remix();
  else if (act === "save-draft") { if (!comp.id) comp.id = uid("p"); const doc = compDoc(true); drafts.set(comp.id, Object.assign({ id: comp.id }, doc)); write("drafts/" + comp.id, doc).catch(() => {}); render(); toast("Draft saved"); }
  else if (act === "approve") { const id = comp.id || uid("p"), doc = Object.assign(compDoc(false), { approvedAt: new Date().toISOString() }); drops.set(id, Object.assign({ id }, doc)); const had = drafts.has(id); drafts.delete(id); write("drops/" + id, doc).then(() => had ? write("drafts/" + id, null) : null).catch(() => {}); comp = newComp(); plat = "linkedin"; location.hash = "d-" + id; render(); toast("Approved. The team can see it now."); }
  else if (act === "discard") { comp = newComp(); render(); }
  else if (act === "copy-mine") copy(mine(), t);
  else if (act === "open") copy(mine(), null, true);
  else if (act === "mark" && d) { const p = Object.assign({}, profile()), k = R.key(d.id, plat); p.done = Object.assign({}, p.done); if (p.done[k]) delete p.done[k]; else p.done[k] = today(); saveMe(p); render(); }
  else if (act === "copy-slack" && d) copy(d.drafts.slack || d.title, t);
  else if (act === "unapprove" && d) { const doc = Object.assign({}, d, { source: "", facts: "", gaps: [] }); delete doc.id; delete doc.approvedAt; drafts.set(d.id, Object.assign({ id: d.id }, doc)); write("drafts/" + d.id, doc).then(() => write("drops/" + d.id, null)).catch(() => {}); drops.delete(d.id); location.hash = "drafts"; render(); toast("Moved back to drafts"); }
  else if (act === "del-drop" && d) { if (!t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Tap again to delete"; return; } drops.delete(d.id); write("drops/" + d.id, null).catch(() => {}); location.hash = "queue"; render(); }
  else if (act === "save-me") { const p = Object.assign({}, profile(), { name: document.getElementById("m-name").value.trim().slice(0, 60), dre: document.getElementById("m-dre").value.replace(/\D/g, "").slice(0, 9), phone: document.getElementById("m-phone").value.trim().slice(0, 30) }); edits = {}; saveMe(p); render(); toast("Saved"); }
});
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

/* ---------- boot ---------- */
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ comp, plat }));
async function boot() {
  render();
  const use = window.claude && window.claude.use ? n => window.claude.use(n).catch(() => null) : () => Promise.resolve(null);
  use("sample").then(s => { sample = s; schedule(); });
  const user = await use("user"); let id = "";
  if (user) { try { id = (await user.id()) || ""; } catch (e) {} try { canDesign = !!(await user.canEdit()); } catch (e) {} try { canWrite = (await user.can("data.write")) !== false; } catch (e) {} }
  db = id ? await use("db") : null;
  if (!db) { sessionOnly = true; loaded = true; canDesign = true; schedule(); return; }
  me = id; connEl.textContent = "Connecting…"; let need = canDesign ? 3 : 2; const seen = new Set(), timer = setTimeout(() => { if (!loaded) connEl.textContent = "Still connecting…"; }, 10000);
  const sub = (name, apply) => db.collection(name).onSnapshot(s => { const m = new Map(); for (const d of s.docs) { if (d.exists) m.set(d.id, Object.assign(JSON.parse(JSON.stringify(d.data())), { id: d.id })); } apply(m); if (!s.metadata || !s.metadata.fromCache) { seen.add(name); if (seen.size >= need) { loaded = true; clearTimeout(timer); connEl.textContent = canWrite ? "Saved" : "View only"; } } schedule(); }, e => { seen.add(name); if (seen.size >= need) { loaded = true; clearTimeout(timer); connEl.textContent = "Saved"; } if (name === "drops") toast("Posts could not be loaded."); schedule(); });
  sub("drops", m => { for (const d of m.values()) d.drafts = d.drafts && typeof d.drafts === "object" ? d.drafts : {}; drops = m; });
  sub("people", m => { for (const p of m.values()) p.done = p.done && typeof p.done === "object" ? p.done : {}; if (queue.has("people/" + me) && people.has(me)) m.set(me, people.get(me)); people = m; });
  if (canDesign) sub("drafts", m => { for (const d of m.values()) d.drafts = d.drafts && typeof d.drafts === "object" ? d.drafts : {}; drafts = m; });
}
if (hot && hot.ready) hot.ready(d => { if (d && d.comp && typeof d.comp === "object") { comp = Object.assign(newComp(), d.comp); plat = P[d.plat] ? d.plat : "linkedin"; } boot(); }); else boot();
})();
