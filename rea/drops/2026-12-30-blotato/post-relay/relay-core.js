/* Post Relay core: platforms, limits, compliance checks, the remix prompt, personalization, composer links, adoption.
   Pure functions, no DOM. Nothing here posts anything: a person copies the text and posts it. */
(function (root) {
"use strict";
const str = (v, n) => (typeof v === "string" ? v : v == null ? "" : String(v)).trim().slice(0, n || 6000);
const TYPES = {
  market: { label: "Market update", cta: "offer a no-pressure look at what the numbers mean for the reader's own plans" },
  sold: { label: "Just sold", cta: "invite anyone curious about their own home's position to reach out", note: "Client names, photos, and the sale price need the client's permission. Check the listing agreement and your broker's rules before the address goes out." },
  listing: { label: "New listing", cta: "invite a private showing or the open house", note: "Describe the property, never the people it suits or the area's character." },
  openhouse: { label: "Open house", cta: "give the date, time, and address and invite a visit" },
  buyer: { label: "Buyer tip", cta: "offer a short buyer consultation" },
  seller: { label: "Seller tip", cta: "offer a short pricing conversation" },
  team: { label: "Team win or culture", cta: "none; celebrate the person and the behavior" },
  recruiting: { label: "Recruiting", cta: "invite a confidential conversation", note: "Earnings and production figures need recruiting's approval before they are posted." }
};
/* limit = hard platform limit as commonly documented; soft = length that reads well. reserve = room kept for the agent's signature. */
const PLATFORMS = {
  linkedin: { label: "LinkedIn", limit: 3000, soft: 1300, tags: 5, reserve: 60, sign: "block" },
  instagram: { label: "Instagram", limit: 2200, soft: 900, tags: 8, reserve: 60, sign: "block", hint: "Only the first line shows before \u201cmore.\u201d Needs an image or video." },
  facebook: { label: "Facebook", limit: 5000, soft: 500, tags: 3, reserve: 60, sign: "block" },
  x: { label: "X", limit: 280, soft: 280, tags: 2, reserve: 48, sign: "line" },
  threads: { label: "Threads", limit: 500, soft: 500, tags: 1, reserve: 48, sign: "line" },
  reel: { label: "Short video script", limit: 1800, soft: 900, tags: 0, reserve: 0, sign: "none", hint: "For Reels, TikTok, or Shorts. Read it to camera; the caption is the last line." },
  email: { label: "Email", limit: 2500, soft: 900, tags: 0, reserve: 0, sign: "email", hint: "Paste into your own email. Send only to people who expect to hear from you." },
  text: { label: "Text message", limit: 320, soft: 300, tags: 0, reserve: 30, sign: "text", hint: "Only to people who agreed to texts, between 8am and 9pm Pacific." },
  slack: { label: "Team Slack post", limit: 3000, soft: 900, tags: 0, reserve: 0, sign: "none", internal: true }
};
const ORDER = ["linkedin", "instagram", "facebook", "x", "threads", "reel", "email", "text", "slack"];

/* ---------- checks ---------- */
const WORDS = [
  [/\b(safe|safest|low[- ]crime|crime[- ]free|dangerous|sketchy|up[- ]and[- ]coming|desirable|exclusive|prestigious|good|great|nice|quiet|family[- ]friendly|family[- ]oriented)\s+(neighbou?rhood|area|community|street|part of town|block)\b/i, "stop", "Describes an area's character or its people. Describe the property instead"],
  [/\b(good|great|top|best|excellent|highly[- ]rated|award[- ]winning|a\+?|blue[- ]ribbon)\s+(schools?|school district)\b|\bschool (ratings?|scores?)\b/i, "stop", "School quality language. Link to public school information instead"],
  [/\b(perfect|ideal|great|made)\s+for\s+(a\s+)?(famil(y|ies)|young\s+(couples?|professionals?)|singles?|retirees?|seniors?|empty[- ]nesters|kids|children)\b|\b(adults? only|no (kids|children)|christian|churchgoing|ethnic|integrated)\b/i, "stop", "Names who a home is for. That reads as a preference for or against a protected group"],
  [/\b(interest\s+)?rates?\s+(are|is|at|as low as|from|dropped to|fell to|hit|near|around)(\s+(at|now|around|near|about|just|only))*\s+\d|\b\d(\.\d+)?\s?%\s+(rate|apr|interest)\b|\bapr\b/i, "stop", "Quotes a rate. Rates and loan terms come only from a licensed loan officer"],
  [/\b(pre[- ]?approved|approval)\s+(guaranteed|in minutes|instantly)|\bguaranteed\s+(approval|financing|loan)\b|\bno[- ]money[- ]down\b|\bzero down\b/i, "stop", "Lending promise. Leave financing claims to the lender"],
  [/\b(must|have to|need to|required to)\s+use\s+rocket\b|\bonly\s+(with|through)\s+rocket\b/i, "stop", "Makes Rocket a condition. It is an option, never a requirement"],
  [/\brocket\b/i, "warn", "Mentions Rocket. Keep it an option and confirm the affiliated-business wording with your broker"],
  [/\b(will|going to|guaranteed to)\s+(sell|appraise|go)\s+(for|at|above|over)\b|\bguarantee(d|s)?\b|\b(is|are)\s+worth\s+\$/i, "stop", "Promises a price or an outcome. A price view is an opinion, not an appraisal"],
  [/\b(#\s?1|number one|top[- ]producing|top[- ]rated|best)\s+(agent|realtor|team|brokerage)\b|\bthe best in\b/i, "warn", "A ranking claim needs a source and a date"],
  [/\b(act now|won'?t last|last chance|hurry|before it'?s too late|prices will (only )?(rise|go up|skyrocket)|now is the (best|perfect) time to (buy|sell))\b/i, "warn", "Pressure or prediction language. State the fact and let the reader decide"]
];
const numsIn = s => (String(s || "").match(/\$?\d[\d,]*(?:\.\d+)?\s?(?:%|[kKmM]\b)?/g) || []).map(t => t.trim());
const norm = t => t.replace(/[$,\s]/g, "").toLowerCase();
function allowedNumbers(source) { return [...new Set(numsIn(source).map(norm))].slice(0, 400); }
function unknownNumbers(text, allowed) {
  const ok = new Set(allowed || []), bare = new Set([...ok].map(x => x.replace(/[%km]$/, ""))), out = [];
  for (const t of numsIn(text)) {
    const n = norm(t), b = n.replace(/[%km]$/, ""), plain = /^\d+$/.test(n);
    if (plain && +n <= 12) continue; if (plain && +n >= 2020 && +n <= 2035) continue;
    if (ok.has(n) || bare.has(b)) continue; if (!out.includes(t)) out.push(t);
  }
  return out;
}
function check(platform, text, ctx) {
  const P = PLATFORMS[platform], c = ctx || {}, out = [], t = String(text || ""); if (!t.trim()) return out;
  const len = t.length, max = P.limit - (c.signed ? 0 : P.reserve);
  if (len > max) out.push({ level: "stop", text: P.label + " allows " + P.limit.toLocaleString() + " characters" + (c.signed || !P.reserve ? "" : " and " + P.reserve + " are kept for your signature") + ". This is " + len.toLocaleString() + "." });
  else if (len > P.soft) out.push({ level: "note", text: "Long for " + P.label + " (" + len.toLocaleString() + " characters). Shorter usually reads better." });
  for (const [re, level, why] of WORDS) { const m = t.match(re); if (m) out.push({ level, text: why + ": \u201c" + m[0] + "\u201d." }); }
  if (c.allowed) { const u = unknownNumbers(t, c.allowed); if (u.length) out.push({ level: "warn", text: "Number" + (u.length === 1 ? "" : "s") + " not found in the source: " + u.slice(0, 6).join(", ") + ". Confirm or remove." }); }
  const tags = (t.match(/#[A-Za-z]\w+/g) || []).length; if (P.tags >= 0 && tags > P.tags && !P.internal) out.push({ level: "note", text: tags + " hashtags. " + (P.tags ? "Keep it to " + P.tags + " on " + P.label + "." : "Leave hashtags off here.") });
  return out;
}
const worst = list => list.some(c => c.level === "stop") ? "stop" : list.some(c => c.level === "warn") ? "warn" : list.length ? "note" : "ok";

/* ---------- prompt ---------- */
function buildPrompt(d) {
  const T = TYPES[d.type] || TYPES.market;
  return [
    "You write social posts for real estate agents at Redfin in Los Angeles. One manager approves each post and about 30 agents post it under their own names. Work only from the SOURCE and KEY FACTS at the end.",
    "", "Reply with only one JSON object in exactly this shape:",
    '{"title":"6 words or fewer, a label for the manager","drafts":{"linkedin":"","instagram":"","facebook":"","x":"","threads":"","reel":"","emailSubject":"","email":"","text":"","slack":""},"gaps":["what the source leaves out that a careful poster would want"]}',
    "", "WHAT EACH DRAFT IS",
    "- linkedin: 600 to 1,100 characters. A plain first line that states the finding, short paragraphs, one question or invitation at the end, up to 3 hashtags on the last line.",
    "- instagram: 400 to 800 characters. The first line must stand alone. Up to 5 hashtags on the last line.",
    "- facebook: 250 to 450 characters, conversational, no hashtags.",
    "- x: at most 230 characters, one fact and one invitation, no hashtags.",
    "- threads: at most 440 characters, no hashtags.",
    "- reel: a 30 to 45 second script to read to camera. Lines labeled HOOK, then 3 or 4 numbered beats, then CLOSE, then CAPTION.",
    "- emailSubject and email: a subject under 50 characters and a 90 to 150 word note to past clients and contacts, plain text.",
    "- text: at most 280 characters, one fact and one question.",
    "- slack: from the manager to the agents. What this post is, the one line to say if a client asks about it, and when to post it. 60 to 110 words. May use *bold* and at most two emoji.",
    "", "RULES",
    "1. Facts only. Use no number, date, price, address, name, or claim that is not in the SOURCE or KEY FACTS. If the source is thin, write shorter drafts and list what is missing in gaps.",
    "2. Write in the first person singular (I, my) so any agent can post it. Do not sign the posts and do not add a name, phone number, license number, or brokerage line; those are added later.",
    "3. Describe properties and market facts only. Never describe a neighborhood's character, safety, schools, or who lives or should live anywhere.",
    "4. No interest rates, payments, or approval promises. If Rocket Mortgage is in the source, call it one option.",
    "5. No predictions, guarantees, or pressure. A price view is an opinion, not an appraisal.",
    "6. The call to action for this kind of post: " + T.cta + ".",
    "7. Plain, direct, warm. No exclamation marks in more than one draft. No emoji outside the slack draft.",
    d.link ? "8. The link " + d.link + " may be placed once at the end of linkedin, facebook, x, threads, and email." : "8. Include no links.",
    "", "KIND OF POST: " + T.label, "", "KEY FACTS (from the manager)", "<<<", d.facts || "(none given)", ">>>", "", "SOURCE", "<<<", d.source, ">>>"
  ].join("\n");
}
function shape(raw) {
  const r = raw && typeof raw === "object" ? raw : {}, d = r.drafts && typeof r.drafts === "object" ? r.drafts : {}, out = {};
  for (const k of ORDER) out[k] = str(d[k], 4000);
  out.emailSubject = str(d.emailSubject, 120);
  return { title: str(r.title, 80), drafts: out, gaps: (Array.isArray(r.gaps) ? r.gaps : []).map(g => str(g, 240)).filter(Boolean).slice(0, 6) };
}

/* ---------- personalization and composer links ---------- */
const first = s => String(s || "").trim().split(/\s+/)[0] || "";
function profileGaps(p) { const g = []; if (!p || !str(p.name)) g.push("your name"); if (!p || !/\d{6,9}/.test(String(p.dre || ""))) g.push("your DRE license number"); return g; }
function personalize(platform, text, p) {
  const P = PLATFORMS[platform], t = String(text || "").trim(), pr = p || {}; if (!t || P.sign === "none") return t;
  const name = str(pr.name, 60), dre = String(pr.dre || "").replace(/\D/g, ""), id = [name, "Redfin", dre ? "DRE #" + dre : ""].filter(Boolean).join(" | ");
  if (!name) return t;
  if (P.sign === "block") return t + "\n\n" + id + (pr.phone ? "\n" + str(pr.phone, 30) : "");
  if (P.sign === "line") return t + "\n" + id;
  if (P.sign === "email") return t + "\n\n" + name + "\nRedfin" + (dre ? "\nDRE #" + dre : "") + (pr.phone ? "\n" + str(pr.phone, 30) : "");
  return t + " - " + first(name) + ", Redfin";
}
const https = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : "";
function composer(platform, text, link) {
  const e = encodeURIComponent, l = https(link);
  if (platform === "linkedin") return "https://www.linkedin.com/feed/?shareActive=true&text=" + e(text);
  if (platform === "x") return "https://x.com/intent/post?text=" + e(text);
  if (platform === "threads") return "https://www.threads.net/intent/post?text=" + e(text);
  if (platform === "facebook") return l ? "https://www.facebook.com/sharer/sharer.php?u=" + e(l) : "https://www.facebook.com/";
  if (platform === "instagram") return "https://www.instagram.com/";
  return "";
}

/* ---------- adoption ---------- */
const key = (dropId, platform) => dropId + ":" + platform;
function adoption(drop, people) {
  const rows = people.map(p => ({ id: p.id, name: p.name || "No name yet", on: ORDER.filter(k => p.done && p.done[key(drop.id, k)]) })), posted = rows.filter(r => r.on.length);
  const by = {}; for (const k of ORDER) by[k] = rows.filter(r => r.on.includes(k)).length;
  return { total: people.length, posted: posted.length, rows: rows.sort((a, b) => b.on.length - a.on.length || a.name.localeCompare(b.name)), by };
}
const SAMPLE = { type: "market", facts: "Posting week of January 4. Audience: past clients and people thinking about a move in 2027.", source: "FICTIONAL SAMPLE REPORT, for trying the tool only.\nLos Angeles County, single-family homes, November 2026.\nClosed sales: 3,412, up 6% from November 2025.\nMedian sold price: $912,000, up 2.1% from a year earlier.\nMedian days on market: 34, compared with 27 a year earlier.\nActive listings at month end: 11,870, up 14% from a year earlier.\nShare of homes that sold above list price: 31%, down from 38%.\nShare of listings with a price reduction: 29%.\nTakeaway from the report: buyers have more homes to choose from and more time to decide than a year ago, and well-priced homes are still selling in about a month." };

const CORE = { TYPES, PLATFORMS, ORDER, check, worst, allowedNumbers, unknownNumbers, buildPrompt, shape, personalize, profileGaps, composer, https, adoption, key, first, SAMPLE };
root.RELAY = CORE;
if (typeof module !== "undefined" && module.exports) module.exports = CORE;
})(typeof globalThis !== "undefined" ? globalThis : this);
