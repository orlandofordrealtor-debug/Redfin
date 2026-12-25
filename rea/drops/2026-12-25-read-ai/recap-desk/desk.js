/* Recap Desk UI. Private per viewer: every recap lives under the viewer's own data/users/<id> path.
   The transcript is used to build the recap and is never stored. */
(function () {
"use strict";
const C = window.DESK, TYPES = C.TYPES;
const main = document.getElementById("main"), nav = document.getElementById("nav"), connEl = document.getElementById("conn"), toastEl = document.getElementById("toast");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => ymd(new Date());
const fmtDate = s => { if (!s) return ""; const d = new Date(s + "T12:00:00"); return isNaN(d) ? s : d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); };
const slug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const same = (a, b) => slug(a) !== "" && slug(a) === slug(b);
const first = s => String(s || "").trim().split(/\s+/)[0] || "";

/* ---------- state ---------- */
let meetings = new Map(), loaded = false, sessionOnly = false;
let settings = { myName: "", targets: {} };
let draft = newDraft(), built = null, busy = "", askState = { q: "", a: "", busy: false };
let cal = { state: "idle", events: [], msg: "" };
let tq = { state: "idle", list: [], msg: "" };
let filter = "open", search = "", prepOpen = "";
let db = null, base = "", sample = null, mcp = null, dict = null, listening = false;

function newDraft() { return { title: "", type: "1on1", date: today(), people: "", emails: [], source: "transcript", consent: "", text: "", link: "" }; }
function meName() { return settings.myName || "Me"; }
function isMe(name) { const n = slug(name); if (!n) return false; return n === "me" || n === slug(meName()) || (settings.myName && slug(first(name)) === slug(first(settings.myName))); }
function target(type) { const t = settings.targets && settings.targets[type]; return typeof t === "number" ? t : TYPES[type] ? TYPES[type].target : null; }
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove("on"), 2600); }
function sorted() { return [...meetings.values()].sort((a, b) => (a.date === b.date ? String(b.createdAt).localeCompare(String(a.createdAt)) : String(b.date).localeCompare(String(a.date)))); }
function allActions() { const out = []; for (const m of meetings.values()) for (const a of m.actions || []) out.push({ m, a }); return out; }
function overdue(a) { return !a.done && a.due && a.due < today(); }
function openMine() { return allActions().filter(x => !x.a.done && isMe(x.a.owner)); }

/* ---------- storage ---------- */
const queue = new Map();
function write(id, data) {
  if (!db) return Promise.resolve();
  const path = base + "/" + id, prev = queue.get(path) || Promise.resolve();
  const p = prev.catch(() => {}).then(() => db.doc(path).set(data)).catch(e => {
    const code = e && e.code;
    if (code === "unavailable") return new Promise(r => setTimeout(r, 500 + Math.random() * 600)).then(() => db.doc(path).set(data));
    toast(code === "quota_exceeded" ? "Storage is full. Delete old recaps to free space." : "Save failed: " + ((e && e.message) || "unknown")); throw e;
  });
  queue.set(path, p); return p;
}
function saveMeeting(m) { m.updatedAt = new Date().toISOString(); meetings.set(m.id, m); return write(m.id, m).catch(() => {}); }
let saveT = new Map();
function saveSoon(m) { meetings.set(m.id, m); clearTimeout(saveT.get(m.id)); saveT.set(m.id, setTimeout(() => { saveT.delete(m.id); saveMeeting(m); }, 600)); }
function saveSettings() { if (db) write("settings", Object.assign({ kind: "settings" }, settings)).catch(() => {}); try { localStorage.setItem("recap-desk-settings", JSON.stringify(settings)); } catch (e) {} }
function setConn(text) { connEl.textContent = text; }

/* ---------- copy ---------- */
function copy(text, btn) {
  const ok = () => { if (!btn) return toast("Copied"); const o = btn.textContent; btn.textContent = "Copied"; btn.classList.add("done"); setTimeout(() => { btn.textContent = o; btn.classList.remove("done"); }, 1500); };
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Copy is blocked here. Select the text and copy it."); } ta.remove(); };
  try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); }
}

/* ---------- text builders (deterministic, from the stored recap only) ---------- */
function actionLine(a) { return "• " + (a.owner ? a.owner + ": " : "") + a.text + (a.due ? " (by " + fmtDate(a.due) + ")" : ""); }
function slackRecap(m) {
  const L = ["*" + m.title + "* · " + fmtDate(m.date)];
  if ((m.summary || []).length) L.push("", ...m.summary.map(s => "• " + s));
  if ((m.decisions || []).length) L.push("", "*Decided*", ...m.decisions.map(d => "• " + d.text));
  const open = (m.actions || []).filter(a => !a.done); if (open.length) L.push("", "*Who owes what*", ...open.map(actionLine));
  const q = (m.questions || []).filter(x => !x.answered); if (q.length) L.push("", "*Still open*", ...q.map(x => "• " + x.text));
  return L.join("\n");
}
function ledgerBrief(m) {
  const open = (m.actions || []).filter(a => !a.done);
  return ["Post to the Work Ledger as reported, not verified.", "Source: Recap Desk · " + m.title + " · " + m.date, "People: " + (m.people || []).join(", "), "", "Items:", ...open.map(a => "- " + a.text + " | owner: " + (a.owner || "unassigned") + " | due: " + (a.due || "none")), "", "Decisions:", ...((m.decisions || []).map(d => "- " + d.text)), "", "Open questions:", ...((m.questions || []).filter(q => !q.answered).map(q => "- " + q.text))].join("\n");
}
function personData(name) {
  const ms = sorted().filter(m => (m.people || []).some(p => same(p, name)) || (m.actions || []).some(a => same(a.owner, name)));
  const theirs = [], mine = [];
  for (const m of ms) for (const a of m.actions || []) { if (a.done) continue; if (same(a.owner, name)) theirs.push({ m, a }); else if (isMe(a.owner)) mine.push({ m, a }); }
  return { name, ms, theirs, mine, last: ms[0] };
}
function prepBrief(name) {
  const p = personData(name), L = ["Prep for " + name + " · built " + fmtDate(today()) + " from " + p.ms.length + " recap" + (p.ms.length === 1 ? "" : "s")];
  if (p.last) { L.push("", "Last met: " + fmtDate(p.last.date) + " · " + p.last.title); (p.last.summary || []).slice(0, 3).forEach(s => L.push("• " + s)); }
  L.push("", name + " owes:"); (p.theirs.length ? p.theirs : [null]).forEach(x => L.push(x ? actionLine(x.a).replace(x.a.owner + ": ", "") + (overdue(x.a) ? " — OVERDUE" : "") : "• Nothing open"));
  L.push("", "I owe " + first(name) + ":"); (p.mine.length ? p.mine : [null]).forEach(x => L.push(x ? actionLine(x.a).replace(x.a.owner + ": ", "") + (overdue(x.a) ? " — OVERDUE" : "") : "• Nothing open"));
  if (p.last && p.last.coaching && (p.last.coaching.gap || p.last.coaching.next)) L.push("", "From my last coaching note: " + [p.last.coaching.gap, p.last.coaching.next].filter(Boolean).join(" Next time: "));
  const q = p.ms.flatMap(m => (m.questions || []).filter(x => !x.answered).map(x => x.text)).slice(0, 4); if (q.length) L.push("", "Still open:", ...q.map(x => "• " + x));
  return L.join("\n");
}
function nudge(name) { const p = personData(name); return ["Hi " + first(name) + ", checking in on what we agreed:", ...p.theirs.map(x => actionLine(x.a).replace(x.a.owner + ": ", "")), "", "Where does each one stand? Tell me what you need from me."].join("\n"); }
function people() {
  const names = new Map();
  for (const m of meetings.values()) for (const n of [...(m.people || []), ...(m.actions || []).map(a => a.owner)]) { if (!n || isMe(n)) continue; const k = slug(n); if (k && !names.has(k)) names.set(k, n); }
  return [...names.values()].map(personData).sort((a, b) => (b.theirs.length + b.mine.length) - (a.theirs.length + a.mine.length) || a.name.localeCompare(b.name));
}

/* ---------- views ---------- */
function route() { const h = (location.hash || "#today").slice(1); if (h.indexOf("m-") === 0 && meetings.has(h.slice(2))) return { v: "m", id: h.slice(2) }; if (h.indexOf("p-") === 0) return { v: "p", id: h.slice(2) }; return { v: ["today", "new", "commitments", "people", "recaps", "setup"].indexOf(h) >= 0 ? h : "today" }; }
function renderNav(r) {
  const openN = allActions().filter(x => !x.a.done).length, cur = r.v === "m" ? "recaps" : r.v === "p" ? "people" : r.v;
  nav.innerHTML = [["today", "Today"], ["new", "New recap"], ["commitments", "Commitments" + (openN ? '<span class="n">' + openN + "</span>" : "")], ["people", "People"], ["recaps", "Recaps"], ["setup", "Setup"]]
    .map(x => '<a href="#' + x[0] + '"' + (cur === x[0] ? ' aria-current="page"' : "") + ">" + x[1] + "</a>").join("");
}
function chipDue(a) { return a.done ? '<span class="chip ok">Done</span>' : overdue(a) ? '<span class="chip over">Overdue · ' + esc(fmtDate(a.due)) + "</span>" : a.due ? '<span class="chip">Due ' + esc(fmtDate(a.due)) + "</span>" : '<span class="chip warn">No date</span>'; }
function actionRowLite(x) { return '<div class="row"><input type="checkbox" data-done="' + esc(x.m.id) + "|" + esc(x.a.id) + '"' + (x.a.done ? " checked" : "") + ' aria-label="Mark done" style="width:18px;height:18px;margin-top:3px;accent-color:var(--accent)"><div class="grow"><div class="t">' + esc(x.a.text) + '</div><div class="m">' + esc(x.a.owner || "Unassigned") + ' · <a href="#m-' + esc(x.m.id) + '">' + esc(x.m.title) + "</a> · " + esc(fmtDate(x.m.date)) + "</div></div>" + chipDue(x.a) + "</div>"; }
function meetingRow(m) { const open = (m.actions || []).filter(a => !a.done).length; return '<a class="row" href="#m-' + esc(m.id) + '"><div class="when">' + esc(fmtDate(m.date)) + '</div><div class="grow"><div class="t">' + esc(m.title) + '</div><div class="m">' + esc((TYPES[m.type] || TYPES.other).label) + ((m.people || []).length ? " · " + esc(m.people.join(", ")) : "") + "</div></div>" + (open ? '<span class="chip">' + open + " open</span>" : "") + "</a>"; }

function viewToday() {
  const mine = openMine().sort((a, b) => String(a.a.due || "9999").localeCompare(String(b.a.due || "9999"))), od = allActions().filter(x => overdue(x.a)).length, wk = ymd(new Date(Date.now() - 7 * 864e5));
  let h = '<div class="h"><h2>' + esc(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })) + "</h2></div>";
  h += '<div class="sec"><div class="stat"><div><b>' + mine.length + "</b><span>I owe</span></div><div><b>" + allActions().filter(x => !x.a.done && !isMe(x.a.owner)).length + "</b><span>Owed to me</span></div><div><b>" + od + "</b><span>Overdue</span></div><div><b>" + sorted().filter(m => m.date >= wk).length + "</b><span>Recaps, last 7 days</span></div></div></div>";
  h += '<div class="sec"><h3>On the calendar</h3>';
  if (!mcp) h += '<div class="panel note">Calendar is not available in this view. Start a recap by hand with New recap.</div>';
  else if (cal.state === "idle") h += '<div class="panel"><div class="btns"><button class="btn" data-act="cal">Show today and tomorrow</button></div><p class="note" style="margin:8px 0 0">Reads your Google Calendar so each meeting gets a prep brief and a one-tap recap. Nothing is written to your calendar.</p></div>';
  else if (cal.state === "loading") h += '<div class="panel note">Reading your calendar…</div>';
  else if (cal.state === "error") h += '<div class="panel note">' + esc(cal.msg) + ' <button class="link" data-act="cal">Try again</button></div>';
  else if (!cal.events.length) h += '<div class="panel note">Nothing on the calendar today or tomorrow.</div>';
  else h += '<div class="list">' + cal.events.map(ev => {
    const names = ev.people, prep = prepOpen === ev.id;
    return '<div class="row" style="flex-wrap:wrap"><div class="when">' + esc(ev.when) + '</div><div class="grow"><div class="t">' + esc(ev.title) + '</div><div class="m">' + esc(ev.day) + (names.length ? " · " + esc(names.slice(0, 5).join(", ")) + (names.length > 5 ? " +" + (names.length - 5) : "") : "") + '</div></div><div class="btns">' + (names.length ? '<button class="btn small" data-prep="' + esc(ev.id) + '">' + (prep ? "Hide prep" : "Prep") + "</button>" : "") + '<button class="btn small" data-recap="' + esc(ev.id) + '">Recap</button></div>' +
      (prep ? '<pre class="answer" style="flex-basis:100%;margin:10px 0 0;font:inherit">' + esc(names.map(prepBrief).join("\n\n———\n\n")) + "</pre>" : "") + "</div>";
  }).join("") + "</div>";
  h += "</div>";
  h += '<div class="sec"><h3>I owe</h3>' + (mine.length ? '<div class="list">' + mine.slice(0, 8).map(actionRowLite).join("") + "</div>" : '<div class="panel empty">' + (meetings.size ? "Nothing open on your side." : "No recaps yet. Open New recap, paste a transcript or speak a two-minute debrief, and your commitments land here.") + "</div>") + "</div>";
  const rec = sorted().slice(0, 5);
  if (rec.length) h += '<div class="sec"><h3>Latest recaps</h3><div class="list">' + rec.map(meetingRow).join("") + "</div></div>";
  else h += '<div class="btns"><a class="btn primary" href="#new">New recap</a></div>';
  return h;
}

function sourceReadout() {
  if (!draft.text.trim()) return "";
  const p = C.parseTranscript(draft.text), n = p.words.toLocaleString();
  if (draft.source !== "transcript") return n + " words.";
  return p.labeled ? "Found " + p.speakers.length + " speakers (" + p.speakers.slice(0, 4).join(", ") + (p.speakers.length > 4 ? "…" : "") + "), " + n + " words" + (p.minutes ? ", about " + p.minutes + " min" : "") + "." : n + " words. No speaker labels found, so talk share will be skipped. Lines like \"Name: what they said\" turn it on.";
}
function tactiqBlock() {
  if (tq.state === "idle") return '<button class="btn small" data-act="tq">Pull a transcript from Tactiq</button>';
  if (tq.state === "loading") return '<span class="note">' + esc(tq.msg || "Reading Tactiq…") + "</span>";
  if (tq.state === "error") return '<span class="note">' + esc(tq.msg) + ' <button class="link" data-act="tq">Try again</button></span>';
  if (!tq.list.length) return '<span class="note">Tactiq has no recent meetings.</span>';
  return '<div class="list">' + tq.list.map(m => '<div class="row"><div class="when">' + esc(fmtDate(m.date)) + '</div><div class="grow"><div class="t">' + esc(m.title) + '</div><div class="m">' + (m.minutes ? m.minutes + " min · " : "") + esc(m.people.slice(0, 4).join(", ")) + (m.people.length > 4 ? " +" + (m.people.length - 4) : "") + '</div></div><button class="btn small" data-tq="' + esc(m.id) + '">Use</button></div>').join("") + '</div><p class="note" style="margin:6px 0 0">Your 12 most recent. Choosing one loads its transcript below; nothing is saved until you save the recap. <button class="link" data-act="tq-hide">Hide</button></p>';
}
function viewNew() {
  if (built) return viewMeeting(built, true);
  const T = TYPES[draft.type], src = draft.source;
  const ph = src === "transcript" ? "Paste the transcript. Lines like \"Name: what they said\" or a Zoom, Meet, or Teams export all work." : src === "debrief" ? "Tap the mic and talk for a minute or two: who was there, what was decided, who owes what by when, what you would do differently." : "Type or paste your notes. Rough is fine.";
  let h = '<div class="h"><h2>New recap</h2></div><p class="sub">Three ways in, none of them a recording bot: a transcript you already have, your own notes, or a spoken debrief after the meeting.</p>';
  h += '<div class="panel"><div class="form">' +
    '<label class="f w2">Meeting<input type="text" id="d-title" value="' + esc(draft.title) + '" placeholder="Leave blank and it will be titled for you"></label>' +
    '<label class="f">Type<select id="d-type">' + Object.keys(TYPES).map(k => '<option value="' + k + '"' + (draft.type === k ? " selected" : "") + ">" + esc(TYPES[k].label) + "</option>").join("") + "</select></label>" +
    '<label class="f">Date<input type="date" id="d-date" value="' + esc(draft.date) + '"></label>' +
    '<label class="f w4">People, separated by commas<input type="text" id="d-people" value="' + esc(draft.people) + '" placeholder="Names as they appear in the transcript"></label>' +
    '<div class="w4"><div class="seg" role="group" aria-label="Source">' + [["transcript", "Transcript"], ["notes", "My notes"], ["debrief", "Spoken debrief"]].map(x => '<button data-src="' + x[0] + '" aria-pressed="' + (src === x[0]) + '">' + x[1] + "</button>").join("") + "</div></div>";
  if (src === "transcript" && mcp) h += '<div class="w4">' + tactiqBlock() + "</div>";
  if (src === "transcript") h += '<label class="f w4">Recording consent<select id="d-consent"><option value="">Choose one</option>' + [["yes", "Everyone on it knew it was being recorded or transcribed"], ["unsure", "I am not sure everyone knew"]].map(x => '<option value="' + x[0] + '"' + (draft.consent === x[0] ? " selected" : "") + ">" + x[1] + "</option>").join("") + "</select></label>";
  if (src === "transcript" && draft.consent === "unsure") h += '<div class="banner w4" style="margin:0">Stop here. California requires every party\'s consent to record a confidential conversation. Use My notes or Spoken debrief for this meeting instead, and check with your broker or legal team before using the recording.</div>';
  h += '<label class="f w4">' + (src === "transcript" ? "Transcript" : src === "debrief" ? "Debrief" : "Notes") + '<textarea id="d-text" rows="12" placeholder="' + esc(ph) + '">' + esc(draft.text) + '</textarea></label></div>' +
    '<div class="read" id="readout">' + esc(sourceReadout()) + "</div>" +
    (T.client ? '<p class="note">Client meeting: the recap stays in your private desk. The follow-up is a draft for you to review and send.</p>' : "") +
    '<div class="btns" style="margin-top:14px"><button class="btn primary" data-act="build"' + (busy ? " disabled" : "") + ">" + (busy || "Build recap") + "</button>" +
    (dict ? '<button class="btn' + (listening ? " live" : "") + '" data-act="mic">' + (listening ? "Stop listening" : "Speak it") + "</button>" : "") +
    (draft.text ? '<button class="btn" data-act="clear">Clear</button>' : '<button class="link" data-act="sample">Load a sample 1:1 transcript (fictional)</button>') + "</div>" +
    '<p class="note" style="margin:12px 0 0">The transcript is used once to build the recap and is not saved. Only the recap is kept, in your private space on this page.</p></div>';
  return h;
}

function talkBlock(m) {
  const mt = m.metrics; if (!mt || !(mt.speakers || []).length) return '<div class="panel note">No talk share for this one. It needs a transcript with speaker labels.</div>';
  const tg = target(m.type), meS = mt.speakers.find(s => same(s.name, m.me) || isMe(s.name));
  let h = '<div class="panel"><div class="talk">' + mt.speakers.map(s => { const mine = meS && s.name === meS.name; return '<div class="sp"><div class="nm">' + esc(s.name) + (mine ? " (you)" : "") + '</div><div class="track' + (mine ? " me" : "") + '"><i style="width:' + Math.min(100, s.share) + '%"></i>' + (mine && tg != null ? '<u style="left:' + tg + '%" title="Your target"></u>' : "") + '</div><div class="pct">' + s.share + '%</div><div class="st">' + s.words.toLocaleString() + " words · " + s.questions + " question" + (s.questions === 1 ? "" : "s") + " · longest turn " + s.longest + " words</div></div>"; }).join("") + "</div>";
  if (meS && tg != null) { const d = meS.share - tg; h += '<p class="note" style="margin:12px 0 0">Your target for this kind of meeting is at or under ' + tg + "% of the words. " + (d > 0 ? '<b style="color:var(--behind)">▼ ' + d + " points over.</b>" : '<b style="color:var(--good)">▲ On target.</b>') + " The marker shows the target. Change it in Setup.</p>"; }
  else if (!meS) h += '<p class="note" style="margin:12px 0 0">Set which speaker is you to see your target.</p>';
  return h + "</div>";
}
function viewMeeting(m, isDraft) {
  const T = TYPES[m.type] || TYPES.other, acts = m.actions || [], unver = acts.filter(a => !a.found).length + (m.decisions || []).filter(d => !d.found).length;
  let h = (isDraft ? '<div class="banner">Review before saving. Fix owners and dates, remove anything wrong. Nothing is stored yet.</div>' : '<p style="margin:0 0 10px"><a href="#recaps">← All recaps</a></p>');
  h += '<div class="h"><h2>' + esc(m.title) + '</h2></div><p class="sub"><span class="chip">' + esc(T.label) + "</span> " + esc(fmtDate(m.date)) + ((m.people || []).length ? " · " + esc(m.people.join(", ")) : "") + " · from " + esc(m.source === "transcript" ? "a transcript" : m.source === "debrief" ? "a spoken debrief" : "notes") + (m.metrics && m.metrics.minutes ? " · about " + m.metrics.minutes + " min" : "") + (/^https:\/\//.test(m.link || "") ? ' · <a href="' + esc(m.link) + '" target="_blank" rel="noopener">Open the source</a>' : "") + "</p>";
  if (isDraft) h += '<div class="panel" style="margin-bottom:22px"><div class="form"><label class="f w2">Title<input type="text" data-m="title" value="' + esc(m.title) + '"></label>' + (m.metrics ? '<label class="f w2">Which speaker is you?<select data-m="me">' + (m.me ? "" : '<option value="">Choose</option>') + m.metrics.speakers.map(s => '<option' + (same(s.name, m.me) ? " selected" : "") + ">" + esc(s.name) + "</option>").join("") + "</select></label>" : "") + "</div></div>";
  h += '<div class="cols"><div>';
  h += '<div class="sec"><h3>Summary</h3><div class="panel">' + ((m.summary || []).length ? '<ul class="sum">' + m.summary.map(s => "<li>" + esc(s) + "</li>").join("") + "</ul>" : '<span class="note">No summary was written.</span>') + "</div></div>";
  h += '<div class="sec"><h3>Who owes what</h3><div class="list">' + (acts.length ? acts.map(a => '<div class="act' + (a.done ? " done" : "") + '" data-a="' + esc(a.id) + '"><input type="checkbox" data-af="done"' + (a.done ? " checked" : "") + ' aria-label="Done"><input type="text" data-af="text" value="' + esc(a.text) + '" aria-label="Action"><input type="text" class="own" data-af="owner" value="' + esc(a.owner) + '" placeholder="Owner" aria-label="Owner"><input type="date" class="due" data-af="due" value="' + esc(a.due) + '" aria-label="Due"><button class="x" data-af="rm" aria-label="Remove">×</button><div class="ev">' + (a.quote ? (a.found ? '<span class="chip ok">In source</span> ' : '<span class="chip warn">Not found in source</span> ') + "<q>" + esc(a.quote) + "</q>" : a.manual ? "Added by you" : '<span class="chip warn">No supporting quote</span>') + "</div></div>").join("") : '<div class="empty">No action items.</div>') + '</div><div class="btns" style="margin-top:8px"><button class="btn small" data-act="add-action">Add an item</button></div></div>';
  if ((m.decisions || []).length) h += '<div class="sec"><h3>Decided</h3><div class="panel"><ul class="plain">' + m.decisions.map(d => "<li>" + esc(d.text) + (d.quote ? '<div class="note">' + (d.found ? '<span class="chip ok">In source</span> ' : '<span class="chip warn">Not found in source</span> ') + "<q>" + esc(d.quote) + "</q></div>" : "") + "</li>").join("") + "</ul></div></div>";
  if ((m.questions || []).length) h += '<div class="sec"><h3>Questions</h3><div class="panel"><ul class="plain">' + m.questions.map(q => "<li>" + esc(q.text) + ' <span class="note">' + (q.askedBy ? esc(q.askedBy) + " · " : "") + (q.answered ? "answered" : "<b>still open</b>") + "</span></li>").join("") + "</ul></div></div>";
  h += '<div class="sec"><h3>Follow-up draft</h3><div class="panel"><label class="f">Subject<input type="text" data-m="fsub" value="' + esc(m.followUp ? m.followUp.subject : "") + '"></label><label class="f" style="margin-top:10px">Message<textarea rows="9" data-m="fbody">' + esc(m.followUp ? m.followUp.body : "") + '</textarea></label><div class="btns" style="margin-top:10px"><button class="btn" data-act="copy-follow">Copy message</button>' + (mcp ? '<button class="btn" data-act="gmail">Save as Gmail draft</button>' : "") + '<button class="btn" data-act="copy-slack">Copy Slack recap</button><button class="btn" data-act="copy-ledger">Copy for Work Ledger</button></div><p class="note" style="margin:10px 0 0">A draft. You review it and you send it.' + (T.client ? " Client messages: property and market facts only, no rates, Rocket as an option." : "") + "</p></div></div>";
  h += "</div><div>";
  h += '<div class="sec"><h3>Talk share</h3>' + talkBlock(m) + "</div>";
  const c = m.coaching || {};
  if ((c.worked || []).length || c.gap || c.next) h += '<div class="sec"><h3>Coaching note to self</h3><div class="panel"><dl class="kv">' + ((c.worked || []).length ? "<dt>Worked</dt><dd>" + c.worked.map(esc).join("<br>") + "</dd>" : "") + (c.gap ? "<dt>Gap</dt><dd>" + esc(c.gap) + "</dd>" : "") + (c.next ? "<dt>Next time</dt><dd>" + esc(c.next) + "</dd>" : "") + "</dl></div></div>";
  if ((m.flags || []).length) h += '<div class="sec"><h3>Words to review</h3><div class="panel">' + m.flags.map(f => '<div class="flag"><b>' + esc(f.cat) + "</b> · " + esc(f.why) + '<div class="note">' + (f.who ? esc(f.who) + ": " : "") + "“" + esc(f.line) + "”</div></div>").join("") + '<p class="note" style="margin:10px 0 0">A word match, not a legal finding. Use it as a coaching prompt.</p></div></div>';
  if ((m.gaps || []).length) h += '<div class="sec"><h3>Left unclear</h3><div class="panel"><ul class="sum">' + m.gaps.map(g => "<li>" + esc(g) + "</li>").join("") + "</ul></div></div>";
  if (unver && m.source === "transcript") h += '<p class="note">' + unver + " item" + (unver === 1 ? " has" : "s have") + " no exact supporting words in the transcript. Check " + (unver === 1 ? "it" : "them") + " before relying on " + (unver === 1 ? "it" : "them") + ".</p>";
  h += "</div></div>";
  h += '<div class="btns">' + (isDraft ? '<button class="btn primary" data-act="save">Save recap</button><button class="btn" data-act="discard">Discard</button>' : '<button class="btn danger" data-act="delete">Delete this recap</button>') + "</div>";
  return h;
}

function viewCommitments() {
  let list = allActions();
  if (filter === "open") list = list.filter(x => !x.a.done); else if (filter === "mine") list = list.filter(x => !x.a.done && isMe(x.a.owner)); else if (filter === "others") list = list.filter(x => !x.a.done && !isMe(x.a.owner)); else if (filter === "overdue") list = list.filter(x => overdue(x.a)); else list = list.filter(x => x.a.done);
  const groups = new Map(); for (const x of list) { const k = isMe(x.a.owner) ? "Me" : x.a.owner || "Unassigned"; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  let h = '<div class="h"><h2>Commitments</h2></div><p class="sub">Every action item from every recap, grouped by who owes it.</p><div class="btns" style="margin-bottom:18px">' + [["open", "Open"], ["mine", "I owe"], ["others", "Owed to me"], ["overdue", "Overdue"], ["done", "Done"]].map(x => '<button class="btn small' + (filter === x[0] ? " primary" : "") + '" data-filter="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>";
  if (!list.length) return h + '<div class="panel empty">' + (meetings.size ? "Nothing here." : "No recaps yet. Commitments appear here after your first recap.") + "</div>";
  for (const [k, xs] of [...groups.entries()].sort((a, b) => (a[0] === "Me" ? -1 : b[0] === "Me" ? 1 : b[1].length - a[1].length))) {
    xs.sort((a, b) => String(a.a.due || "9999").localeCompare(String(b.a.due || "9999")));
    h += '<div class="sec"><h3>' + esc(k) + " · " + xs.length + (k !== "Me" && k !== "Unassigned" && filter !== "done" ? ' &nbsp;<button class="link" data-nudge="' + esc(k) + '">Copy check-in message</button>' : "") + '</h3><div class="list">' + xs.map(actionRowLite).join("") + "</div></div>";
  }
  return h;
}
function viewPeople() {
  const ps = people(); let h = '<div class="h"><h2>People</h2></div><p class="sub">One line per person you meet with. Open a name for the prep brief.</p>';
  if (!ps.length) return h + '<div class="panel empty">People appear here once a recap names them.</div>';
  return h + '<div class="list">' + ps.map(p => '<a class="row" href="#p-' + esc(slug(p.name)) + '"><div class="grow"><div class="t">' + esc(p.name) + '</div><div class="m">' + p.ms.length + " recap" + (p.ms.length === 1 ? "" : "s") + (p.last ? " · last " + esc(fmtDate(p.last.date)) : "") + "</div></div>" + (p.theirs.length ? '<span class="chip' + (p.theirs.some(x => overdue(x.a)) ? " over" : "") + '">Owes ' + p.theirs.length + "</span>" : "") + (p.mine.length ? '<span class="chip">I owe ' + p.mine.length + "</span>" : "") + "</a>").join("") + "</div>";
}
function viewPerson(id) {
  const p = people().find(x => slug(x.name) === id); if (!p) return '<p><a href="#people">← People</a></p><div class="panel empty">No recaps name this person yet.</div>';
  const shares = p.ms.filter(m => m.type === "1on1" && m.metrics).map(m => { const s = m.metrics.speakers.find(x => same(x.name, m.me) || isMe(x.name)); return s ? { m, share: s.share } : null; }).filter(Boolean).slice(0, 6).reverse();
  let h = '<p style="margin:0 0 10px"><a href="#people">← People</a></p><div class="h"><h2>' + esc(p.name) + '</h2></div><p class="sub">' + p.ms.length + " recap" + (p.ms.length === 1 ? "" : "s") + (p.last ? " · last met " + esc(fmtDate(p.last.date)) : "") + '</p><div class="btns" style="margin-bottom:22px"><button class="btn primary" data-prepcopy="' + esc(p.name) + '">Copy prep brief</button>' + (p.theirs.length ? '<button class="btn" data-nudge="' + esc(p.name) + '">Copy check-in message</button>' : "") + "</div>";
  h += '<div class="cols"><div><div class="sec"><h3>' + esc(first(p.name)) + " owes</h3>" + (p.theirs.length ? '<div class="list">' + p.theirs.map(actionRowLite).join("") + "</div>" : '<div class="panel empty">Nothing open.</div>') + '</div><div class="sec"><h3>I owe ' + esc(first(p.name)) + "</h3>" + (p.mine.length ? '<div class="list">' + p.mine.map(actionRowLite).join("") + "</div>" : '<div class="panel empty">Nothing open.</div>') + '</div><div class="sec"><h3>Recaps</h3><div class="list">' + p.ms.map(meetingRow).join("") + "</div></div></div><div>";
  if (shares.length) { const tg = target("1on1"); h += '<div class="sec"><h3>My talk share in our 1:1s</h3><div class="panel"><div class="talk">' + shares.map(x => '<div class="sp"><div class="nm">' + esc(fmtDate(x.m.date)) + '</div><div class="track me"><i style="width:' + x.share + '%"></i>' + (tg != null ? '<u style="left:' + tg + '%"></u>' : "") + '</div><div class="pct">' + x.share + "%</div></div>").join("") + "</div>" + (tg != null ? '<p class="note" style="margin:10px 0 0">Marker is your ' + tg + "% target.</p>" : "") + "</div></div>"; }
  if (p.last && p.last.coaching && (p.last.coaching.gap || p.last.coaching.next)) h += '<div class="sec"><h3>My last coaching note</h3><div class="panel"><dl class="kv">' + (p.last.coaching.gap ? "<dt>Gap</dt><dd>" + esc(p.last.coaching.gap) + "</dd>" : "") + (p.last.coaching.next ? "<dt>Next time</dt><dd>" + esc(p.last.coaching.next) + "</dd>" : "") + "</dl></div></div>";
  return h + "</div></div>";
}
function viewRecaps() {
  const q = search.trim().toLowerCase(), list = sorted().filter(m => !q || JSON.stringify([m.title, m.people, m.summary, (m.actions || []).map(a => a.text + " " + a.owner), (m.decisions || []).map(d => d.text)]).toLowerCase().includes(q));
  let h = '<div class="h"><h2>Recaps</h2></div><div class="form" style="margin-bottom:16px"><label class="f w2">Filter<input type="search" id="search" value="' + esc(search) + '" placeholder="Name, topic, or word"></label>' + (sample && meetings.size ? '<label class="f w2">Ask across your recaps<input type="text" id="ask" value="' + esc(askState.q) + '" placeholder="What did I promise Jordan?"></label>' : "") + "</div>";
  if (sample && meetings.size) h += '<div class="btns"><button class="btn" data-act="ask"' + (askState.busy ? " disabled" : "") + ">" + (askState.busy ? "Reading your recaps…" : "Ask") + "</button></div>" + (askState.a ? '<div class="answer" id="answer"></div><p class="note">Answered from your saved recaps only. Check the recap it names.</p>' : "") + '<div style="height:18px"></div>';
  return h + (list.length ? '<div class="list" id="recap-list">' + list.map(meetingRow).join("") + "</div>" : '<div class="panel empty" id="recap-list">' + (meetings.size ? "No recap matches." : "No recaps yet.") + "</div>");
}
function viewSetup() {
  return '<div class="h"><h2>Setup</h2></div><p class="sub">Two things make the numbers yours.</p><div class="panel"><div class="form"><label class="f w2">Your name, as transcripts show it<input type="text" id="s-name" value="' + esc(settings.myName) + '" placeholder="Orlando"></label></div><h3 style="margin:20px 0 4px;font-size:1rem">Your talk-share targets</h3><p class="note" style="margin:0 0 12px">The most you want to be talking, as a share of the words. These are starting points to edit, not industry standards.</p><div class="form">' + Object.keys(TYPES).filter(k => TYPES[k].target != null).map(k => '<label class="f">' + esc(TYPES[k].label) + '<input type="text" inputmode="numeric" data-target="' + k + '" value="' + esc(target(k)) + '"></label>').join("") + '</div></div><div class="sec" style="margin-top:26px"><h3>How this desk handles your data</h3><div class="panel"><ul class="sum"><li>It never joins, records, or listens to a meeting.</li><li>The transcript or notes you paste are sent to Claude once to write the recap and are not saved here.</li><li>Recaps are stored in your private space on this page. If you share the page, other people get their own empty desk and cannot see yours.</li><li>Follow-ups are drafts. Nothing is sent for you.</li><li>No sentiment, engagement, or personality scores. Talk share counts words and questions, nothing else.</li></ul></div></div>';
}

/* ---------- render ---------- */
let pending = false;
function typing() { const a = document.activeElement; return a && main.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox"; }
function schedule() { if (typing()) { pending = true; return; } render(); }
function render() {
  pending = false; const r = route(); renderNav(r);
  const banner = sessionOnly ? '<div class="banner">Storage is not available in this view, so recaps last only until you close the page.</div>' : "";
  main.innerHTML = banner + (r.v === "today" ? viewToday() : r.v === "new" ? viewNew() : r.v === "m" ? viewMeeting(meetings.get(r.id), false) : r.v === "commitments" ? viewCommitments() : r.v === "people" ? viewPeople() : r.v === "p" ? viewPerson(r.id) : r.v === "recaps" ? viewRecaps() : viewSetup());
  const ans = document.getElementById("answer"); if (ans) ans.textContent = askState.a;
}
function current() { const r = route(); return r.v === "new" ? built : r.v === "m" ? meetings.get(r.id) : null; }
function persist(m) { if (m && m !== built) saveSoon(m); }

/* ---------- actions ---------- */
function sampleErr(e) { const c = e && e.code; return c === "not_granted" ? "Claude was not allowed for this page, so the summary could not be written." : c === "rate_limited" ? "You have hit a usage limit. Try again in a little while." : c === "prompt_too_large" ? "That is too long for one pass. Split the transcript in two and build two recaps." : c === "invalid_json" ? "The recap came back unreadable. Try again." : c === "cancelled" ? "Cancelled." : "Claude could not be reached. Try again."; }
async function build() {
  const text = draft.text.trim();
  if (words(text) < 25) return toast("Add more to work from. A few sentences at least.");
  if (draft.source === "transcript" && draft.consent !== "yes") return toast(draft.consent === "unsure" ? "Use notes or a debrief for this one." : "Answer the recording consent question first.");
  if (text.length > 200000) return toast("That is too long for one pass. Split it in two.");
  const parsed = C.parseTranscript(text), mt = draft.source === "transcript" ? C.metrics(parsed) : null, flags = C.reviewWords(text, parsed);
  const me = mt ? ((mt.speakers.find(s => isMe(s.name)) || {}).name || "") : "";
  let recap = C.shapeRecap({}, text), note = "";
  if (sample) {
    busy = "Reading…"; render();
    try { recap = C.shapeRecap(await sample.json(C.buildPrompt({ type: draft.type, title: draft.title, date: draft.date, people: draft.people, me: me || meName(), source: draft.source, text })), text); }
    catch (e) { note = sampleErr(e); }
    busy = "";
  } else note = "Claude is not available in this view, so the summary was not written. Talk share and review words still work, and you can add items by hand.";
  if (note && !mt && !flags.length) { toast(note); render(); return; }
  const ppl = draft.people.split(",").map(s => s.trim()).filter(Boolean);
  built = Object.assign({ kind: "meeting", id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: draft.type, date: draft.date || today(), people: ppl.length ? ppl : (mt ? mt.speakers.map(s => s.name).filter(n => n !== me) : []), emails: draft.emails || [], source: draft.source, link: draft.link || "", me, metrics: mt, flags, createdAt: new Date().toISOString() }, recap);
  built.title = draft.title.trim() || recap.title || (TYPES[draft.type].label + " · " + fmtDate(built.date));
  if (note) toast(note);
  render(); scrollTo(0, 0);
}
function words(s) { return C.words(s); }
async function loadCalendar() {
  if (!mcp) return; cal = { state: "loading", events: [], msg: "" }; render();
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(d0.getTime() + 2 * 864e5), iso = d => ymd(d) + "T00:00:00";
  try {
    const res = await mcp.callTool("Google Calendar", "list_events", { startTime: iso(d0), endTime: iso(d1), orderBy: "startTime", pageSize: 30 });
    let p = res && res.payload; if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } }
    const evs = p && Array.isArray(p.events) ? p.events : [];
    cal.events = evs.filter(e => e && e.start && e.start.dateTime && e.status !== "cancelled").map(e => {
      const st = new Date(e.start.dateTime), others = (Array.isArray(e.attendees) ? e.attendees : []).filter(a => a && !a.self && a.responseStatus !== "declined" && !isMe(a.displayName || ""));
      const nm = a => String(a.displayName || String(a.email || "").split("@")[0].replace(/[._]+/g, " ").replace(/\b\w/g, c => c.toUpperCase())).trim();
      return { id: String(e.id || ""), title: String(e.summary || "Untitled"), date: ymd(st), when: st.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }), day: ymd(st) === today() ? "Today" : "Tomorrow", people: others.map(nm).filter(Boolean).slice(0, 12), emails: others.map(a => String(a.email || "")).filter(x => /^[^@\s]+@[^@\s]+$/.test(x)).slice(0, 12) };
    });
    cal.state = "ready"; try { localStorage.setItem("recap-desk-cal", "1"); } catch (e) {}
  } catch (e) {
    const c = e && e.code; cal.state = "error";
    cal.msg = c === "not_granted" ? "Calendar access was not allowed for this page." : c === "needs_reauth" || c === "server_not_connected" ? "Google Calendar needs to be connected in claude.ai Settings, Connectors." : c === "blocked_by_policy" ? "Your organization does not allow this page to read the calendar." : "The calendar could not be read just now.";
  }
  schedule();
}
function mcpMsg(e, name) { const c = e && e.code, t = String((e && e.message) || ""); return /access_required/.test(t) ? name + " would not release this. Open " + name + " to check your plan or the meeting's sharing." : c === "not_granted" ? name + " was not allowed for this page." : c === "needs_reauth" || c === "server_not_connected" ? "Connect " + name + " in claude.ai Settings, Connectors." : c === "blocked_by_policy" ? "Your organization does not allow this page to use " + name + "." : name + " could not be reached just now."; }
function payloadOf(res) { let p = res && res.payload; if (typeof p === "string") { try { p = JSON.parse(p); } catch (e) { p = null; } } return p && typeof p === "object" ? p : null; }
async function loadTactiq() {
  if (!mcp) return; tq = { state: "loading", list: [], msg: "" }; render();
  try {
    const p = payloadOf(await mcp.callTool("Tactiq", "list_recent_meetings", { limit: 12, job_want: "list recent meetings to recap one" }));
    tq.list = (p && Array.isArray(p.results) ? p.results : []).filter(m => m && m.id).map(m => { const d = new Date(m.createdAt); return { id: String(m.id), title: String(m.title || "Untitled"), date: isNaN(d) ? today() : ymd(d), minutes: m.durationSeconds ? Math.round(m.durationSeconds / 60) : 0, people: (Array.isArray(m.attendees) ? m.attendees : []).map(String).filter(n => n && !isMe(n)), url: /^https:\/\//.test(m.url || "") ? m.url : "" }; });
    tq.state = "ready";
  } catch (e) { tq.state = "error"; tq.msg = mcpMsg(e, "Tactiq"); }
  schedule();
}
async function useTactiq(id) {
  const m = tq.list.find(x => x.id === id); if (!m || !mcp) return; const keep = tq.list; tq = { state: "loading", list: keep, msg: "Loading the transcript…" }; render();
  try {
    const entries = []; let page = 1, total = 1;
    while (page <= total && page <= 14) { const p = payloadOf(await mcp.callTool("Tactiq", "get_transcript", { meetingId: id, page, job_want: "read a transcript to build a meeting recap" })); if (!p || !Array.isArray(p.entries)) throw { code: "tool_error", message: "empty" }; entries.push(...p.entries); total = Math.max(1, +p.totalPages || 1); tq.msg = "Loading the transcript… part " + page + " of " + total; const el = main.querySelector(".w4 > .note"); if (el) el.textContent = tq.msg; page++; }
    const text = C.entriesToText(entries); if (!text) throw { code: "tool_error", message: "empty" };
    const others = m.people;
    draft = Object.assign(newDraft(), { title: m.title, date: m.date, people: others.join(", "), source: "transcript", consent: "", text: text.slice(0, 200000), link: m.url, type: /1\s*:\s*1|one.on.one/i.test(m.title) || others.length === 1 ? "1on1" : /leader|region|office hours|training|accelerator/i.test(m.title) ? "leadership" : others.length > 3 ? "team" : "other" });
    tq = { state: "idle", list: keep, msg: "" }; render(); toast(total > 14 ? "Loaded the first part of a very long transcript." : "Transcript loaded. Answer the consent question, then build.");
  } catch (e) { tq = { state: "error", list: keep, msg: mcpMsg(e, "Tactiq") }; schedule(); }
}
async function gmailDraft(m, btn) {
  if (!mcp) return; const f = m.followUp || {}; if (!(f.body || "").trim()) return toast("Write the message first.");
  btn.disabled = true; btn.textContent = "Saving…";
  try {
    const input = { subject: f.subject || m.title, body: f.body }; if ((m.emails || []).length && (m.people || []).length <= 3) input.to = m.emails;
    await mcp.callTool("Gmail", "create_draft", input); btn.textContent = "Saved to Gmail drafts"; btn.classList.add("done");
  } catch (e) { btn.disabled = false; btn.textContent = "Save as Gmail draft"; const c = e && e.code; toast(c === "not_granted" ? "Gmail was not allowed for this page." : c === "needs_reauth" || c === "server_not_connected" ? "Connect Gmail in claude.ai Settings, Connectors." : "Gmail did not save the draft. Copy the message instead."); }
}
async function ask() {
  const q = askState.q.trim(); if (!q || !sample) return; askState.busy = true; askState.a = ""; render();
  const data = sorted().slice(0, 60).map(m => ({ title: m.title, date: m.date, type: (TYPES[m.type] || TYPES.other).label, people: m.people, summary: m.summary, decisions: (m.decisions || []).map(d => d.text), actions: (m.actions || []).map(a => ({ owner: a.owner, text: a.text, due: a.due, done: a.done })), openQuestions: (m.questions || []).filter(x => !x.answered).map(x => x.text) }));
  try { const r = await sample("Answer the question using only the RECAPS below, which are the user's own meeting recaps. The user is " + meName() + ". Name the recap title and date for each fact, in parentheses. If the recaps do not answer it, say so in one sentence. Plain text, no markdown, six sentences or fewer.\n\nQUESTION: " + q + "\n\nRECAPS:\n" + JSON.stringify(data), { cache: false }); askState.a = (r && r.text) || "No answer came back."; }
  catch (e) { askState.a = sampleErr(e); }
  askState.busy = false; schedule();
}
function startMic(btn) {
  if (!dict) return;
  if (listening) { dict.stop().catch(() => {}); return; }
  dict.start().catch(e => { listening = false; toast(e && e.code === "not_granted" ? "Microphone was not allowed. Type instead." : "Dictation did not start."); schedule(); });
}

/* ---------- events ---------- */
main.addEventListener("input", e => {
  const el = e.target, m = current();
  if (el.id === "d-title") draft.title = el.value; else if (el.id === "d-people") draft.people = el.value;
  else if (el.id === "d-text") { draft.text = el.value; const ro = document.getElementById("readout"); if (ro) ro.textContent = sourceReadout(); }
  else if (el.id === "search") { search = el.value; const r = route(); if (r.v === "recaps") { const tmp = document.createElement("div"); tmp.innerHTML = viewRecaps(); const a = document.getElementById("recap-list"), b = tmp.querySelector("#recap-list"); if (a && b) a.replaceWith(b); } }
  else if (el.id === "ask") askState.q = el.value;
  else if (el.id === "s-name") { settings.myName = el.value.trim(); saveSettings(); }
  else if (el.dataset.target) { const n = parseInt(el.value, 10); if (n >= 5 && n <= 95) { settings.targets[el.dataset.target] = n; saveSettings(); } }
  else if (m && el.dataset.m === "title") { m.title = el.value; persist(m); }
  else if (m && el.dataset.m === "fsub") { m.followUp = m.followUp || {}; m.followUp.subject = el.value; persist(m); }
  else if (m && el.dataset.m === "fbody") { m.followUp = m.followUp || {}; m.followUp.body = el.value; persist(m); }
  else if (m && el.dataset.af && el.type !== "checkbox") { const a = (m.actions || []).find(x => x.id === el.closest("[data-a]").dataset.a); if (a) { a[el.dataset.af] = el.value; persist(m); } }
});
main.addEventListener("change", e => {
  const el = e.target, m = current();
  if (el.id === "d-type") { draft.type = el.value; render(); } else if (el.id === "d-date") draft.date = el.value; else if (el.id === "d-consent") { draft.consent = el.value; render(); }
  else if (m && el.dataset.m === "me") { m.me = el.value; render(); }
  else if (el.dataset.done) { const [mid, aid] = el.dataset.done.split("|"), mm = meetings.get(mid), a = mm && (mm.actions || []).find(x => x.id === aid); if (a) { a.done = el.checked; a.doneAt = el.checked ? new Date().toISOString() : ""; saveMeeting(mm); render(); toast(el.checked ? "Marked done" : "Reopened"); } }
  else if (m && el.dataset.af === "done") { const a = (m.actions || []).find(x => x.id === el.closest("[data-a]").dataset.a); if (a) { a.done = el.checked; a.doneAt = el.checked ? new Date().toISOString() : ""; if (m !== built) saveMeeting(m); render(); } }
});
main.addEventListener("focusout", () => setTimeout(() => { if (pending && !typing()) render(); }, 60));
main.addEventListener("click", e => {
  const t = e.target.closest("button,[data-act]"); if (!t) return; const m = current(), act = t.dataset.act;
  if (t.dataset.src) { draft.source = t.dataset.src; render(); }
  else if (t.dataset.filter) { filter = t.dataset.filter; render(); }
  else if (t.dataset.prep) { prepOpen = prepOpen === t.dataset.prep ? "" : t.dataset.prep; render(); }
  else if (t.dataset.recap) { const ev = cal.events.find(x => x.id === t.dataset.recap); if (ev) { built = null; draft = Object.assign(newDraft(), { title: ev.title, date: ev.date, people: ev.people.join(", "), emails: ev.emails, type: ev.people.length === 1 ? "1on1" : ev.people.length > 3 ? "team" : "other" }); location.hash = "new"; render(); } }
  else if (t.dataset.prepcopy) copy(prepBrief(t.dataset.prepcopy), t);
  else if (t.dataset.nudge) copy(nudge(t.dataset.nudge), t.classList.contains("link") ? null : t);
  else if (t.dataset.af === "rm" && m) { m.actions = (m.actions || []).filter(x => x.id !== t.closest("[data-a]").dataset.a); if (m !== built) saveMeeting(m); render(); }
  else if (act === "build") build();
  else if (act === "sample") { draft = Object.assign(newDraft(), { title: "", type: "1on1", people: "Jordan", consent: "yes", text: C.SAMPLE }); render(); toast("Sample loaded. It is fictional."); }
  else if (act === "clear") { draft.text = ""; render(); }
  else if (act === "mic") startMic(t);
  else if (act === "cal") loadCalendar();
  else if (act === "tq") loadTactiq();
  else if (act === "tq-hide") { tq = { state: "idle", list: [], msg: "" }; render(); }
  else if (t.dataset.tq) useTactiq(t.dataset.tq);
  else if (act === "ask") ask();
  else if (act === "add-action" && m) { m.actions = m.actions || []; m.actions.push({ id: "a" + Date.now().toString(36), owner: "", text: "", due: "", quote: "", found: false, done: false, manual: true }); if (m !== built) saveMeeting(m); render(); const ins = main.querySelectorAll('[data-af="text"]'); if (ins.length) ins[ins.length - 1].focus(); }
  else if (act === "save" && built) { const m2 = built; m2.actions = (m2.actions || []).filter(a => a.text.trim()); built = null; draft = newDraft(); saveMeeting(m2); location.hash = "m-" + m2.id; render(); toast(db ? "Recap saved. The transcript was not kept." : "Recap kept for this session only."); }
  else if (act === "discard") { built = null; render(); }
  else if (act === "delete" && m) { if (t.dataset.sure) { clearTimeout(saveT.get(m.id)); saveT.delete(m.id); meetings.delete(m.id); if (db) db.doc(base + "/" + m.id).delete().catch(() => toast("Delete failed")); location.hash = "recaps"; render(); toast("Deleted"); } else { t.dataset.sure = "1"; t.textContent = "Tap again to delete for good"; } }
  else if (act === "copy-follow" && m) copy(((m.followUp && m.followUp.subject) ? "Subject: " + m.followUp.subject + "\n\n" : "") + ((m.followUp && m.followUp.body) || ""), t);
  else if (act === "copy-slack" && m) copy(slackRecap(m), t);
  else if (act === "copy-ledger" && m) copy(ledgerBrief(m), t);
  else if (act === "gmail" && m) gmailDraft(m, t);
});
main.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "ask") ask(); });
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

/* ---------- boot ---------- */
try { const s = JSON.parse(localStorage.getItem("recap-desk-settings") || "null"); if (s && typeof s === "object") settings = Object.assign(settings, s, { targets: Object.assign({}, s.targets) }); } catch (e) {}
function restore(d) { if (d && d.draft && typeof d.draft === "object") draft = Object.assign(newDraft(), d.draft); }
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ draft }));
async function boot() {
  render();
  const use = window.claude && window.claude.use ? n => window.claude.use(n).catch(() => null) : () => Promise.resolve(null);
  use("sample").then(s => { sample = s; schedule(); });
  use("mcp").then(x => { mcp = x; let auto = false; try { auto = localStorage.getItem("recap-desk-cal") === "1"; } catch (e) {} if (mcp && auto) loadCalendar(); else schedule(); });
  use("dictation").then(d => {
    dict = d; if (!d) return;
    d.onFinal(({ text }) => { if (!text) return; draft.text = (draft.text ? draft.text.replace(/\s*$/, "") + " " : "") + text; const ta = document.getElementById("d-text"); if (ta) { ta.value = draft.text; const ro = document.getElementById("readout"); if (ro) ro.textContent = sourceReadout(); } });
    d.onState(({ state }) => { const was = listening; listening = state === "listening"; if (was !== listening) { if (listening && draft.source === "transcript") draft.source = "debrief"; if (route().v === "new" && !built) { if (typing()) document.activeElement.blur(); render(); } } });
    schedule();
  });
  const user = await use("user"); let uid = null;
  if (user) { try { uid = await user.id(); } catch (e) {} if (!settings.myName && user.name) { try { const n = await user.name(); if (n) { settings.myName = first(n); } } catch (e) {} } }
  db = uid ? await use("db") : null;
  if (!db) { loaded = true; sessionOnly = true; setConn(""); schedule(); return; }
  base = "data/users/" + uid; setConn("Connecting…");
  const timer = setTimeout(() => { if (!loaded) setConn("Still connecting…"); }, 10000);
  db.collection(base).onSnapshot(s => {
    const next = new Map();
    for (const d of s.docs) { if (!d.exists) continue; const v = d.data(); if (v && v.kind === "settings") { settings = Object.assign({ myName: "", targets: {} }, settings, { myName: v.myName || settings.myName, targets: Object.assign({}, v.targets, settings.targets) }); } else if (v && v.kind === "meeting") next.set(d.id, JSON.parse(JSON.stringify(Object.assign({}, v, { id: d.id })))); }
    for (const [id, t] of saveT) { if (meetings.has(id)) next.set(id, meetings.get(id)); }
    meetings = next;
    if (!s.metadata || !s.metadata.fromCache) { loaded = true; clearTimeout(timer); setConn("Private to you · saved"); }
    schedule();
  }, e => { clearTimeout(timer); loaded = true; setConn("Storage error"); toast("Your recaps could not be loaded: " + ((e && e.message) || "")); schedule(); });
}
if (hot && hot.ready) hot.ready(d => { restore(d); boot(); }); else boot();
})();
