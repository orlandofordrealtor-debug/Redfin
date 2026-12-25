/* App Foundry core: app specs, blueprints, CSV, sensitive-field scan, summaries, prompts.
   Pure functions, no DOM. An "app" is a spec (fields + which field is the stage, owner, due date); the page renders it. */
(function (root) {
"use strict";
const TYPES = { text: "Text", longtext: "Notes", number: "Number", money: "Dollars", date: "Date", select: "Choice", person: "Person", check: "Yes / no", link: "Link" };
const slug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
const str = (v, n) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v)).slice(0, n || 200);

/* Fields a team tracker should not collect. A label match, shown as a warning before the app is created or shared. */
const SENSITIVE = [
  { re: /\b(ssn|social security|tax id|itin|driver'?s? licen[cs]e|passport)\b/i, why: "Government ID numbers do not belong in a team tracker" },
  { re: /\b(date of birth|dob|birth ?date|birthday|age)\b/i, why: "Age and birth dates touch a protected class" },
  { re: /\b(race|ethnic|religio|national origin|nationality|citizenship|immigration|disab|handicap|gender|sex\b|sexual|marital|familial|pregnan|children|kids|veteran|military status|source of income|ancestry|primary language)\b/i, why: "Protected-class information under federal or California fair housing law" },
  { re: /\b(credit score|fico|bank account|routing|account number|card number|income|salary|net worth|debt)\b/i, why: "Personal financial details belong with the lender, not here" },
  { re: /\b(interest rate|rate quote|apr|loan terms?)\b/i, why: "Rates and loan terms come only from a licensed loan officer" },
  { re: /\b(school rating|school quality|crime|safety rating|neighbou?rhood quality|demographic)\b/i, why: "Area-quality fields invite steering" }
];
function sensitive(label) { for (const s of SENSITIVE) if (s.re.test(label)) return s.why; return ""; }
const CONTACT = /\b(phone|cell|mobile|email|e-mail|address)\b/i;

function cleanSpec(raw) {
  const r = raw && typeof raw === "object" ? raw : {}, seen = new Set(), fields = [];
  for (const f of Array.isArray(r.fields) ? r.fields.slice(0, 16) : []) {
    if (!f || typeof f !== "object") continue; const label = str(f.label || f.key, 60); if (!label) continue;
    let key = slug(f.key || label) || "field"; while (seen.has(key)) key += "_2"; seen.add(key);
    const type = TYPES[f.type] ? f.type : "text", o = { key, label, type };
    if (type === "select") { o.options = [...new Set((Array.isArray(f.options) ? f.options : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 10); if (o.options.length < 2) { o.type = "text"; delete o.options; } }
    if (f.required) o.required = true; fields.push(o);
  }
  if (!fields.some(f => f.type === "text")) fields.unshift({ key: seen.has("name") ? "title" : "name", label: "Name", type: "text", required: true });
  const pick = (want, type) => { const k = slug(want); const hit = fields.find(f => f.key === k && f.type === type); return hit ? hit.key : (fields.find(f => f.type === type) || {}).key || ""; };
  const titleField = pick(r.titleField, "text"), stageField = r.stageField === "" ? "" : pick(r.stageField, "select"), stage = fields.find(f => f.key === stageField);
  let done = (Array.isArray(r.doneOptions) ? r.doneOptions : []).map(x => str(x, 40)).filter(x => stage && stage.options.includes(x));
  if (stage && !done.length) done = stage.options.filter(o => /^(done|closed|complete|completed|won|lost|hired|declined|archived|sent|paid|resolved|live|passed)$/i.test(o));
  return { name: str(r.name, 60) || "Untitled app", purpose: str(r.purpose, 220), fields, titleField, stageField, doneOptions: done, dueField: r.dueField === "" ? "" : pick(r.dueField, "date"), ownerField: r.ownerField === "" ? "" : pick(r.ownerField, "person") };
}

/* ---------- CSV ---------- */
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false; const s = String(text || "").replace(/\r\n?/g, "\n"), delim = (s.split("\n")[0].match(/\t/g) || []).length > (s.split("\n")[0].match(/,/g) || []).length ? "\t" : ",";
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && cell === "") q = true; else if (c === delim) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c; }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ""));
}
const isDate = v => /^\d{4}-\d{2}-\d{2}/.test(v) || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(v);
function toIso(v) { v = String(v || "").trim(); let m; if ((m = v.match(/^(\d{4}-\d{2}-\d{2})/))) return m[1]; if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/))) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0"); return ""; }
const isNum = v => /^-?\$?[\d,]+(\.\d+)?%?$/.test(v) && /\d/.test(v);
const toNum = v => { const n = parseFloat(String(v).replace(/[$,%\s]/g, "")); return isFinite(n) ? n : null; };
function specFromCsv(text, name) {
  const rows = parseCsv(text); if (rows.length < 2) return null; const head = rows[0], body = rows.slice(1, 501);
  const fields = head.slice(0, 16).map((h, i) => {
    const vals = body.map(r => r[i] || "").filter(Boolean), uniq = [...new Set(vals)], label = h || "Column " + (i + 1); let type = "text", options;
    if (vals.length && vals.every(isDate)) type = "date";
    else if (vals.length && vals.every(isNum)) type = vals.some(v => v.includes("$")) || /price|amount|volume|commission|\$/i.test(label) ? "money" : "number";
    else if (vals.length && vals.every(v => /^(yes|no|true|false|y|n)$/i.test(v))) type = "check";
    else if (/^(agent|owner|assigned|assignee|manager|rep|lead agent|buddy|mentor)\b/i.test(label)) type = "person";
    else if (uniq.length >= 2 && uniq.length <= 10 && uniq.every(v => v.length <= 30) && (/status|stage|state|step|phase/i.test(label) || (vals.length >= 6 && uniq.length <= 8 && uniq.length <= vals.length / 2))) { type = "select"; options = uniq; }
    else if (vals.length && vals.every(v => /^https:\/\//.test(v))) type = "link";
    else if (vals.some(v => v.length > 80)) type = "longtext";
    return { label, type, options };
  });
  const spec = cleanSpec({ name: name || "Imported list", purpose: "Built from a pasted export.", fields, stageField: (fields.find(f => f.type === "select" && /status|stage|state|step/i.test(f.label)) || {}).label });
  const records = body.map(r => { const v = {}; spec.fields.forEach((f, i) => { const raw = r[i] || ""; if (raw === "") return; v[f.key] = f.type === "date" ? toIso(raw) : f.type === "number" || f.type === "money" ? toNum(raw) : f.type === "check" ? /^(yes|true|y)$/i.test(raw) : raw; }); return v; });
  return { spec, records, skipped: Math.max(0, rows.length - 1 - body.length) };
}
function toCsv(spec, records) { const q = v => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [spec.fields.map(f => q(f.label)).join(","), ...records.map(r => spec.fields.map(f => q(f.type === "check" ? (r.v[f.key] ? "Yes" : "No") : r.v[f.key])).join(","))].join("\n"); }

/* ---------- summary ---------- */
function summarize(spec, records, today) {
  const isDone = r => spec.stageField && spec.doneOptions.includes(r.v[spec.stageField]);
  const open = records.filter(r => !isDone(r)), overdue = spec.dueField ? open.filter(r => r.v[spec.dueField] && r.v[spec.dueField] < today) : [];
  const count = key => { const m = new Map(); for (const r of records) { const k = r.v[key] || "(blank)"; m.set(k, (m.get(k) || 0) + 1); } return m; };
  const stage = spec.stageField ? spec.fields.find(f => f.key === spec.stageField).options.map(o => [o, records.filter(r => r.v[spec.stageField] === o).length]) : [];
  const owners = spec.ownerField ? [...count(spec.ownerField).entries()].sort((a, b) => b[1] - a[1]).slice(0, 10) : [];
  const sums = spec.fields.filter(f => f.type === "money" || f.type === "number").map(f => ({ label: f.label, type: f.type, total: records.reduce((n, r) => n + (typeof r.v[f.key] === "number" ? r.v[f.key] : 0), 0) }));
  return { total: records.length, open: open.length, done: records.length - open.length, overdue: overdue.length, stage, owners, sums };
}

/* ---------- pre-share check ---------- */
function shareCheck(spec, n) {
  const out = [];
  for (const f of spec.fields) { const w = sensitive(f.label); if (w) out.push({ level: "stop", text: "Field \"" + f.label + "\": " + w + "." }); }
  const contact = spec.fields.filter(f => CONTACT.test(f.label)); if (contact.length) out.push({ level: "warn", text: "Holds contact details (" + contact.map(f => f.label).join(", ") + "). Anyone you share this page with can read them, and they sit outside Redfin systems." });
  if (contact.length && !spec.fields.some(f => /consent|opt.?in|permission/i.test(f.label))) out.push({ level: "warn", text: "No consent field. If these contacts will be called or texted, record how and when they agreed." });
  if (!spec.ownerField) out.push({ level: "note", text: "No person field, so nothing is assigned to anyone." });
  if (!spec.dueField) out.push({ level: "note", text: "No date field, so nothing can be overdue." });
  if (!spec.stageField) out.push({ level: "note", text: "No stage field, so there is no board and no done state." });
  if (n > 2000) out.push({ level: "warn", text: n + " records. This page is built for lists in the hundreds." });
  return out;
}

/* ---------- prompts ---------- */
const CONTEXT = "The user is a real estate sales manager in Los Angeles who leads about 30 agents at a brokerage. Apps are internal team trackers used by the manager and agents.";
const SPEC_SHAPE = '{"name":"","purpose":"one sentence","fields":[{"label":"","type":"text|longtext|number|money|date|select|person|check|link","options":["only for select"],"required":false}],"titleField":"label of the text field that names a record","stageField":"label of the select field that is the workflow stage, or empty","doneOptions":["stage options that mean finished"],"dueField":"label of the date field that is the deadline, or empty","ownerField":"label of the person field that is the owner, or empty"}';
const SPEC_RULES = [
  "6 to 12 fields. Short labels in plain words. One text field names the record.",
  "If the work moves through steps, include one select field as the stage with 3 to 6 options in order, and say which options mean finished.",
  "Include a person field for the owner and a date field for the deadline when the work has either.",
  "Never include a field for: government ID numbers, birth date or age, race, religion, national origin, disability, sex or gender, marital or family status, source of income, credit score, bank details, income, interest rates or loan terms, school or neighborhood quality.",
  "Prefer initials or a record ID over a customer's full name. Include a consent field whenever the app holds a phone number or email for someone outside the company.",
  "Reply with only the JSON object."
];
function describePrompt(text) { return [CONTEXT, "", "Design a simple tracker app for this request. Reply with only one JSON object in this shape:", SPEC_SHAPE, "", "RULES", ...SPEC_RULES.map((r, i) => (i + 1) + ". " + r), "", "REQUEST", "<<<", text, ">>>"].join("\n"); }
function editPrompt(spec, text) { return [CONTEXT, "", "Here is an existing tracker app as JSON. Apply the requested change and reply with only the full updated JSON object in the same shape. Keep every field the request does not mention, with the same label and type, so existing records still line up.", "", "SHAPE", SPEC_SHAPE, "", "RULES", ...SPEC_RULES.map((r, i) => (i + 1) + ". " + r), "", "CURRENT APP", JSON.stringify(specForModel(spec)), "", "CHANGE REQUESTED", "<<<", text, ">>>"].join("\n"); }
function specForModel(spec) { const lab = k => (spec.fields.find(f => f.key === k) || {}).label || ""; return { name: spec.name, purpose: spec.purpose, fields: spec.fields.map(f => ({ label: f.label, type: f.type, options: f.options, required: !!f.required })), titleField: lab(spec.titleField), stageField: lab(spec.stageField), doneOptions: spec.doneOptions, dueField: lab(spec.dueField), ownerField: lab(spec.ownerField) }; }
/* Keep keys stable across an edit so stored values still match: reuse the old key when a label or key matches. */
function mergeEdit(oldSpec, raw) {
  const next = cleanSpec(raw), byLabel = new Map(oldSpec.fields.map(f => [f.label.toLowerCase(), f.key])), used = new Set(), remap = {};
  for (const f of next.fields) { const k = byLabel.get(f.label.toLowerCase()) || (oldSpec.fields.find(o => o.key === f.key) ? f.key : null); const nk = k && !used.has(k) ? k : f.key; remap[f.key] = nk; f.key = nk; used.add(nk); }
  for (const p of ["titleField", "stageField", "dueField", "ownerField"]) next[p] = remap[next[p]] || next[p];
  const was = new Set(oldSpec.fields.map(f => f.key)), now = new Set(next.fields.map(f => f.key));
  return { spec: next, added: next.fields.filter(f => !was.has(f.key)).map(f => f.label), removed: oldSpec.fields.filter(f => !now.has(f.key)).map(f => f.label), retyped: next.fields.filter(f => was.has(f.key) && oldSpec.fields.find(o => o.key === f.key).type !== f.type).map(f => f.label) };
}
function buildBrief(spec, n) {
  const lab = k => (spec.fields.find(f => f.key === k) || {}).label || "none";
  return ["Build this as a standalone app. It has outgrown the tracker it started in.", "", "CONTEXT", CONTEXT, "House style: the Operator kit from the Template Shelf (cool grey ground, navy accent, Archivo and IBM Plex Sans).", "", "APP", "Name: " + spec.name, "Purpose: " + spec.purpose, "Records today: " + n, "", "FIELDS", ...spec.fields.map(f => "- " + f.label + " (" + TYPES[f.type] + (f.options ? ": " + f.options.join(", ") : "") + ")" + (f.required ? ", required" : "")), "", "WORKFLOW", "Stage field: " + lab(spec.stageField) + ". Finished when: " + (spec.doneOptions.join(", ") || "not set") + ".", "Owner field: " + lab(spec.ownerField) + ". Deadline field: " + lab(spec.dueField) + ".", "", "WHAT IT NEEDS THAT THE TRACKER CANNOT DO", "[Write this: the screens, rules, reminders, or integrations you need.]", "", "RULES", "- Keep the fields and their meaning so the current records import cleanly from CSV.", "- No fields for protected-class information, government IDs, personal financial details, or rates.", "- Client messages are drafts a person sends. Rocket Mortgage is an option, never a condition.", "- Say what data the app stores, where, and who can read it."].join("\n");
}

/* ---------- blueprints: ready specs for functions the team runs by memory today ---------- */
const BLUEPRINTS = [
  { id: "referrals", for: "Post-close referrals", spec: { name: "Past-client referral tracker", purpose: "Every closed client gets a check-in plan, and every referral they send is logged and thanked.", fields: [
    { label: "Client", type: "text", required: true }, { label: "Agent", type: "person" }, { label: "Closed on", type: "date" }, { label: "Side", type: "select", options: ["Buyer", "Seller", "Both"] },
    { label: "Stage", type: "select", options: ["Closed", "30-day check-in", "6-month check-in", "Anniversary", "Referral received", "Referral thanked"] }, { label: "Next touch", type: "date" },
    { label: "Consent to contact", type: "check" }, { label: "Referral sent to us", type: "text" }, { label: "Review received", type: "check" }, { label: "Notes", type: "longtext" }], titleField: "Client", stageField: "Stage", doneOptions: ["Referral thanked"], dueField: "Next touch", ownerField: "Agent" } },
  { id: "recruiting", for: "Recruiting", spec: { name: "Recruiting pipeline", purpose: "Every agent you are talking to, where the conversation stands, and the next step with a date.", fields: [
    { label: "Candidate", type: "text", required: true }, { label: "Current brokerage", type: "text" }, { label: "Source", type: "select", options: ["Referral from agent", "Open house", "LinkedIn", "Corporate recruiting", "Other"] },
    { label: "Stage", type: "select", options: ["Identified", "First conversation", "Coffee", "Applied", "Offer", "Hired", "Not now"] }, { label: "Next step", type: "text" }, { label: "Next step date", type: "date" },
    { label: "Owner", type: "person" }, { label: "What they want", type: "longtext" }, { label: "Profile link", type: "link" }], titleField: "Candidate", stageField: "Stage", doneOptions: ["Hired", "Not now"], dueField: "Next step date", ownerField: "Owner" } },
  { id: "onboarding", for: "Training", spec: { name: "New-agent first 30 days", purpose: "One row per onboarding step per new agent, so nothing in the first month is left to memory.", fields: [
    { label: "Step", type: "text", required: true }, { label: "New agent", type: "person" }, { label: "Week", type: "select", options: ["Week 1", "Week 2", "Week 3", "Week 4"] },
    { label: "Status", type: "select", options: ["Not started", "In progress", "Done"] }, { label: "Due", type: "date" }, { label: "Mentor", type: "text" }, { label: "Proof or link", type: "link" }, { label: "Notes", type: "longtext" }], titleField: "Step", stageField: "Status", doneOptions: ["Done"], dueField: "Due", ownerField: "New agent" } },
  { id: "listing-launch", for: "Listing launch", spec: { name: "Listing launch tracker", purpose: "Each listing from signed agreement to live, with the launch steps that slip most often.", fields: [
    { label: "Property", type: "text", required: true }, { label: "Agent", type: "person" }, { label: "Stage", type: "select", options: ["Agreement signed", "Prep", "Photos", "Copy and disclosures", "Live", "Under contract"] },
    { label: "Target live date", type: "date" }, { label: "List price", type: "money" }, { label: "Photos booked", type: "check" }, { label: "Copy reviewed for Fair Housing", type: "check" }, { label: "Flyer made", type: "check" }, { label: "Blocker", type: "text" }, { label: "Listing link", type: "link" }], titleField: "Property", stageField: "Stage", doneOptions: ["Live", "Under contract"], dueField: "Target live date", ownerField: "Agent" } },
  { id: "open-house", for: "Open house follow-up", spec: { name: "Open house follow-up", purpose: "Visitors who asked to be contacted, who owns the follow-up, and whether it happened.", fields: [
    { label: "Visitor initials", type: "text", required: true }, { label: "Open house", type: "text" }, { label: "Date", type: "date" }, { label: "Agent", type: "person" },
    { label: "Asked to be contacted", type: "check" }, { label: "Consent on the sign-in sheet", type: "check" }, { label: "Status", type: "select", options: ["New", "Contacted", "Tour booked", "Working with an agent", "No follow-up wanted"] }, { label: "Follow up by", type: "date" }, { label: "Notes", type: "longtext" }], titleField: "Visitor initials", stageField: "Status", doneOptions: ["Tour booked", "Working with an agent", "No follow-up wanted"], dueField: "Follow up by", ownerField: "Agent" } },
  { id: "requests", for: "Team requests", spec: { name: "Ask the manager", purpose: "One queue for what agents need from you, so requests stop living in texts and hallway asks.", fields: [
    { label: "Request", type: "text", required: true }, { label: "From", type: "person" }, { label: "Type", type: "select", options: ["Deal help", "Customer issue", "Tools or access", "Time off", "Coaching", "Other"] },
    { label: "Status", type: "select", options: ["New", "Working", "Waiting on agent", "Done"] }, { label: "Needed by", type: "date" }, { label: "Answer", type: "longtext" }], titleField: "Request", stageField: "Status", doneOptions: ["Done"], dueField: "Needed by", ownerField: "From" } }
];

const CORE = { TYPES, slug, cleanSpec, sensitive, parseCsv, specFromCsv, toCsv, toIso, toNum, summarize, shareCheck, describePrompt, editPrompt, mergeEdit, buildBrief, BLUEPRINTS };
root.FOUNDRY = CORE;
if (typeof module !== "undefined" && module.exports) module.exports = CORE;
})(typeof globalThis !== "undefined" ? globalThis : this);
