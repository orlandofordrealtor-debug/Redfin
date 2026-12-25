/* Recap Desk core: transcript parsing, talk metrics, review-word scan, quote check, prompt text.
   Pure functions, no DOM, so the same code runs in the page and in Node tests. */
(function (root) {
"use strict";

const TYPES = {
  "1on1": { label: "Agent 1:1", target: 40, client: false, follow: "a direct message to the agent that recaps what you both agreed and who owes what by when" },
  team: { label: "Team meeting", target: 50, client: false, follow: "a short channel post for the team: what was decided, who owns what, and the one behavior to leave with" },
  listing: { label: "Listing consult", target: 45, client: true, follow: "an email to the seller: thanks, what you covered, and the next steps with dates" },
  buyer: { label: "Buyer consult", target: 45, client: true, follow: "an email to the buyer: thanks, what you covered, and the next steps with dates" },
  recruiting: { label: "Recruiting conversation", target: 40, client: false, follow: "a short, warm note to the person you met, with the one agreed next step" },
  leadership: { label: "Leadership meeting", target: null, client: false, follow: "a note to yourself and your leader listing decisions and what you owe" },
  other: { label: "Other", target: null, client: false, follow: "a short recap message to the attendees" }
};

const TS = "\\d{1,2}:\\d{2}(?::\\d{2})?(?:[.,]\\d{1,3})?";
const reVttCue = new RegExp("^\\s*" + TS + "\\s*-->\\s*" + TS);
const reTsSpeaker = new RegExp("^\\s*[\\[(]?(" + TS + ")[\\])]?\\s*[-–|]?\\s*([^:\\n]{1,40}?):\\s*(.*)$");
const reSpeakerTs = new RegExp("^\\s*([A-Za-z][^:\\n\\d]{0,38}?)\\s*[\\[(]?(" + TS + ")[\\])]?\\s*:?\\s*$");
const reSpeaker = new RegExp("^\\s*([A-Za-z][^:\\n]{0,39}?)(?:\\s*[\\[(](" + TS + ")[\\])])?:\\s+(.*)$");
const NOT_NAME = /^(https?|note|notes|action|actions|agenda|summary|decision|decisions|next steps?|todo|re|subject|date|time|attendees|q|a|ps)$/i;

function secs(t) { if (!t) return null; const p = t.split(/[:.,]/).map(Number); if (t.split(":").length === 3) return p[0] * 3600 + p[1] * 60 + p[2]; return p[0] * 60 + p[1]; }
function words(s) { const m = String(s || "").match(/[A-Za-z0-9’'%$-]+/g); return m ? m.length : 0; }
function okName(n) { n = n.trim(); return n.length > 0 && n.split(/\s+/).length <= 5 && !NOT_NAME.test(n) && !/[.!?]$/.test(n); }

/* Returns {turns:[{speaker,text,t}], speakers:[...], labeled:boolean, minutes:number|null, words:number} */
function parseTranscript(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const turns = []; let cur = null, loose = 0, first = null, last = null;
  const push = (speaker, body, t) => { cur = { speaker: speaker.trim().replace(/\s+/g, " "), text: body || "", t: secs(t) }; turns.push(cur); if (cur.t != null) { if (first == null) first = cur.t; last = cur.t; } };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^WEBVTT/i.test(line) || /^\d+$/.test(line)) continue;
    if (reVttCue.test(line)) { const t = secs(line.match(new RegExp(TS))[0]); if (first == null) first = t; last = t; continue; }
    let m;
    if ((m = line.match(reTsSpeaker)) && okName(m[2])) { push(m[2], m[3], m[1]); continue; }
    if ((m = line.match(reSpeakerTs)) && okName(m[1])) { push(m[1], "", m[2]); continue; }
    if ((m = line.match(reSpeaker)) && okName(m[1])) { push(m[1], m[3], m[2]); continue; }
    if (cur) cur.text += (cur.text ? " " : "") + line; else loose += words(line);
  }
  const total = turns.reduce((n, t) => n + words(t.text), 0) + loose;
  const names = [...new Set(turns.map(t => t.speaker))];
  const labeled = turns.length >= 4 && names.length >= 2 && names.length <= 30 && total > 0 && (total - loose) / total >= 0.6;
  const minutes = first != null && last != null && last > first ? Math.max(1, Math.round((last - first) / 60)) : null;
  return { turns: labeled ? turns : [], speakers: labeled ? names : [], labeled, minutes, words: total || words(text) };
}

function metrics(parsed) {
  if (!parsed.labeled) return null;
  const by = new Map();
  for (const t of parsed.turns) {
    const w = words(t.text); if (!by.has(t.speaker)) by.set(t.speaker, { name: t.speaker, words: 0, turns: 0, questions: 0, longest: 0 });
    const s = by.get(t.speaker); s.words += w; s.turns += 1; s.questions += (t.text.match(/\?/g) || []).length; if (w > s.longest) s.longest = w;
  }
  const total = [...by.values()].reduce((n, s) => n + s.words, 0) || 1;
  const speakers = [...by.values()].map(s => Object.assign(s, { share: Math.round(s.words / total * 100) })).sort((a, b) => b.words - a.words);
  return { speakers, totalWords: total, minutes: parsed.minutes };
}

/* Words to review. A pattern match on the text, never a legal finding. */
const REVIEW = [
  { cat: "Fair Housing", why: "Describes an area or its people instead of the property", re: /\b(safe|unsafe|dangerous|sketchy|rough|quiet|nice|good|great|bad|desirable|exclusive)\s+(neighbou?rhood|area|part of town|community|block|street)s?\b/gi },
  { cat: "Fair Housing", why: "School quality language", re: /\b(good|great|best|top|top[- ]rated|bad|poor|excellent|strong)\s+(school|schools|school district)\b/gi },
  { cat: "Fair Housing", why: "Language about who lives there or who should", re: /\b(family[- ]friendly|perfect for (a )?famil(y|ies)|people like (you|us|them)|crime|demographic|the kind of people)\b/gi },
  { cat: "Lending", why: "A rate, payment, or approval statement. Those come only from a licensed loan officer", re: /\b(\d{1,2}(\.\d{1,3})?\s?(%|percent)|rates? (is|are|will|should|at|around)|you('ll| will) (get|be) approved|pre-?approv(ed|al) (is|will be) (easy|no problem|guaranteed)|monthly payment (is|will be|would be))\b/gi },
  { cat: "Rocket", why: "Rocket must be an option, never a condition", re: /\b(have to|need to|must|required to|only if you) use rocket\b/gi },
  { cat: "Price opinion", why: "A value promise. Price opinions are not appraisals", re: /\b(it('s| is| will) (appraise|worth)|will (definitely )?sell for|guarantee(d)? (to sell|you|the price|a price)|i guarantee)\b/gi }
];
function reviewWords(text, parsed) {
  const out = []; const units = parsed && parsed.labeled ? parsed.turns.map(t => ({ who: t.speaker, text: t.text })) : String(text || "").split(/\n+/).map(t => ({ who: "", text: t }));
  for (const u of units) for (const r of REVIEW) {
    r.re.lastIndex = 0; let m;
    while ((m = r.re.exec(u.text)) && out.length < 20) {
      const a = Math.max(0, m.index - 60), b = Math.min(u.text.length, m.index + m[0].length + 60);
      out.push({ cat: r.cat, why: r.why, term: m[0], who: u.who, line: (a > 0 ? "…" : "") + u.text.slice(a, b).trim() + (b < u.text.length ? "…" : "") });
    }
  }
  return out;
}

const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function quoteFound(quote, source) { const q = norm(quote); return q.split(" ").length >= 4 && norm(source).includes(q); }

function buildPrompt(d) {
  const T = TYPES[d.type] || TYPES.other;
  const kind = d.source === "transcript" ? "a transcript" : d.source === "debrief" ? "the user's own spoken debrief after the meeting" : "the user's own typed notes";
  return [
    "You are the meeting analyst for a real estate sales manager. Work only from the SOURCE at the end. It is " + kind + ".",
    "",
    "Reply with only one JSON object in exactly this shape:",
    '{"title":"8 words or fewer","summary":["3 to 5 short sentences, one fact or outcome each"],"decisions":[{"text":"","quote":""}],"actions":[{"owner":"","text":"starts with a verb","due":"YYYY-MM-DD or empty","quote":""}],"questions":[{"text":"","askedBy":"","answered":false}],"coaching":{"worked":["up to 3"],"gap":"","next":""},"followUp":{"subject":"","body":""},"gaps":["what the source leaves unclear"]}',
    "",
    "RULES",
    "1. Facts only. Add no name, number, date, price, or commitment that is not in the SOURCE. If the source is thin, return fewer items. Empty arrays and empty strings are correct answers.",
    "2. quote is 6 to 25 consecutive words copied exactly, word for word, from the SOURCE that prove the item. If no such words exist, leave quote empty. Never paraphrase inside quote.",
    "3. owner is a person named in the SOURCE. Use \"" + (d.me || "Me") + "\" for the user. due only when the SOURCE states a date or day; resolve days like \"Friday\" against the meeting date " + d.date + ". Otherwise leave due empty.",
    "4. questions are questions that were asked and matter after the meeting. answered is true only if the SOURCE contains the answer.",
    "5. coaching is about the user's own behavior in this conversation only: questions asked, listening, clarity, whether a next step was secured. Ground each line in the SOURCE. No personality judgments, no sentiment or engagement scores, nothing about any other person's character. For notes or a debrief, coaching may be empty.",
    "6. followUp is a draft in the user's voice: direct, warm, professional, plain text, no markdown. It is " + T.follow + ". A person will review and send it. Do not write as if it has been sent.",
    "7. In followUp: describe properties and market facts only, never neighborhood character, schools, safety, or who lives somewhere. No interest rates, payments, or approval promises. If Rocket Mortgage came up, describe it as one option and never a condition. Call any price discussion a price opinion, not an appraisal.",
    "8. gaps lists anything a reader would need that the SOURCE does not settle: an owner with no date, a decision with no owner, a number that was mentioned but not stated.",
    "9. Private matters. If anyone's health, family, grief, money troubles, or other personal circumstances come up, record no details of them anywhere in the output. One summary sentence may say that a personal check-in happened. Never mention them in followUp. Leave out profanity.",
    "",
    "MEETING",
    "Type: " + T.label, "Title: " + (d.title || "(not given)"), "Date: " + d.date, "People: " + (d.people || "(not given)"), "The user is: " + (d.me || "Me"),
    "",
    "SOURCE", "<<<", d.text, ">>>"
  ].join("\n");
}

/* Coerce whatever the model returned into the stored shape and check every quote against the source. */
function shapeRecap(raw, source) {
  const r = raw && typeof raw === "object" ? raw : {};
  const str = v => (typeof v === "string" ? v.trim() : "");
  const arr = v => (Array.isArray(v) ? v : []);
  const q = o => { const quote = str(o && o.quote); return { quote, found: quote ? quoteFound(quote, source) : false }; };
  const due = v => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : "");
  const c = r.coaching && typeof r.coaching === "object" ? r.coaching : {};
  const f = r.followUp && typeof r.followUp === "object" ? r.followUp : {};
  return {
    title: str(r.title).slice(0, 120),
    summary: arr(r.summary).map(str).filter(Boolean).slice(0, 6),
    decisions: arr(r.decisions).map(o => Object.assign({ text: str(o && o.text) }, q(o))).filter(o => o.text).slice(0, 12),
    actions: arr(r.actions).map((o, i) => Object.assign({ id: "a" + i + Math.random().toString(36).slice(2, 6), owner: str(o && o.owner), text: str(o && o.text), due: due(o && o.due), done: false }, q(o))).filter(o => o.text).slice(0, 25),
    questions: arr(r.questions).map(o => ({ text: str(o && o.text), askedBy: str(o && o.askedBy), answered: !!(o && o.answered) })).filter(o => o.text).slice(0, 12),
    coaching: { worked: arr(c.worked).map(str).filter(Boolean).slice(0, 3), gap: str(c.gap), next: str(c.next) },
    followUp: { subject: str(f.subject), body: str(f.body) },
    gaps: arr(r.gaps).map(str).filter(Boolean).slice(0, 8)
  };
}

const SAMPLE = `[00:00] Orlando: Thanks for making time, Jordan. Before we get into numbers, what felt like your best moment these two weeks?
[00:14] Jordan: Honestly the Alvarez offer. Three tours and they wrote on the third one. I sent a recap text after every tour like we talked about.
[00:31] Orlando: That recap habit is showing up. What did you put in the text?
[00:36] Jordan: The two things they liked, the one concern, and a question about what would make them write.
[00:49] Orlando: Good. Now the part I want to dig into. Your first response is sitting at twenty-two minutes and the team is at fourteen. What is happening on new tour requests?
[01:08] Jordan: Evenings. I see them after dinner and by then it has been an hour. During the day I am fine.
[01:20] Orlando: What would have to change for evenings?
[01:24] Jordan: I could turn the notification sound back on and block six to eight as my callback window. I just have not done it.
[01:36] Orlando: Will you do that this week?
[01:39] Jordan: Yes. I will turn alerts on tonight and block six to eight on my calendar through Friday.
[01:48] Orlando: Good. I will pull your evening response times next Monday and send them to you so we can see if it moved.
[02:01] Jordan: That works. One more thing. On the Kim tour I told them it is a really safe neighborhood and good schools nearby, and they seemed to relax. Is that okay to say?
[02:16] Orlando: I am glad you asked. No. We describe the home and point people to public sources so they can decide for themselves. Send them the links instead of your opinion. Let us practice that line before Friday.
[02:34] Jordan: Understood. I will fix that. Can we role-play it on Thursday?
[02:40] Orlando: Yes, Thursday at ten. I will send the invite. Last item. The Parks have not talked to a lender. How did you bring up financing?
[02:53] Jordan: I said they could talk to Rocket or any lender they want and that it is their choice. They said they would think about it.
[03:04] Orlando: That is the right way to say it. Did you offer the three-way text?
[03:08] Jordan: Not yet. I was not sure they were ready.
[03:13] Orlando: Offer it. Worst case they say not yet. Will you ask them by Wednesday?
[03:19] Jordan: I will ask the Parks by Wednesday.
[03:23] Orlando: Great. Anything you need from me?
[03:26] Jordan: Could you share the script you used for the offer conversation at the last team meeting?
[03:32] Orlando: I will send it today. Good session.`;

/* Turn connector transcript entries ({speaker, text, startSeconds}) into "[m:ss] Name: text" lines, merging a speaker's consecutive fragments. */
function entriesToText(entries) {
  const out = []; let cur = null;
  const ts = n => { n = Math.max(0, Math.floor(+n || 0)); const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), x = String(n % 60).padStart(2, "0"); return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x; };
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e || typeof e.text !== "string" || !e.text.trim()) continue;
    const name = String(e.speaker || "Speaker").replace(/[^\p{L}\p{N} '\-]/gu, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 4).join(" ") || "Speaker";
    const text = e.text.replace(/\s+/g, " ").trim();
    if (cur && cur.name === name) cur.text += " " + text; else { cur = { name, text, t: e.startSeconds }; out.push(cur); }
  }
  return out.map(c => "[" + ts(c.t) + "] " + c.name + ": " + c.text).join("\n");
}

const CORE = { TYPES, entriesToText, parseTranscript, metrics, reviewWords, quoteFound, buildPrompt, shapeRecap, words, SAMPLE };
root.DESK = CORE;
if (typeof module !== "undefined" && module.exports) module.exports = CORE;
})(typeof globalThis !== "undefined" ? globalThis : this);
