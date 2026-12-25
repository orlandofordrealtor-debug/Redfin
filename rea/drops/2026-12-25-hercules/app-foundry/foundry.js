/* App Foundry UI. An app is a spec stored in apps/<id>; its rows live in records/<id> with an `app` field.
   Specs are written by the owner and editors; records by anyone who can contribute. */
(function () {
"use strict";
const F = window.FOUNDRY, TYPES = F.TYPES;
const main = document.getElementById("main"), nav = document.getElementById("nav"), connEl = document.getElementById("conn"), toastEl = document.getElementById("toast");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0"), today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const fmtDate = s => { if (!s) return ""; const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }); };
const money = n => "$" + Math.round(n).toLocaleString();
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- state ---------- */
let apps = new Map(), records = new Map(), loaded = false, sessionOnly = false;
let db = null, sample = null, me = "", canWrite = true, canDesign = true;
let describe = "", csvText = "", pending = null, busy = "";
let tab = "list", editing = null, search = "", design = null, change = "", diff = null;

function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("on"), 2800); }
function copy(text, btn) {
  const ok = () => { if (!btn) return toast("Copied"); const o = btn.textContent; btn.textContent = "Copied"; btn.classList.add("done"); setTimeout(() => { btn.textContent = o; btn.classList.remove("done"); }, 1500); };
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Copy is blocked here."); } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); }
}
const queue = new Map();
function write(path, data) {
  if (!db) return Promise.resolve();
  const p = (queue.get(path) || Promise.resolve()).catch(() => {}).then(() => data === null ? db.doc(path).delete() : db.doc(path).set(data)).catch(e => {
    const c = e && e.code; toast(c === "permission_denied" || c === "not_granted" ? "You have view access, so this was not saved." : c === "quota_exceeded" ? "Storage is full." : "Save failed: " + ((e && e.message) || "try again")); throw e;
  });
  queue.set(path, p); return p;
}
function recsOf(id) { return [...records.values()].filter(r => r.app === id); }
function saveRecord(r) { r.up = new Date().toISOString(); records.set(r.id, r); return write("records/" + r.id, { app: r.app, v: r.v, by: r.by || "", at: r.at, up: r.up }).catch(() => {}); }
function saveApp(a) { apps.set(a.id, a); return write("apps/" + a.id, { kind: "app", spec: a.spec, at: a.at, by: a.by || "" }).catch(() => {}); }

/* ---------- helpers on a spec ---------- */
const field = (spec, key) => spec.fields.find(f => f.key === key);
const isDone = (spec, r) => !!spec.stageField && spec.doneOptions.includes(r.v[spec.stageField]);
const isOver = (spec, r) => !!spec.dueField && !isDone(spec, r) && r.v[spec.dueField] && r.v[spec.dueField] < today();
function show(f, v) {
  if (v == null || v === "") return f.type === "check" ? "No" : "";
  if (f.type === "check") return v ? "Yes" : "No"; if (f.type === "date") return esc(fmtDate(v)); if (f.type === "money") return typeof v === "number" ? esc(money(v)) : esc(v);
  if (f.type === "number") return typeof v === "number" ? esc(v.toLocaleString()) : esc(v); if (f.type === "link") return /^https:\/\//.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">Open</a>' : esc(v);
  const s = String(v); return esc(s.length > 90 ? s.slice(0, 88) + "…" : s);
}
function fieldList(spec) { return '<ul class="plain">' + spec.fields.map(f => { const w = F.sensitive(f.label); return "<li" + (w ? ' style="color:var(--behind)"' : "") + "><b>" + esc(f.label) + '</b> <span class="note">' + esc(TYPES[f.type]) + (f.options ? ": " + esc(f.options.join(", ")) : "") + (f.key === spec.stageField ? " · stage" : f.key === spec.ownerField ? " · owner" : f.key === spec.dueField ? " · deadline" : "") + "</span></li>"; }).join("") + "</ul>"; }
function checks(spec, n) { const c = F.shareCheck(spec, n); return c.length ? c.map(x => '<div class="chk ' + x.level + '">' + esc(x.text) + "</div>").join("") : '<div class="chk">Nothing flagged.</div>'; }
const hasStop = spec => F.shareCheck(spec, 0).some(c => c.level === "stop");

/* ---------- views ---------- */
function route() { const h = (location.hash || "#apps").slice(1); if (h.indexOf("a-") === 0 && apps.has(h.slice(2))) return { v: "app", id: h.slice(2) }; return { v: h === "new" ? "new" : "apps" }; }
function renderNav(r) { nav.innerHTML = '<a href="#apps"' + (r.v !== "new" ? ' aria-current="page"' : "") + ">Apps" + (apps.size ? '<span class="n">' + apps.size + "</span>" : "") + "</a>" + (canDesign ? '<a href="#new"' + (r.v === "new" ? ' aria-current="page"' : "") + ">New app</a>" : ""); }

function viewApps() {
  let h = '<div class="h"><h2>Your team apps</h2></div><p class="sub">Small working trackers for the parts of the job that run on memory. Each one has a list, a board, a summary, and a form.</p>';
  if (!loaded) return h + '<div class="panel note">Loading…</div>';
  if (!apps.size) return h + '<div class="panel empty">No apps yet.' + (canDesign ? ' Describe one in a sentence, start from a blueprint, or paste a spreadsheet export.</div><div class="btns" style="margin-top:14px"><a class="btn primary" href="#new">New app</a></div>' : " The owner has not made one yet.</div>");
  h += '<div class="grid">' + [...apps.values()].sort((a, b) => a.spec.name.localeCompare(b.spec.name)).map(a => { const s = F.summarize(a.spec, recsOf(a.id), today()); return '<a class="card" href="#a-' + esc(a.id) + '"><b>' + esc(a.spec.name) + "</b><span>" + esc(a.spec.purpose) + "</span><em>" + s.total + " record" + (s.total === 1 ? "" : "s") + (s.open !== s.total ? " · " + s.open + " open" : "") + (s.overdue ? " · " + s.overdue + " overdue" : "") + "</em></a>"; }).join("") + "</div>";
  return h;
}
function viewNew() {
  if (!canDesign) return '<div class="panel empty">Only the owner and editors can make apps.</div>';
  if (pending) {
    const stop = hasStop(pending.spec);
    return '<div class="banner">Review before creating. Nothing is saved yet.</div><div class="panel"><div class="form"><label class="f w2">App name<input type="text" id="p-name" value="' + esc(pending.spec.name) + '"></label><label class="f w2">What it is for<input type="text" id="p-purpose" value="' + esc(pending.spec.purpose) + '"></label></div><h3 style="margin:18px 0 6px;font-size:.95rem">Fields</h3>' + fieldList(pending.spec) + (pending.records.length ? '<p class="note">' + pending.records.length + " rows will be imported" + (pending.skipped ? " (" + pending.skipped + " beyond the 500-row limit were left out)" : "") + ".</p>" : "") + '<h3 style="margin:18px 0 6px;font-size:.95rem">Before you share it</h3>' + checks(pending.spec, pending.records.length) + '<div class="btns" style="margin-top:16px">' + (stop ? '<button class="btn primary" data-act="p-strip">Remove the flagged fields</button>' : '<button class="btn primary" data-act="p-create"' + (busy ? " disabled" : "") + ">" + (busy || "Create app") + "</button>") + '<button class="btn" data-act="p-discard">Discard</button></div><p class="note" style="margin:10px 0 0">You can change fields any time on the app\'s Design tab.</p></div>';
  }
  let h = '<div class="h"><h2>New app</h2></div><p class="sub">Three ways to start. Each one shows you the app before anything is saved.</p>';
  h += '<div class="sec"><h3>Describe it</h3><div class="panel">' + (sample ? '<label class="f">What do you need to keep track of?<textarea id="describe" rows="3" placeholder="A tracker for agent license renewals: agent, license number, expiration date, CE hours done, and status.">' + esc(describe) + '</textarea></label><div class="btns" style="margin-top:10px"><button class="btn primary" data-act="describe"' + (busy ? " disabled" : "") + ">" + (busy || "Design it") + "</button></div>" : '<span class="note">Describing an app needs Claude, which is not available in this view. Blueprints and spreadsheet import still work.</span>') + "</div></div>";
  h += '<div class="sec"><h3>Start from a blueprint</h3><div class="grid">' + F.BLUEPRINTS.map(b => '<button class="card" data-bp="' + esc(b.id) + '"><b>' + esc(b.spec.name) + "</b><span>" + esc(b.spec.purpose) + "</span><em>" + esc(b.for) + " · " + b.spec.fields.length + " fields</em></button>").join("") + "</div></div>";
  h += '<div class="sec"><h3>Paste a spreadsheet export</h3><div class="panel"><label class="f">Copy the cells, header row included, and paste them here<textarea id="csv" rows="4" placeholder="Agent, Customer, Status, Due&#10;…">' + esc(csvText) + '</textarea></label><div class="btns" style="margin-top:10px"><button class="btn" data-act="csv">Read it</button></div><p class="note" style="margin:10px 0 0">Column types are worked out from the data. The rows stay in this page\'s storage; nothing is sent to Claude.</p></div></div>';
  return h;
}

function recordForm(a, r) {
  const spec = a.spec, v = r ? r.v : {}, names = [...new Set(recsOf(a.id).flatMap(x => spec.fields.filter(f => f.type === "person").map(f => x.v[f.key]).filter(Boolean)))].sort();
  const ctl = f => {
    const val = v[f.key], id = 'data-k="' + esc(f.key) + '"';
    if (f.type === "longtext") return "<textarea rows=\"3\" " + id + ">" + esc(val || "") + "</textarea>";
    if (f.type === "select") return "<select " + id + '><option value=""></option>' + f.options.map(o => "<option" + (val === o ? " selected" : "") + ">" + esc(o) + "</option>").join("") + (val && !f.options.includes(val) ? "<option selected>" + esc(val) + "</option>" : "") + "</select>";
    if (f.type === "check") return '<input type="checkbox" ' + id + (val ? " checked" : "") + ' style="width:20px;height:20px;accent-color:var(--accent)">';
    if (f.type === "date") return '<input type="date" ' + id + ' value="' + esc(val || "") + '">';
    if (f.type === "person") return '<input type="text" list="names" ' + id + ' value="' + esc(val || "") + '">';
    return '<input type="text" ' + (f.type === "number" || f.type === "money" ? 'inputmode="decimal" ' : "") + id + ' value="' + esc(val == null ? "" : val) + '"' + (f.type === "link" ? ' placeholder="https://"' : "") + ">";
  };
  return '<div class="panel" id="rform" style="margin-bottom:18px"><h3 style="margin:0 0 12px;font-size:1rem">' + (r ? "Edit record" : "New record") + '</h3><div class="form">' + spec.fields.map(f => '<label class="f' + (f.type === "longtext" ? " w4" : " w2") + '">' + esc(f.label) + (f.required ? " *" : "") + ctl(f) + "</label>").join("") + '</div><datalist id="names">' + names.map(n => '<option value="' + esc(n) + '">').join("") + '</datalist><div class="btns" style="margin-top:14px"><button class="btn primary" data-act="r-save">Save</button><button class="btn" data-act="r-cancel">Cancel</button>' + (r ? '<button class="btn danger" data-act="r-delete">Delete</button>' : "") + "</div></div>";
}
function viewList(a, recs) {
  const spec = a.spec, q = search.trim().toLowerCase(), core = [spec.titleField, spec.stageField, spec.ownerField, spec.dueField].filter(Boolean);
  const cols = [...core.map(k => field(spec, k)), ...spec.fields.filter(f => !core.includes(f.key) && f.type !== "longtext").slice(0, 3)].filter(Boolean);
  let list = recs.filter(r => !q || JSON.stringify(Object.values(r.v)).toLowerCase().includes(q));
  list.sort((x, y) => (isDone(spec, x) - isDone(spec, y)) || String(x.v[spec.dueField] || "9999").localeCompare(String(y.v[spec.dueField] || "9999")) || String(y.at).localeCompare(String(x.at)));
  let h = '<div class="form" style="margin-bottom:12px"><label class="f w2">Find<input type="search" id="search" value="' + esc(search) + '" placeholder="Any word"></label></div>';
  if (!list.length) return h + '<div class="panel empty" id="tbl">' + (recs.length ? "No record matches." : "No records yet." + (canWrite ? " Add the first one." : "")) + "</div>";
  return h + '<div class="scroll" id="tbl"><table class="tbl"><thead><tr>' + cols.map(f => "<th>" + esc(f.label) + "</th>").join("") + "</tr></thead><tbody>" + list.map(r => '<tr data-r="' + esc(r.id) + '">' + cols.map(f => { const c = show(f, r.v[f.key]); return '<td class="' + (f.type === "number" || f.type === "money" ? "num" : "") + '">' + (f.key === spec.titleField ? "<b>" + (c || "(untitled)") + "</b>" : f.key === spec.stageField && c ? '<span class="chip' + (isDone(spec, r) ? " ok" : "") + '">' + c + "</span>" : f.key === spec.dueField && isOver(spec, r) ? '<span class="chip over">' + c + "</span>" : c) + "</td>"; }).join("") + "</tr>").join("") + "</tbody></table></div>";
}
function viewBoard(a, recs) {
  const spec = a.spec, st = field(spec, spec.stageField); if (!st) return '<div class="panel empty">This app has no stage field. Add a Choice field on the Design tab and mark it as the stage.</div>';
  const cols = [...st.options, ""].map(o => [o, recs.filter(r => (r.v[st.key] || "") === o)]).filter(c => c[0] !== "" || c[1].length);
  return '<div class="board">' + cols.map(([o, rs]) => '<div class="bcol"><h4><span>' + esc(o || "No stage") + "</span><span>" + rs.length + "</span></h4>" + rs.map(r => '<div class="bcard"><div class="t" data-r="' + esc(r.id) + '">' + (esc(r.v[spec.titleField]) || "(untitled)") + '</div><div class="m">' + [spec.ownerField && esc(r.v[spec.ownerField] || ""), spec.dueField && r.v[spec.dueField] ? (isOver(spec, r) ? '<b style="color:var(--behind)">Overdue ' + esc(fmtDate(r.v[spec.dueField])) + "</b>" : esc(fmtDate(r.v[spec.dueField]))) : ""].filter(Boolean).join(" · ") + "</div>" + (canWrite ? '<select data-move="' + esc(r.id) + '" aria-label="Move to stage">' + st.options.map(x => "<option" + (x === o ? " selected" : "") + ">" + esc(x) + "</option>").join("") + (o === "" ? '<option selected value="">Move to…</option>' : "") + "</select>" : "") + "</div>").join("") + "</div>").join("") + "</div>";
}
function slackSummary(a, s) { const L = ["*" + a.spec.name + "* · " + fmtDate(today()), s.total + " records · " + s.open + " open" + (s.overdue ? " · " + s.overdue + " overdue" : "")]; if (s.stage.length) L.push("", ...s.stage.map(x => "• " + x[0] + ": " + x[1])); if (s.owners.length) L.push("", "*By owner*", ...s.owners.map(x => "• " + x[0] + ": " + x[1])); return L.join("\n"); }
function viewSummary(a, recs) {
  const s = F.summarize(a.spec, recs, today()), mx = Math.max(1, ...s.stage.map(x => x[1])), mo = Math.max(1, ...s.owners.map(x => x[1]));
  let h = '<div class="sec"><div class="stat"><div><b>' + s.total + "</b><span>Records</span></div><div><b>" + s.open + "</b><span>Open</span></div><div><b>" + s.done + "</b><span>Finished</span></div><div><b>" + s.overdue + "</b><span>Overdue</span></div></div></div><div class=\"cols\"><div>";
  if (s.stage.length) h += '<div class="sec"><h3>By stage</h3><div class="panel">' + s.stage.map(x => '<div class="bar"><span>' + esc(x[0]) + '</span><i style="width:' + Math.round(x[1] / mx * 100) + '%"></i><b>' + x[1] + "</b></div>").join("") + "</div></div>";
  if (s.owners.length) h += '<div class="sec"><h3>By owner</h3><div class="panel">' + s.owners.map(x => '<div class="bar"><span>' + esc(x[0]) + '</span><i style="width:' + Math.round(x[1] / mo * 100) + '%"></i><b>' + x[1] + "</b></div>").join("") + "</div></div>";
  if (s.sums.length) h += '<div class="sec"><h3>Totals</h3><div class="panel"><dl class="kv">' + s.sums.map(x => "<dt>" + esc(x.label) + "</dt><dd>" + esc(x.type === "money" ? money(x.total) : x.total.toLocaleString()) + "</dd>").join("") + "</dl></div></div>";
  h += '</div><div><div class="sec"><h3>Before you share it</h3><div class="panel">' + checks(a.spec, recs.length) + '</div></div><div class="sec"><h3>Take it with you</h3><div class="panel"><div class="btns"><button class="btn" data-act="copy-slack">Copy summary for Slack</button><button class="btn" data-act="copy-csv">Copy all rows for Sheets</button><button class="btn" data-act="copy-brief">Copy build brief for Claude</button></div><p class="note" style="margin:10px 0 0">The build brief is for when this tracker needs to become its own app. Paste it into your REA thread.</p></div></div></div></div>';
  return h;
}
function viewDesign(a) {
  if (!canDesign) return '<div class="panel empty">Only the owner and editors can change the design.</div>';
  const d = design, role = (label, key, type) => '<label class="f">' + label + '<select data-role="' + key + '"><option value="">None</option>' + d.fields.filter(f => f.type === type).map(f => '<option value="' + esc(f.key) + '"' + (d[key] === f.key ? " selected" : "") + ">" + esc(f.label) + "</option>").join("") + "</select></label>";
  const st = d.fields.find(f => f.key === d.stageField);
  let h = "";
  if (sample) h += '<div class="sec"><h3>Change it by describing</h3><div class="panel"><label class="f">What should change?<textarea id="change" rows="2" placeholder="Add a yes/no field for whether the welcome call happened, and a stage called On hold.">' + esc(change) + '</textarea></label><div class="btns" style="margin-top:10px"><button class="btn" data-act="d-change"' + (busy ? " disabled" : "") + ">" + (busy || "Draft the change") + "</button></div>" + (diff ? '<p class="note" style="margin:10px 0 0">Drafted below, not saved yet. ' + esc([diff.added.length ? "Added: " + diff.added.join(", ") + "." : "", diff.removed.length ? "Removed: " + diff.removed.join(", ") + "." : "", diff.retyped.length ? "Changed type: " + diff.retyped.join(", ") + "." : ""].filter(Boolean).join(" ") || "No field changes.") + "</p>" : "") + "</div></div>";
  h += '<div class="sec"><h3>Fields</h3><div class="panel"><div class="form" style="margin-bottom:14px"><label class="f w2">App name<input type="text" data-d="name" value="' + esc(d.name) + '"></label><label class="f w2">What it is for<input type="text" data-d="purpose" value="' + esc(d.purpose) + '"></label></div>' +
    d.fields.map((f, i) => '<div class="frow' + (F.sensitive(f.label) ? " bad" : "") + '" data-i="' + i + '"><input type="text" data-fl value="' + esc(f.label) + '" aria-label="Field name"><select data-ft aria-label="Type">' + Object.keys(TYPES).map(k => '<option value="' + k + '"' + (f.type === k ? " selected" : "") + ">" + TYPES[k] + "</option>").join("") + "</select>" + (f.type === "select" ? '<input type="text" data-fo value="' + esc((f.options || []).join(", ")) + '" placeholder="Choices, separated by commas" aria-label="Choices">' : '<span data-fo></span>') + '<button class="x" data-act="d-rm" aria-label="Remove field">×</button></div>').join("") +
    '<div class="btns"><button class="btn small" data-act="d-add">Add a field</button></div><div class="form" style="margin-top:16px">' + role("Stage", "stageField", "select") + role("Owner", "ownerField", "person") + role("Deadline", "dueField", "date") + (st ? '<label class="f">Finished when stage is<input type="text" data-d="done" value="' + esc(d.doneOptions.join(", ")) + '" placeholder="Done, Closed"></label>' : "") + "</div>" +
    '<div style="margin-top:14px">' + checks(F.cleanSpec(d), 0) + '</div><div class="btns" style="margin-top:14px"><button class="btn primary" data-act="d-save">Save design</button><button class="btn" data-act="d-reset">Undo changes</button></div><p class="note" style="margin:10px 0 0">Removing a field hides its values; they are not erased from existing records. Renaming keeps them.</p></div></div>';
  return h + '<div class="btns"><button class="btn danger" data-act="d-delete">Delete this app and its records</button></div>';
}
function viewApp(id) {
  const a = apps.get(id), recs = recsOf(id), r = editing && editing !== "new" ? records.get(editing) : null;
  let h = '<div class="h"><h2>' + esc(a.spec.name) + '</h2></div><p class="sub">' + esc(a.spec.purpose) + '</p><div class="btns" style="margin-bottom:16px;justify-content:space-between"><div class="seg" role="group" aria-label="View">' + [["list", "List"], ["board", "Board"], ["summary", "Summary"]].concat(canDesign ? [["design", "Design"]] : []).map(x => '<button data-tab="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '">' + x[1] + "</button>").join("") + "</div>" + (canWrite && tab !== "design" ? '<button class="btn primary" data-act="r-new">Add record</button>' : "") + "</div>";
  if (editing && tab !== "design") h += recordForm(a, r);
  return h + (tab === "board" ? viewBoard(a, recs) : tab === "summary" ? viewSummary(a, recs) : tab === "design" ? viewDesign(a) : viewList(a, recs));
}

/* ---------- render ---------- */
let wait = false;
const typing = () => { const el = document.activeElement; return el && main.contains(el) && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.type !== "checkbox"; };
function schedule() { if (typing()) { wait = true; return; } render(); }
function render() {
  wait = false; const r = route(); renderNav(r);
  if (r.v === "app" && tab === "design" && !design) design = JSON.parse(JSON.stringify(apps.get(r.id).spec));
  main.innerHTML = (sessionOnly ? '<div class="banner">Storage is not available in this view, so apps last only until you close the page.</div>' : !canWrite && loaded ? '<div class="banner">You have view access. You can read these apps but not change them.</div>' : "") + (r.v === "app" ? viewApp(r.id) : r.v === "new" ? viewNew() : viewApps());
}
const cur = () => { const r = route(); return r.v === "app" ? apps.get(r.id) : null; };

/* ---------- actions ---------- */
function sampleErr(e) { const c = e && e.code; return c === "not_granted" ? "Claude was not allowed for this page." : c === "rate_limited" ? "You have hit a usage limit. Try again later." : c === "invalid_json" ? "The design came back unreadable. Try again." : "Claude could not be reached. Try again."; }
async function doDescribe() {
  if (describe.trim().length < 12) return toast("Say a little more about what to track."); busy = "Designing…"; render();
  try { pending = { spec: F.cleanSpec(await sample.json(F.describePrompt(describe.trim().slice(0, 4000)))), records: [], skipped: 0 }; } catch (e) { toast(sampleErr(e)); }
  busy = ""; render(); scrollTo(0, 0);
}
async function doChange() {
  if (change.trim().length < 6) return toast("Describe the change."); busy = "Drafting…"; render();
  try { const m = F.mergeEdit(F.cleanSpec(design), await sample.json(F.editPrompt(F.cleanSpec(design), change.trim().slice(0, 2000)))); design = m.spec; diff = m; change = ""; } catch (e) { toast(sampleErr(e)); }
  busy = ""; render();
}
async function createPending() {
  const p = pending, a = { id: uid("a"), spec: p.spec, at: new Date().toISOString(), by: me }; busy = "Creating…"; render();
  await saveApp(a); const now = new Date().toISOString();
  for (let i = 0; i < p.records.length; i++) { const r = { id: uid("r") + i.toString(36), app: a.id, v: p.records[i], by: me, at: now }; records.set(r.id, r); if (db) { try { await write("records/" + r.id, { app: r.app, v: r.v, by: r.by, at: r.at, up: now }); } catch (e) { break; } } }
  busy = ""; pending = null; describe = ""; csvText = ""; tab = "list"; editing = null; location.hash = "a-" + a.id; render(); toast("App created" + (p.records.length ? " with " + p.records.length + " rows" : ""));
}
function readForm(a) {
  const v = {}, form = document.getElementById("rform"); let miss = "";
  for (const f of a.spec.fields) { const el = form.querySelector('[data-k="' + f.key + '"]'); if (!el) continue; let x = f.type === "check" ? el.checked : el.value.trim();
    if (f.type === "number" || f.type === "money") { if (x !== "") { const n = F.toNum(x); if (n == null) { miss = f.label + " needs a number."; continue; } x = n; } }
    if (f.type === "link" && x && !/^https:\/\//.test(x)) { miss = f.label + " needs a link that starts with https://"; continue; }
    if (f.required && (x === "" || x == null)) miss = miss || f.label + " is required."; if (x !== "") v[f.key] = x; }
  return { v, miss };
}
function syncDesign() {
  main.querySelectorAll(".frow").forEach(row => { const f = design.fields[+row.dataset.i]; if (!f) return; f.label = row.querySelector("[data-fl]").value; f.type = row.querySelector("[data-ft]").value; const o = row.querySelector("input[data-fo]"); if (f.type === "select") f.options = o ? o.value.split(",").map(s => s.trim()).filter(Boolean) : f.options || ["First", "Second"]; else delete f.options; });
  main.querySelectorAll("[data-d]").forEach(el => { if (el.dataset.d === "done") design.doneOptions = el.value.split(",").map(s => s.trim()).filter(Boolean); else design[el.dataset.d] = el.value; });
  main.querySelectorAll("[data-role]").forEach(el => { design[el.dataset.role] = el.value; });
}
main.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "describe") describe = el.value; else if (el.id === "csv") csvText = el.value; else if (el.id === "change") change = el.value;
  else if (el.id === "p-name" && pending) pending.spec.name = el.value; else if (el.id === "p-purpose" && pending) pending.spec.purpose = el.value;
  else if (el.id === "search") { search = el.value; const a = cur(); if (a) { const t = document.createElement("div"); t.innerHTML = viewList(a, recsOf(a.id)); const x = document.getElementById("tbl"), y = t.querySelector("#tbl"); if (x && y) x.replaceWith(y); } }
});
main.addEventListener("change", e => {
  const el = e.target, a = cur();
  if (el.dataset.move && a) { const r = records.get(el.dataset.move); if (r) { r.v[a.spec.stageField] = el.value; saveRecord(r); render(); } }
  else if (a && tab === "design" && (el.matches("[data-ft],[data-role]"))) { syncDesign(); render(); }
});
main.addEventListener("focusout", () => setTimeout(() => { if (wait && !typing()) render(); }, 60));
main.addEventListener("click", e => {
  const t = e.target.closest("button,[data-r]"); if (!t) return; const a = cur(), act = t.dataset.act;
  if (t.dataset.tab) { if (tab === "design") { design = null; diff = null; } tab = t.dataset.tab; editing = null; render(); }
  else if (t.dataset.bp) { const b = F.BLUEPRINTS.find(x => x.id === t.dataset.bp); pending = { spec: F.cleanSpec(b.spec), records: [], skipped: 0 }; render(); scrollTo(0, 0); }
  else if (t.dataset.r && !act) { if (!canWrite) return; editing = t.dataset.r; render(); scrollTo(0, 0); }
  else if (act === "describe") doDescribe();
  else if (act === "csv") { const r = F.specFromCsv(csvText, "Imported list"); if (!r) return toast("Paste at least a header row and one data row."); pending = r; render(); scrollTo(0, 0); }
  else if (act === "p-strip" && pending) { pending.spec = F.cleanSpec(Object.assign({}, pending.spec, { fields: pending.spec.fields.filter(f => !F.sensitive(f.label)) })); const keep = new Set(pending.spec.fields.map(f => f.key)); pending.records.forEach(v => Object.keys(v).forEach(k => { if (!keep.has(k)) delete v[k]; })); render(); }
  else if (act === "p-create" && pending) createPending();
  else if (act === "p-discard") { pending = null; render(); }
  else if (act === "r-new") { editing = "new"; render(); scrollTo(0, 0); }
  else if (act === "r-cancel") { editing = null; render(); }
  else if (act === "r-save" && a) { const f = readForm(a); if (f.miss) return toast(f.miss); const old = editing !== "new" && records.get(editing); const r = old ? Object.assign(old, { v: Object.assign({}, old.v, f.v) }) : { id: uid("r"), app: a.id, v: f.v, by: me, at: new Date().toISOString() }; if (old) a.spec.fields.forEach(x => { if (!(x.key in f.v)) delete r.v[x.key]; }); saveRecord(r); editing = null; render(); toast("Saved"); }
  else if (act === "r-delete" && a) { if (!t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Tap again to delete"; return; } const id = editing; records.delete(id); write("records/" + id, null).catch(() => {}); editing = null; render(); }
  else if (act === "copy-slack" && a) copy(slackSummary(a, F.summarize(a.spec, recsOf(a.id), today())), t);
  else if (act === "copy-csv" && a) copy(F.toCsv(a.spec, recsOf(a.id)), t);
  else if (act === "copy-brief" && a) copy(F.buildBrief(a.spec, recsOf(a.id).length), t);
  else if (act === "d-change") { syncDesign(); doChange(); }
  else if (act === "d-add") { syncDesign(); let k = "field_" + (design.fields.length + 1); while (design.fields.some(f => f.key === k)) k += "x"; design.fields.push({ key: k, label: "New field", type: "text" }); render(); }
  else if (act === "d-rm") { syncDesign(); design.fields.splice(+t.closest(".frow").dataset.i, 1); render(); }
  else if (act === "d-reset") { design = null; diff = null; render(); }
  else if (act === "d-save" && a) { syncDesign(); const m = F.mergeEdit(a.spec, Object.assign({}, design, { fields: design.fields.map(f => Object.assign({}, f)) })); if (hasStop(m.spec)) return toast("Remove the flagged fields first."); if (m.spec.fields.length < 1) return toast("Keep at least one field."); a.spec = m.spec; saveApp(a); design = null; diff = null; render(); toast("Design saved"); }
  else if (act === "d-delete" && a) { if (!t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Tap again to delete everything in this app"; return; } recsOf(a.id).forEach(r => { records.delete(r.id); write("records/" + r.id, null).catch(() => {}); }); apps.delete(a.id); write("apps/" + a.id, null).catch(() => {}); design = null; tab = "list"; location.hash = "apps"; render(); toast("Deleted"); }
});
addEventListener("hashchange", () => { editing = null; design = null; diff = null; search = ""; if (route().v !== "app") tab = "list"; render(); scrollTo(0, 0); });

/* ---------- boot ---------- */
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ describe, csvText, tab }));
async function boot() {
  render();
  const use = window.claude && window.claude.use ? n => window.claude.use(n).catch(() => null) : () => Promise.resolve(null);
  use("sample").then(s => { sample = s; schedule(); });
  const user = await use("user");
  if (user) { try { me = (await user.id()) || ""; } catch (e) {} try { const w = await user.can("data.write"); canWrite = w !== false; } catch (e) {} try { canDesign = !!(await user.canEdit()); } catch (e) {} }
  db = await use("db");
  if (!db) { sessionOnly = true; loaded = true; canWrite = true; canDesign = true; connEl.textContent = ""; schedule(); return; }
  connEl.textContent = "Connecting…"; let got = 0; const timer = setTimeout(() => { if (!loaded) connEl.textContent = "Still connecting…"; }, 10000);
  const ready = s => { if (!s.metadata || !s.metadata.fromCache) { got++; if (got >= 2) { loaded = true; clearTimeout(timer); connEl.textContent = "Shared with whoever can open this page · saved"; } } schedule(); };
  const fail = e => { clearTimeout(timer); loaded = true; connEl.textContent = "Storage error"; toast("Could not load: " + ((e && e.message) || "")); schedule(); };
  db.collection("apps").onSnapshot(s => { const m = new Map(); for (const d of s.docs) { if (!d.exists) continue; const v = d.data(); if (v && v.spec) m.set(d.id, { id: d.id, spec: F.cleanSpec(JSON.parse(JSON.stringify(v.spec))), at: v.at || "", by: v.by || "" }); } apps = m; ready(s); }, fail);
  db.collection("records").onSnapshot(s => { const m = new Map(); for (const d of s.docs) { if (!d.exists) continue; const v = d.data(); if (v && v.app) m.set(d.id, { id: d.id, app: String(v.app), v: Object.assign({}, v.v), by: v.by || "", at: v.at || "", up: v.up || "" }); } records = m; ready(s); }, fail);
}
if (hot && hot.ready) hot.ready(d => { if (d && typeof d === "object") { describe = d.describe || ""; csvText = d.csvText || ""; } boot(); }); else boot();
})();
