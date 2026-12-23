/* Template Shelf core: kits (style files), finished templates, prompt and HTML builders.
   Pure functions, no DOM. Loaded by index.html and by the Node export script. */
(function (root) {
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Barlow+Condensed:wght@600;700;800&family=IBM+Plex+Sans:wght@400;500;600&family=Montserrat:wght@400;500;600;800&family=Playfair+Display:wght@500;600;700&display=swap";

/* Three kits. Market and Luxury are lifted from the looks Orlando's existing skills already ship
   (la-market-visual-kit, redfin-luxury-closing-graphics). Operator is the internal-tools look. */
const KITS = {
  market: { name: "Market Kit", use: "Team and client pages. Your monthly market kit look.",
    t: { ground: "#F7F4EE", card: "#FFFFFF", ink: "#131A2E", muted: "#5B6472", line: "#E4E0D6", accent: "#C2222C", accentInk: "#FFFFFF",
      bar: "#131A2E", barInk: "#FFFFFF", barLine: "#131A2E", word: "#FFFFFF", good: "#1E9E6A", behind: "#8F1620", hi: "#E8A33D", r: "16px",
      fd: "'Barlow Condensed'", wd: "800", cd: "uppercase", ld: ".96", td: ".005em", sd: "1.14", fb: "'Archivo'" } },
  luxury: { name: "Luxury", use: "Listings and closings. Your closing graphics look.",
    t: { ground: "#1C1A19", card: "#262220", ink: "#F5EFE3", muted: "#B5AB9C", line: "#3A332C", accent: "#C5A059", accentInk: "#1C1A19",
      bar: "#1C1A19", barInk: "#F5EFE3", barLine: "#C5A059", word: "#F5EFE3", good: "#7FCFA4", behind: "#E58B76", hi: "#E8CF9A", r: "4px",
      fd: "'Playfair Display'", wd: "600", cd: "none", ld: "1.06", td: "-.01em", sd: ".9", fb: "'Montserrat'" } },
  operator: { name: "Operator", use: "Internal dashboards and coaching pages.",
    t: { ground: "#F4F5F8", card: "#FFFFFF", ink: "#15192B", muted: "#5A6279", line: "#D5DAE4", accent: "#1B3A8A", accentInk: "#FFFFFF",
      bar: "#FFFFFF", barInk: "#15192B", barLine: "#D5DAE4", word: "#C2222C", good: "#0A8A2A", behind: "#C2410C", hi: "#FBB315", r: "10px",
      fd: "'Archivo'", wd: "700", cd: "none", ld: "1.05", td: "-.02em", sd: ".92", fb: "'IBM Plex Sans'" } }
};

function inkFor(hex) { const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#15192B" : "#FFFFFF"; }
function kitCss(kitId, accent) {
  const k = KITS[kitId] || KITS.market, t = Object.assign({}, k.t);
  if (accent && /^#[0-9a-f]{6}$/i.test(accent)) { t.accent = accent; t.accentInk = inkFor(accent); }
  return "/* Style file: " + k.name + " kit */\n.tp{--ground:" + t.ground + ";--card:" + t.card + ";--ink:" + t.ink + ";--muted:" + t.muted + ";--line:" + t.line +
    ";--accent:" + t.accent + ";--accentInk:" + t.accentInk + ";--bar:" + t.bar + ";--barInk:" + t.barInk + ";--barLine:" + t.barLine + ";--word:" + t.word +
    ";--good:" + t.good + ";--behind:" + t.behind + ";--hi:" + t.hi + ";--r:" + t.r + ";--fd:" + t.fd + ";--wd:" + t.wd + ";--cd:" + t.cd + ";--ld:" + t.ld +
    ";--td:" + t.td + ";--sd:" + t.sd + ";--fb:" + t.fb + "}";
}

const BASE_CSS = `
.tp{box-sizing:border-box;width:var(--w);height:var(--h);background:var(--ground);color:var(--ink);font-family:var(--fb),system-ui,sans-serif;font-size:15px;line-height:1.45;display:flex;flex-direction:column;overflow:hidden;position:relative;-webkit-font-smoothing:antialiased;text-align:left}
.tp *,.tp *::before,.tp *::after{box-sizing:border-box;margin:0;padding:0}
.tp .bar{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:0 48px;height:52px;flex:none;background:var(--bar);color:var(--barInk);border-bottom:1px solid var(--barLine);font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:500;white-space:nowrap}
.tp .bar b{font-weight:800;letter-spacing:.18em;color:var(--word)}
.tp .bar .by{opacity:.75;margin-left:12px;padding-left:12px;border-left:1px solid currentColor}
.tp .body{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;gap:24px;padding:38px 48px 28px}
.tp .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);font-weight:700}
.tp h1{font-family:var(--fd),serif;font-weight:var(--wd);text-transform:var(--cd);line-height:var(--ld);letter-spacing:var(--td);font-size:calc(52px*var(--sd));text-wrap:balance}
.tp h2{font-family:var(--fd),serif;font-weight:var(--wd);text-transform:var(--cd);letter-spacing:var(--td);font-size:calc(21px*var(--sd));line-height:1.1}
.tp .head{display:flex;flex-direction:column;gap:10px}
.tp .lede{font-size:16px;color:var(--muted);max-width:62ch}
.tp .num{font-family:var(--fd),serif;font-weight:var(--wd);font-variant-numeric:tabular-nums lining-nums;letter-spacing:var(--td);line-height:1}
.tp .muted{color:var(--muted)}
.tp .small{font-size:12px}
.tp .label{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600}
.tp .tile{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:18px 20px;display:flex;flex-direction:column;gap:6px;min-width:0}
.tp .grid{display:grid;gap:14px}
.tp .k2{grid-template-columns:1fr 1fr}.tp .k3{grid-template-columns:repeat(3,1fr)}.tp .k4{grid-template-columns:repeat(4,1fr)}
.tp .up{color:var(--good);font-weight:600}.tp .dn{color:var(--behind);font-weight:600}
.tp .track{height:10px;border-radius:5px;background:var(--line);position:relative}
.tp .track i{position:absolute;inset:0 auto 0 0;border-radius:5px;background:var(--accent)}
.tp .track u{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--ink)}
.tp .foot{display:flex;justify-content:space-between;gap:24px;font-size:10.5px;line-height:1.4;color:var(--muted);border-top:1px solid var(--line);padding-top:12px}
.tp .chip{display:inline-block;font-size:11px;font-weight:600;padding:2px 9px;border-radius:99px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.tp table{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
.tp th{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600;text-align:left;padding:0 10px 8px 0;border-bottom:1px solid var(--ink)}
.tp td{padding:9px 10px 9px 0;border-bottom:1px solid var(--line)}
.tp .r{text-align:right;padding-right:0}
.tp ul.ticks{list-style:none;display:grid;gap:8px}
.tp ul.ticks li{padding-left:22px;position:relative}
.tp ul.ticks li::before{content:"";position:absolute;left:0;top:.62em;width:11px;height:2px;background:var(--accent)}
.tp .inv{background:var(--ink);color:var(--ground);border-color:var(--ink)}
.tp .inv .label{color:inherit;opacity:.7}
.tp .pick{background:var(--accent);color:var(--accentInk);border-color:var(--accent)}
.tp .pick .label,.tp .pick .muted{color:inherit;opacity:.82}`;

function lock(f) {
  const parts = String(f.brand || "REDFIN | Powered by Rocket").split("|");
  return '<div><b>' + esc(parts[0].trim()) + '</b>' + (parts[1] ? '<span class="by">' + esc(parts.slice(1).join("|").trim()) + '</span>' : "") + '</div>';
}
const bar = (f, stamp) => '<div class="bar">' + lock(f) + '<div>' + esc(stamp) + '</div></div>';

/* ---------- templates ---------- */
const GLOBAL_FIELDS = [
  { key: "brand", label: "Brand line", def: "REDFIN | Powered by Rocket" },
  { key: "team", label: "Team or market", def: "Los Angeles" },
  { key: "manager", label: "Manager", def: "Orlando Jimenez-Ford" },
  { key: "contact", label: "Contact line (client-facing pages)", def: "Add phone · email · DRE #" }
];

const T = [];

T.push({ id: "scoreboard", name: "Weekly scoreboard", cat: "Team", w: 1200, h: 1200, audience: "Agents",
  purpose: "A one-screen weekly team scoreboard sized for a Slack post or a meeting screen: three headline numbers, a ranked agent board against target, one win and one focus.",
  fields: [{ key: "period", label: "Period", def: "Week of Dec 14" }, { key: "headline", label: "Headline (the finding)", def: "Tours are up. Response time is the gap." },
    { key: "focus", label: "One focus this week", def: "First response inside 5 minutes on every new tour request." }, { key: "source", label: "Source", def: "Team Dashboard export" }],
  dataHint: "Paste the weekly export rows: agent, tours completed, offers, median response minutes, plus last week's totals and the tour target.",
  spec: ["Brand bar with the period on the right.", "Eyebrow, then a headline that states the week's finding in ten words or fewer.", "Three stat tiles: tours completed, offers written, median first response. Each shows the change vs last week with ▲ or ▼.",
    "Ranked board, up to 8 agents, sorted by tours completed. Each row: rank, name, a bar scaled to the top value, a vertical target marker, the value.", "Two closing blocks: win of the week (who, what, why it worked) and the one focus for the coming week."],
  compliance: ["Internal team use. Rank on activity the agent controls. Do not post customer names."],
  css: `.tp-scoreboard h1{font-size:calc(64px*var(--sd))}.tp-scoreboard .tile .num{font-size:calc(72px*var(--sd))}.tp-scoreboard .tile{padding:22px 26px}
.tp-scoreboard .board{gap:0;padding:22px 26px 8px;flex:1}.tp-scoreboard .bh{display:flex;justify-content:space-between;padding-bottom:10px}
.tp-scoreboard .row{display:grid;grid-template-columns:34px 190px 1fr 56px;gap:16px;align-items:center;flex:1;border-top:1px solid var(--line)}
.tp-scoreboard .row .num{font-size:calc(30px*var(--sd))}.tp-scoreboard .row .rk{color:var(--muted)}.tp-scoreboard .row .nm{font-weight:600;font-size:19px}.tp-scoreboard .track{height:12px;border-radius:6px}
.tp-scoreboard .ends p{font-size:18px;line-height:1.4}.tp-scoreboard .ends .inv p{font-size:22px;font-weight:600;line-height:1.3}`,
  html(f) {
    const rows = [["Maya R.", 14], ["Daniel K.", 12], ["Priya S.", 11], ["Jordan T.", 9], ["Elena V.", 8], ["Chris M.", 6]], max = 14, target = 10;
    return `<div class="tp tp-scoreboard" style="--w:1200px;--h:1200px">${bar(f, f.period)}<div class="body">
<div class="head"><div class="eyebrow">Weekly scoreboard · ${esc(f.team)}</div><h1>${esc(f.headline)}</h1></div>
<div class="grid k3">
<div class="tile"><div class="label">Tours completed</div><div class="num">86</div><div class="small"><span class="up">▲ 12</span> vs last week</div></div>
<div class="tile"><div class="label">Offers written</div><div class="num">19</div><div class="small"><span class="up">▲ 4</span> vs last week</div></div>
<div class="tile"><div class="label">Median first response</div><div class="num">14 min</div><div class="small"><span class="dn">▼ 2 min slower</span> · target 15</div></div>
</div>
<div class="tile board"><div class="bh"><div class="label">Tours completed by agent</div><div class="label">Marker = target of ${target}</div></div>
${rows.map((r, i) => `<div class="row"><div class="num rk">${i + 1}</div><div class="nm">${r[0]}</div><div class="track"><i style="width:${Math.round(r[1] / max * 100)}%"></i><u style="left:${Math.round(target / max * 100)}%"></u></div><div class="num r">${r[1]}</div></div>`).join("")}
</div>
<div class="grid k2 ends"><div class="tile"><div class="label">Win of the week</div><p>Maya converted 5 of 14 tours to offers by sending a recap text within an hour of each tour.</p></div>
<div class="tile inv"><div class="label">One focus this week</div><p>${esc(f.focus)}</p></div></div>
<div class="foot"><span>Source: ${esc(f.source)} · ${esc(f.period)}</span><span>Internal team use · ${esc(f.manager)}</span></div>
</div></div>`; } });

T.push({ id: "one-on-one", name: "Agent 1:1 card", cat: "Team", w: 816, h: 1056, audience: "Manager and one agent",
  purpose: "A letter-size 1:1 prep card for one agent: four numbers against team and target, wins, the one gap, a five-minute role-play, and a written commitment.",
  fields: [{ key: "agent", label: "Agent", def: "Maya Ramirez" }, { key: "period", label: "Period", def: "Dec 1 to Dec 14" },
    { key: "gap", label: "The one gap", def: "Tour to offer is 9 points under the team. Ask for the offer before the tour ends." }, { key: "by", label: "Commitment due", def: "Friday, Dec 26" }],
  dataHint: "Paste this agent's numbers, the team medians, and your targets. Add any wins you noticed.",
  spec: ["Brand bar with the period.", "Eyebrow, the agent's name as the headline, one line naming the manager.", "Four metric tiles in a 2×2 grid. Each: label, value, team median and target in one line, a bar with a target marker.",
    "Two columns: three wins on the left as short facts; the one gap on the right in an inverted block.", "Role-play block: the scenario and the first line to practice.", "Commitment line with a due date and two signature rules."],
  compliance: ["Internal coaching document. Coach on behaviors and controllable activity. No customer personal details."],
  css: `.tp-one-on-one .body{gap:20px}.tp-one-on-one h1{font-size:calc(56px*var(--sd))}.tp-one-on-one .tile .num{font-size:calc(40px*var(--sd))}
.tp-one-on-one .tile{padding:14px 18px}.tp-one-on-one .inv p{font-size:17px;font-weight:600;line-height:1.35}
.tp-one-on-one .rp{border-top:1px solid var(--ink);padding-top:12px;display:grid;grid-template-columns:150px 1fr;gap:18px}
.tp-one-on-one .sig{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:22px;align-items:end}.tp-one-on-one .sig div{border-bottom:1px solid var(--ink);height:34px;font-size:13px;display:flex;align-items:flex-end;padding-bottom:5px}
.tp-one-on-one .sig span{font-size:10.5px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase}`,
  html(f) {
    const m = [["First response", "6 min", "Team 14 min · Target 15", 100, 40], ["Tour completion", "74%", "Team 68% · Target 70%", 74, 70], ["Tour to offer", "13%", "Team 22% · Target 20%", 43, 67], ["Rocket intro rate", "41%", "Team 35% · Target 50%", 41, 50]];
    return `<div class="tp tp-one-on-one" style="--w:816px;--h:1056px">${bar(f, f.period)}<div class="body">
<div class="head"><div class="eyebrow">1:1 prep · ${esc(f.team)}</div><h1>${esc(f.agent)}</h1><div class="lede">With ${esc(f.manager)}. Each number is this period against the team median and the target.</div></div>
<div class="grid k2">${m.map(x => `<div class="tile"><div class="label">${x[0]}</div><div class="num">${x[1]}</div><div class="small muted">${x[2]}</div><div class="track" style="margin-top:6px"><i style="width:${x[3]}%"></i><u style="left:${x[4]}%"></u></div></div>`).join("")}</div>
<div class="grid k2"><div><div class="label" style="margin-bottom:10px">Wins</div><ul class="ticks"><li>Fastest first response on the team.</li><li>Tour completion above target three periods running.</li><li>Two five-star reviews mention follow-through.</li></ul></div>
<div class="tile inv"><div class="label">The one gap</div><p>${esc(f.gap)}</p></div></div>
<div class="rp"><div class="label">Role-play · 5 min</div><div><b>Scenario:</b> last home of a three-home tour, the buyer likes it but wants to think.<br><b>First line:</b> "If this one came back at the right number, what would stop you from writing tonight?"</div></div>
<div><div class="label" style="margin-bottom:6px">Commitment · due ${esc(f.by)}</div><div class="sig"><div></div><div></div><div></div><span>By the due date I will</span><span>Agent</span><span>Manager</span></div></div>
<div class="foot"><span>Internal coaching document</span><span>${esc(f.brand)} · ${esc(f.team)}</span></div>
</div></div>`; } });

T.push({ id: "agenda", name: "Team meeting agenda", cat: "Team", w: 816, h: 1056, audience: "Agents",
  purpose: "A letter-size team meeting agenda with timeboxes and owners, the number of the week, last week's commitments, and the one behavior to leave with.",
  fields: [{ key: "date", label: "Meeting date", def: "Tuesday, Dec 23 · 9:00 AM" }, { key: "headline", label: "Meeting theme", def: "Speed to lead, then ask for the offer." },
    { key: "number", label: "Number of the week", def: "14 min" }, { key: "leave", label: "Leave with", def: "Every new tour request gets a call and a text inside 5 minutes." }],
  dataHint: "Paste the agenda items with minutes and owners, the number of the week and what it means, and last week's commitments with done or not done.",
  spec: ["Brand bar with the date.", "Eyebrow and the meeting theme as headline.", "Left column: up to six agenda rows, each with start time, title, one line of detail, and owner.",
    "Right column: number of the week in a tile with one sentence on what it means; last week's commitments as a checklist.", "Closing inverted band: the one behavior to leave with."],
  compliance: ["Internal team use."],
  css: `.tp-agenda .cols{display:grid;grid-template-columns:1.55fr 1fr;gap:28px;flex:1;min-height:0}
.tp-agenda .cols>div:first-child{display:flex;flex-direction:column}.tp-agenda .item{display:grid;grid-template-columns:62px 1fr;gap:14px;padding:12px 0;flex:1;align-content:center;border-top:1px solid var(--line)}.tp-agenda .item:first-child{border-top:1px solid var(--ink)}
.tp-agenda .item .num{font-size:calc(22px*var(--sd));padding-top:2px}.tp-agenda .item b{display:block;font-size:16px}.tp-agenda .item .o{font-size:11px;color:var(--muted);letter-spacing:.06em;text-transform:uppercase;font-weight:600;margin-top:3px}
.tp-agenda .side{display:flex;flex-direction:column;gap:18px}.tp-agenda .side .num{font-size:calc(58px*var(--sd))}
.tp-agenda .chk{list-style:none;display:grid;gap:10px;font-size:14px}.tp-agenda .chk li{display:grid;grid-template-columns:16px 1fr;gap:10px}.tp-agenda .chk i{width:14px;height:14px;border:1.5px solid var(--ink);margin-top:3px;border-radius:2px}.tp-agenda .chk i.d{background:var(--ink)}
.tp-agenda .leave{padding:16px 20px}.tp-agenda .leave p{font-size:19px;font-weight:600;line-height:1.3}`,
  html(f) {
    const it = [["9:00", "Wins", "Three closings, two new listings. Names and what worked.", "Orlando · 5 min"], ["9:05", "The number of the week", "Median first response and what it cost us.", "Orlando · 10 min"], ["9:15", "Role-play: the 5-minute callback", "Pairs. One calls, one is the buyer. Swap.", "All · 15 min"],
      ["9:30", "Market minute", "What changed for buyers and sellers this month.", "Priya · 5 min"], ["9:35", "Rocket intro, the right way", "An option, never a condition. The three-way text.", "Daniel · 10 min"], ["9:45", "Commitments", "One behavior each, written down.", "All · 5 min"]];
    return `<div class="tp tp-agenda" style="--w:816px;--h:1056px">${bar(f, f.date)}<div class="body">
<div class="head"><div class="eyebrow">Team meeting · ${esc(f.team)}</div><h1>${esc(f.headline)}</h1></div>
<div class="cols"><div>${it.map(x => `<div class="item"><div class="num">${x[0]}</div><div><b>${x[1]}</b><span class="muted">${x[2]}</span><div class="o">${x[3]}</div></div></div>`).join("")}</div>
<div class="side"><div class="tile"><div class="label">Number of the week</div><div class="num">${esc(f.number)}</div><div class="small muted">Median first response. The target is 15. The top five agents are under 6.</div></div>
<div><div class="label" style="margin-bottom:10px">Last week's commitments</div><ul class="chk"><li><i class="d"></i><span>Recap text after every tour</span></li><li><i class="d"></i><span>Update notes same day</span></li><li><i></i><span>Rocket intro on every first consult</span></li></ul></div></div></div>
<div class="tile inv leave"><div class="label">Leave with</div><p>${esc(f.leave)}</p></div>
<div class="foot"><span>Internal team use</span><span>${esc(f.manager)} · ${esc(f.brand)}</span></div>
</div></div>`; } });

T.push({ id: "recognition", name: "Recognition card", cat: "Team", w: 1080, h: 1080, audience: "Team channel, social with permission",
  purpose: "A square recognition card for a closing or a standout week: the agent's name set large, three facts, and a line from the manager.",
  fields: [{ key: "agent", label: "Agent", def: "Daniel Kim" }, { key: "kicker", label: "Kicker", def: "Just closed" }, { key: "where", label: "Where and when", def: "Redondo Beach · Buyer side · Closed Dec 18" },
    { key: "count", label: "Big numeral", def: "07" }, { key: "countLabel", label: "Numeral label", def: "Closings this quarter" }, { key: "quote", label: "Manager line", def: "Three offers, two inspections, one calm client. That is the job done right." }],
  dataHint: "Paste the closing details you are cleared to share and one line on what made it stand out.",
  spec: ["Brand bar with the team name.", "A very large outlined numeral sits behind the content at the lower right with its label.", "Kicker as eyebrow, the agent's name as a very large headline, where-and-when line beneath.",
    "Three fact tiles in a row.", "A one-sentence line from the manager, attributed."],
  compliance: ["Client names, photos, and the street address appear only with the client's written permission.", "No sale price unless the client has agreed or it is already public record and policy allows."],
  css: `.tp-recognition .body{padding:56px 60px 36px;gap:30px}.tp-recognition h1{font-size:calc(132px*var(--sd));position:relative}
.tp-recognition .eyebrow{font-size:17px}.tp-recognition .lede{font-size:24px;position:relative}
.tp-recognition .ghost{position:absolute;right:36px;bottom:70px;font-size:560px;line-height:.8;color:transparent;-webkit-text-stroke:2px var(--accent);opacity:.55;font-family:var(--fd),serif;font-weight:var(--wd);letter-spacing:-.04em}
.tp-recognition .gl{position:absolute;right:60px;bottom:74px;text-align:right}
.tp-recognition .facts{width:66%;position:relative}.tp-recognition .facts .num{font-size:calc(46px*var(--sd))}.tp-recognition .facts .tile{padding:20px 22px}
.tp-recognition blockquote{font-size:34px;line-height:1.3;max-width:17ch;font-weight:500;position:relative}.tp-recognition cite{display:block;font-style:normal;font-size:13px;color:var(--muted);margin-top:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}`,
  html(f) {
    return `<div class="tp tp-recognition" style="--w:1080px;--h:1080px">${bar(f, f.team)}<div class="body">
<div class="ghost" aria-hidden="true">${esc(f.count)}</div><div class="gl label">${esc(f.countLabel)}</div>
<div class="head"><div class="eyebrow">${esc(f.kicker)}</div><h1>${esc(f.agent)}</h1><div class="lede">${esc(f.where)}</div></div>
<div class="grid k3 facts"><div class="tile"><div class="label">In escrow</div><div class="num">24 days</div></div><div class="tile"><div class="label">Offers written</div><div class="num">3</div></div><div class="tile"><div class="label">Client review</div><div class="num">5 of 5</div></div></div>
<blockquote>${esc(f.quote)}<cite>${esc(f.manager)}</cite></blockquote>
<div class="foot" style="border-top:0"><span>Shared with client permission</span><span></span></div>
</div></div>`; } });

T.push({ id: "pipeline-3d", name: "3D pipeline board", cat: "Team", w: 1600, h: 900, audience: "Team meeting screen",
  purpose: "A wide meeting-screen board that shows the week's pipeline as a stepped 3D stack, one slab per stage, with the exact counts and stage-to-stage conversion listed beside it and the biggest drop called out.",
  fields: [{ key: "period", label: "Period", def: "Week of Dec 14" }, { key: "headline", label: "Headline (the finding)", def: "Tours are not becoming offers." },
    { key: "lede", label: "One line under it", def: "Seven in ten completed tours end without an offer. That is the stage to coach this week." }, { key: "source", label: "Source", def: "Team Dashboard export" }],
  dataHint: "Paste stage counts for the period: contacts, tours requested, tours completed, offers, escrows, closings.",
  spec: ["Brand bar with the period.", "Left column: eyebrow, the finding as headline, one supporting line, then a table of stages with count and conversion from the prior stage. The stage with the lowest conversion carries a ▼ and a chip.",
    "Right: a CSS 3D stepped stack. One square slab per stage, largest at the bottom. Slab area is proportional to the count (side = square root of count ÷ largest count). Slab tint steps from light to full accent going up. No labels on the slabs; the table swatches carry the key.",
    "Pure CSS transforms (perspective, rotateX, rotateZ, translateZ). The stack eases to a second angle on hover. No chart library."],
  compliance: ["Internal team use. The 3D stack is a picture of proportion; the table is the record. Keep every count visible as text."],
  css: `.tp-pipeline-3d .body{flex-direction:row;gap:40px;padding:44px 56px 32px}.tp-pipeline-3d .left{width:600px;flex:none;display:flex;flex-direction:column;justify-content:space-between;gap:22px}
.tp-pipeline-3d h1{font-size:calc(66px*var(--sd))}.tp-pipeline-3d td{font-size:16px;padding:11px 10px 11px 0}.tp-pipeline-3d td .num{font-size:calc(24px*var(--sd))}
.tp-pipeline-3d .sw{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:10px;vertical-align:-2px;background:color-mix(in srgb,var(--accent) calc(var(--p)*1%),var(--card));border:1px solid var(--line)}
.tp-pipeline-3d .scene{flex:1;min-width:0;position:relative;perspective:2200px}
.tp-pipeline-3d .stack{position:absolute;left:50%;top:56%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(58deg) rotateZ(-42deg);transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.tp-pipeline-3d:hover .stack{transform:rotateX(52deg) rotateZ(-28deg)}
.tp-pipeline-3d .slab{--side:calc(540px*var(--s));position:absolute;width:var(--side);height:var(--side);left:calc(var(--side)/-2);top:calc(var(--side)/-2);transform:translateZ(calc(var(--i)*46px + 46px));transform-style:preserve-3d;--c:color-mix(in srgb,var(--accent) calc(var(--p)*1%),var(--card));background:var(--c);outline:1px solid color-mix(in srgb,var(--ink) 22%,transparent)}
.tp-pipeline-3d .slab::before{content:"";position:absolute;left:0;right:0;top:100%;height:46px;transform-origin:top;transform:rotateX(-90deg);background:color-mix(in srgb,var(--c) 78%,var(--ink))}
.tp-pipeline-3d .slab::after{content:"";position:absolute;top:0;bottom:0;right:100%;width:46px;transform-origin:right;transform:rotateY(-90deg);background:color-mix(in srgb,var(--c) 60%,var(--ink))}
.tp-pipeline-3d .floor{position:absolute;width:760px;height:760px;left:-380px;top:-380px;border:1px dashed var(--line);border-radius:6px}
@media (prefers-reduced-motion:reduce){.tp-pipeline-3d .stack{transition:none}}`,
  html(f) {
    const st = [["Contacts", 420, null], ["Tours requested", 168, "40%"], ["Tours completed", 112, "67%"], ["Offers written", 31, "28%"], ["In escrow", 14, "45%"], ["Closed", 9, "64%"]];
    const tint = [22, 36, 50, 66, 82, 100];
    return `<div class="tp tp-pipeline-3d" style="--w:1600px;--h:900px">${bar(f, f.period)}<div class="body">
<div class="left"><div class="head"><div class="eyebrow">Pipeline · ${esc(f.team)}</div><h1>${esc(f.headline)}</h1><div class="lede">${esc(f.lede)}</div></div>
<table><thead><tr><th>Stage</th><th class="r">Count</th><th class="r">From prior stage</th></tr></thead><tbody>
${st.map((s, i) => `<tr><td><span class="sw" style="--p:${tint[i]}"></span>${s[0]}</td><td class="r"><span class="num">${s[1]}</span></td><td class="r">${s[2] ? (i === 3 ? `<span class="dn">▼ ${s[2]}</span> <span class="chip">Biggest drop</span>` : s[2]) : '<span class="muted">start</span>'}</td></tr>`).join("")}
</tbody></table>
<div class="foot"><span>Source: ${esc(f.source)} · ${esc(f.period)}</span><span>Slab area is proportional to count</span></div></div>
<div class="scene" aria-hidden="true"><div class="stack"><div class="floor"></div>
${st.map((s, i) => `<div class="slab" style="--s:${Math.sqrt(s[1] / 420).toFixed(3)};--i:${i};--p:${tint[i]}"></div>`).join("")}
</div></div>
</div></div>`; } });

T.push({ id: "pricing", name: "Seller pricing one-pager", cat: "Clients", w: 816, h: 1056, audience: "Seller at the listing consult",
  purpose: "A letter-size pricing page for a listing consultation: three price positions with what each signals, the comparable sales behind them, and an estimated net.",
  fields: [{ key: "address", label: "Property", def: "2417 Ruhland Ave, Redondo Beach" }, { key: "headline", label: "Headline", def: "Three ways to price your home." }, { key: "asof", label: "Data as of", def: "Dec 20, 2026" }],
  dataHint: "Paste the comps (address, beds, baths, sq ft, sold price, sold date), your three price points, expected days for each, and the seller's payoff and cost estimates if you have them.",
  spec: ["Brand bar with the data date.", "Eyebrow with the property, headline, one-sentence lede.", "Three tier tiles: stretch, market, quick. Each: price, likely days to an accepted offer as a range, one line on what the price signals to buyers. The recommended tier is filled with the accent.",
    "Comparable sales table, up to five rows: address, beds/baths, sq ft, sold price, price per sq ft, sold date.", "Estimated net strip: price, minus payoff, minus selling costs, equals estimated net. Every figure labeled as an estimate.", "Footer disclaimer and contact line."],
  compliance: ["Must carry: \"This is a broker price opinion, not an appraisal.\"", "Comps are facts from the MLS with dates. No neighborhood character, school, or demographic language.", "Net figures are estimates; the escrow or title officer provides final numbers."],
  css: `.tp-pricing .body{gap:20px}.tp-pricing h1{font-size:calc(48px*var(--sd))}.tp-pricing .tile{padding:20px}.tp-pricing .tile .num{font-size:calc(36px*var(--sd))}.tp-pricing .tile p{font-size:13.5px;line-height:1.42}.tp-pricing td{padding:11px 10px 11px 0}.tp-pricing td.r{padding-right:0}
.tp-pricing .net{display:grid;grid-template-columns:1fr 18px 1fr 18px 1fr 18px 1.15fr;align-items:end;gap:8px;border-top:1px solid var(--ink);padding-top:12px}
.tp-pricing .net .num{font-size:calc(27px*var(--sd))}.tp-pricing .net .op{font-size:20px;color:var(--muted);padding-bottom:1px}.tp-pricing .net .res .num{font-size:calc(38px*var(--sd));color:var(--accent)}`,
  html(f) {
    const c = [["2309 Ruhland Ave", "3 / 2", "1,480", "$1,512,000", "$1,022", "Nov 14"], ["2506 Curtis Ave", "3 / 2", "1,390", "$1,465,000", "$1,054", "Oct 30"], ["2212 Vanderbilt Ln", "4 / 2", "1,610", "$1,590,000", "$988", "Oct 9"], ["2420 Huntington Ln", "3 / 1.75", "1,420", "$1,438,000", "$1,013", "Sep 22"]];
    return `<div class="tp tp-pricing" style="--w:816px;--h:1056px">${bar(f, "As of " + f.asof)}<div class="body">
<div class="head"><div class="eyebrow">Pricing strategy · ${esc(f.address)}</div><h1>${esc(f.headline)}</h1><div class="lede">Each position is built from the four closest recent sales. The price you choose sets who tours in week one.</div></div>
<div class="grid k3">
<div class="tile"><div class="label">Stretch</div><div class="num">$1,575,000</div><div class="small muted">45 to 70 days to offer</div><p>Tests the top of the range. Expect fewer tours and a likely reduction.</p></div>
<div class="tile pick"><div class="label">Market · recommended</div><div class="num">$1,499,000</div><div class="small muted">14 to 30 days to offer</div><p>In line with the last four sales. Draws the widest buyer pool.</p></div>
<div class="tile"><div class="label">Quick</div><div class="num">$1,449,000</div><div class="small muted">7 to 14 days to offer</div><p>Priced under the comps to invite multiple offers.</p></div></div>
<div><div class="label" style="margin-bottom:10px">Comparable sales</div><table><thead><tr><th>Address</th><th>Bd / Ba</th><th class="r">Sq ft</th><th class="r">Sold price</th><th class="r">$ / sq ft</th><th class="r">Sold</th></tr></thead><tbody>
${c.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="r">${r[2]}</td><td class="r">${r[3]}</td><td class="r">${r[4]}</td><td class="r">${r[5]}</td></tr>`).join("")}</tbody></table></div>
<div><div class="label" style="margin-bottom:8px">Estimated net at the market price</div><div class="net"><div><div class="num">$1,499,000</div><div class="small muted">Price</div></div><div class="op">−</div><div><div class="num">$612,000</div><div class="small muted">Est. loan payoff</div></div><div class="op">−</div><div><div class="num">$89,900</div><div class="small muted">Est. selling costs</div></div><div class="op">=</div><div class="res"><div class="num">$797,100</div><div class="small muted">Estimated net</div></div></div></div>
<div class="foot"><span>This is a broker price opinion, not an appraisal. Sales from the MLS as of ${esc(f.asof)}. Net figures are estimates; your escrow officer provides final numbers.</span><span style="text-align:right;white-space:nowrap">${esc(f.contact)}</span></div>
</div></div>`; } });

T.push({ id: "buyer-roadmap", name: "Buyer roadmap", cat: "Clients", w: 816, h: 1056, audience: "Buyer at the first consultation",
  purpose: "A letter-size roadmap a buyer takes home from the first consultation: six steps from consult to keys, what to bring, and a plainly worded financing choice.",
  fields: [{ key: "client", label: "Prepared for", def: "the Nguyen family" }, { key: "headline", label: "Headline", def: "From first tour to keys." }, { key: "agent", label: "Agent", def: "Priya Shah" }],
  dataHint: "Paste the buyer's name, target areas, timing, and anything already done (pre-approval, agreement signed).",
  spec: ["Brand bar with the agent's name.", "Eyebrow naming who it was prepared for, headline, one-sentence lede.", "Six numbered steps in order, each with a title, one plain sentence, and typical timing on the right. Numbers are large display numerals because the order is real.",
    "Two tiles: what to bring to the consult; financing as the buyer's choice.", "Footer with the Equal Housing line and contact."],
  compliance: ["Financing tile must say Rocket Mortgage is one option and never a condition of working with the agent, and must cue the affiliated business disclosure.", "No interest rates, payments, or approval promises. Loan questions go to a licensed loan officer.", "Timing is described as typical and variable.", "End with the Equal Housing Opportunity line."],
  css: `.tp-buyer-roadmap .body{gap:16px}.tp-buyer-roadmap h1{font-size:calc(50px*var(--sd))}
.tp-buyer-roadmap ol{list-style:none}.tp-buyer-roadmap ol li{display:grid;grid-template-columns:54px 1fr 120px;gap:14px;align-items:baseline;padding:8px 0;border-top:1px solid var(--line)}.tp-buyer-roadmap ol li:first-child{border-top:1px solid var(--ink)}
.tp-buyer-roadmap ol .num{font-size:calc(34px*var(--sd));color:var(--accent)}.tp-buyer-roadmap ol b{font-size:16px;display:block}.tp-buyer-roadmap ol .t{font-size:12px;color:var(--muted);text-align:right}
.tp-buyer-roadmap .tile{font-size:13.5px}.tp-buyer-roadmap .tile p{line-height:1.45}`,
  html(f) {
    const s = [["Consultation", "We agree on budget, areas, and must-haves, and sign a buyer representation agreement before touring.", "Day 1"], ["Financing conversation", "Talk with a licensed loan officer of your choice and get pre-approved.", "Typically week 1"], ["Tours", "See homes in person. After each tour we compare it against your list.", "Varies"],
      ["Offer", "We review recent sales, choose terms, and write. Sellers may counter.", "1 to 3 days per offer"], ["Escrow", "Inspections, appraisal, and loan approval. Each has a deadline we track together.", "Typically 21 to 45 days"], ["Closing", "Final walkthrough, signing, funding, and keys.", "Closing day"]];
    return `<div class="tp tp-buyer-roadmap" style="--w:816px;--h:1056px">${bar(f, f.agent)}<div class="body">
<div class="head"><div class="eyebrow">Buyer roadmap · prepared for ${esc(f.client)}</div><h1>${esc(f.headline)}</h1><div class="lede">Six steps, in order. Timing is typical for our area and changes with the home and the loan.</div></div>
<ol>${s.map((x, i) => `<li><div class="num">${i + 1}</div><div><b>${x[0]}</b><span class="muted">${x[1]}</span></div><div class="t">${x[2]}</div></li>`).join("")}</ol>
<div class="grid k2"><div class="tile"><div class="label">Bring to our consult</div><ul class="ticks" style="margin-top:4px"><li>Your target monthly budget</li><li>Areas and commute limits</li><li>Three must-haves, three nice-to-haves</li></ul></div>
<div class="tile"><div class="label">Financing is your choice</div><p>Rocket Mortgage is one option and is never a condition of working with us. You are free to use any lender. Redfin and Rocket are affiliated; ask for the affiliated business disclosure. Rates and loan terms come only from a licensed loan officer.</p></div></div>
<div class="foot"><span>Equal Housing Opportunity. ${esc(f.brand)}.</span><span style="text-align:right">${esc(f.agent)} · ${esc(f.contact)}</span></div>
</div></div>`; } });

T.push({ id: "market-card", name: "Market update card", cat: "Clients", w: 1080, h: 1350, audience: "Clients and sphere, social 4:5",
  purpose: "A 4:5 market update card for social or text: one finding as the headline, four stats with year-over-year direction, a supply meter, and one takeaway each for buyers and sellers.",
  fields: [{ key: "area", label: "Area", def: "South Bay" }, { key: "month", label: "Month", def: "November 2026" }, { key: "headline", label: "Headline (the finding)", def: "More homes, steadier prices." },
    { key: "source", label: "Source and date", def: "Add report name and data date" }],
  dataHint: "Paste the month's numbers with their source: median price, days on market, sale-to-list, active listings, months of supply, each with last year's value.",
  spec: ["Brand bar with the month.", "Eyebrow with the area, the month's finding as headline.", "Four stat tiles in a 2×2 grid: value in large display numerals, label, year-over-year change with ▲ or ▼.",
    "Supply meter: one horizontal track in three labeled zones (seller, balanced, buyer) with a marker at this month's months of supply and the value printed.", "Two takeaway tiles: if you are buying, if you are selling. One sentence each, a fact then an action.", "Footer with source, data date, and the Equal Housing line."],
  compliance: ["Every number comes from the named source with its date. No forecasts stated as fact.", "Area descriptions are market facts only. No school, safety, or demographic language.", "No rate quotes. Equal Housing Opportunity line in the footer."],
  css: `.tp-market-card .body{padding:48px 56px 32px;gap:30px}.tp-market-card h1{font-size:calc(92px*var(--sd))}.tp-market-card .eyebrow{font-size:15px}
.tp-market-card .tile{padding:26px 28px}.tp-market-card .tile .num{font-size:calc(84px*var(--sd))}.tp-market-card .tile .small{font-size:15px}.tp-market-card .label{font-size:13px}
.tp-market-card .meter{position:relative;height:34px;display:grid;grid-template-columns:4fr 2fr 4fr;gap:3px;margin-top:10px}.tp-market-card .meter div{background:var(--line);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.tp-market-card .meter div:first-child{border-radius:6px 0 0 6px}.tp-market-card .meter div:nth-child(3){border-radius:0 6px 6px 0}
.tp-market-card .meter u{position:absolute;top:-8px;bottom:-8px;width:4px;background:var(--accent);border-radius:2px}
.tp-market-card .take p{font-size:21px;line-height:1.38}.tp-market-card .foot{font-size:12px}`,
  html(f) {
    const s = [["Median sale price", "$1.42M", "up", "▲ 2.1% vs last year"], ["Median days on market", "27", "dn", "▼ 6 days slower"], ["Sale-to-list price", "99.4%", "dn", "▼ 0.9 pts"], ["Active listings", "612", "up", "▲ 18% vs last year"]];
    return `<div class="tp tp-market-card" style="--w:1080px;--h:1350px">${bar(f, f.month)}<div class="body">
<div class="head"><div class="eyebrow">${esc(f.area)} housing market</div><h1>${esc(f.headline)}</h1></div>
<div class="grid k2">${s.map(x => `<div class="tile"><div class="label">${x[0]}</div><div class="num">${x[1]}</div><div class="small"><span class="${x[2]}">${x[3]}</span></div></div>`).join("")}</div>
<div><div style="display:flex;justify-content:space-between;align-items:baseline"><div class="label">Months of supply</div><div><span class="num" style="font-size:calc(30px*var(--sd))">2.6</span> <span class="small muted">months</span></div></div>
<div class="meter"><div>Seller market</div><div>Balanced</div><div>Buyer market</div><u style="left:26%"></u></div>
<div class="small muted" style="display:flex;justify-content:space-between;margin-top:10px"><span>0</span><span>4</span><span>6</span><span>10</span></div></div>
<div class="grid k2 take"><div class="tile"><div class="label">If you are buying</div><p>You have more homes to choose from than last year. Tour early in the week and write with terms, not just price.</p></div>
<div class="tile inv"><div class="label">If you are selling</div><p>Buyers are comparing more options. Price to the last four sales and launch fully prepared.</p></div></div>
<div class="foot"><span>Source: ${esc(f.source)}. Past results do not predict future prices. Equal Housing Opportunity.</span><span style="text-align:right;white-space:nowrap">${esc(f.contact)}</span></div>
</div></div>`; } });

T.push({ id: "listing-flyer", name: "Listing flyer", cat: "Clients", w: 816, h: 1056, audience: "Open house visitors and buyers",
  purpose: "A letter-size listing flyer: hero photo slot, price and address, the five core facts, property features, open house times, and the agent's contact.",
  fields: [{ key: "price", label: "Price", def: "$1,499,000" }, { key: "address", label: "Address", def: "2417 Ruhland Ave, Redondo Beach, CA 90278" }, { key: "open", label: "Open house", def: "Sat and Sun · 1 to 4 PM" }, { key: "agent", label: "Agent", def: "Elena Vargas" }],
  dataHint: "Paste the MLS facts and the feature list. Attach or describe the hero photo.",
  spec: ["Brand bar with the listing status.", "Hero photo slot directly under the bar, full width, 16:9 crop. In the reference it is a labeled placeholder; place my photo there.", "Price in display numerals with the address beneath.",
    "Facts row with five cells: beds, baths, square feet, lot, year built.", "Two columns: property features as a short list; a tile with open house times and the agent's contact.", "Footer with the Equal Housing line, DRE number slot, and the MLS accuracy note."],
  compliance: ["Describe the property only: rooms, finishes, systems, lot, permitted work. No words about who should live there, schools, safety, or the people nearby.", "Facts come from the MLS. Mark anything unverified as \"buyer to verify.\"", "Equal Housing Opportunity line and DRE number in the footer."],
  css: `.tp-listing-flyer .photo{height:420px;flex:none;background:repeating-linear-gradient(135deg,var(--card) 0 14px,var(--line) 14px 15px);border-bottom:1px solid var(--line);display:grid;place-items:center}
.tp-listing-flyer .photo span{background:var(--ground);border:1px solid var(--line);padding:8px 14px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:600}
.tp-listing-flyer .body{padding-top:26px;gap:20px}.tp-listing-flyer .pr{font-size:calc(58px*var(--sd))}.tp-listing-flyer .ad{font-size:18px;font-weight:500;margin-top:6px}
.tp-listing-flyer .facts{display:grid;grid-template-columns:repeat(5,1fr);border-top:1px solid var(--ink);border-bottom:1px solid var(--line)}.tp-listing-flyer .facts div{padding:12px 0}.tp-listing-flyer .facts .num{font-size:calc(26px*var(--sd))}
.tp-listing-flyer .cols{display:grid;grid-template-columns:1.3fr 1fr;gap:26px}.tp-listing-flyer .tile .num{font-size:calc(22px*var(--sd));line-height:1.15}`,
  html(f) {
    return `<div class="tp tp-listing-flyer" style="--w:816px;--h:1056px">${bar(f, "New listing")}<div class="photo"><span>Hero photo · 16:9</span></div><div class="body">
<div><div class="num pr">${esc(f.price)}</div><div class="ad">${esc(f.address)}</div></div>
<div class="facts"><div><div class="num">3</div><div class="label">Beds</div></div><div><div class="num">2</div><div class="label">Baths</div></div><div><div class="num">1,465</div><div class="label">Sq ft</div></div><div><div class="num">5,200</div><div class="label">Lot sq ft</div></div><div><div class="num">1958</div><div class="label">Year built</div></div></div>
<div class="cols"><div><div class="label" style="margin-bottom:10px">Property features</div><ul class="ticks"><li>Kitchen remodeled in 2022 with quartz counters</li><li>Original oak floors, refinished</li><li>Primary suite with a walk-in closet</li><li>Detached two-car garage, alley access</li><li>New roof in 2021, permitted</li></ul></div>
<div class="tile"><div class="label">Open house</div><div class="num">${esc(f.open)}</div><div style="margin-top:8px"><b>${esc(f.agent)}</b><div class="small muted">${esc(f.contact)}</div></div></div></div>
<div class="foot"><span>Equal Housing Opportunity. Information from the MLS, deemed reliable but not guaranteed; buyer to verify.</span><span style="text-align:right;white-space:nowrap">${esc(f.brand)}</span></div>
</div></div>`; } });

T.push({ id: "recruiting", name: "Recruiting one-pager", cat: "Recruiting", w: 816, h: 1056, audience: "Agents you are recruiting",
  purpose: "A letter-size page to leave with an agent you are recruiting: one promise as the headline, three reasons with proof slots, the first 30 days, and one easy next step.",
  fields: [{ key: "headline", label: "Headline", def: "Customers on day one. Coaching every week." }, { key: "lede", label: "One line under it", def: "What working on this team looks like, in plain terms." },
    { key: "cta", label: "Next step", def: "Coffee, 20 minutes. No pitch deck." }],
  dataHint: "Paste the three reasons you want to lead with and the proof for each, using only claims recruiting has approved.",
  spec: ["Brand bar with the market.", "Eyebrow, headline that makes one promise, one-line lede.", "Three reason tiles side by side: a short title, two sentences, and a proof line in small type.",
    "First 30 days as four numbered week blocks in a row. The order is real, so the numbers stay.", "Accent band with the single next step and the manager's contact.", "Footer with the no-income-promise line."],
  compliance: ["No income, commission, or production promises. No comparisons to named competitors.", "Benefits and employment terms only as written by recruiting or HR; leave a slot where unconfirmed.", "Equal opportunity employer line where company policy requires it."],
  css: `.tp-recruiting h1{font-size:calc(54px*var(--sd))}.tp-recruiting .tile p{font-size:13.5px;line-height:1.45}.tp-recruiting .tile .pf{font-size:11px;color:var(--muted);border-top:1px solid var(--line);padding-top:8px;margin-top:auto}
.tp-recruiting .k3 .tile{min-height:216px}.tp-recruiting .wk{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:1px solid var(--ink)}
.tp-recruiting .wk div{padding:12px 14px 0 0}.tp-recruiting .wk .num{font-size:calc(30px*var(--sd));color:var(--accent)}.tp-recruiting .wk b{display:block;font-size:14px;margin:4px 0 2px}.tp-recruiting .wk span{font-size:12.5px;color:var(--muted)}
.tp-recruiting .cta{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-direction:row;padding:24px 24px}.tp-recruiting .cta p{font-size:calc(26px*var(--sd));font-family:var(--fd),serif;font-weight:var(--wd);text-transform:var(--cd);line-height:1.1}`,
  html(f) {
    return `<div class="tp tp-recruiting" style="--w:816px;--h:1056px">${bar(f, f.team)}<div class="body">
<div class="head"><div class="eyebrow">Join the team · ${esc(f.team)}</div><h1>${esc(f.headline)}</h1><div class="lede">${esc(f.lede)}</div></div>
<div class="grid k3">
<div class="tile"><h2>Customers come to you</h2><p>Buyers and sellers start on Redfin and are routed to agents. Your time goes to serving people, not prospecting.</p><div class="pf">Proof: add your team's routed-customer figure</div></div>
<div class="tile"><h2>A manager in the numbers</h2><p>A weekly 1:1 built on your own data: one win, one gap, one role-play, one commitment.</p><div class="pf">Proof: add a sample 1:1 card</div></div>
<div class="tile"><h2>One team, one lender option</h2><p>Rocket Mortgage is there when your client chooses it, with a loan officer you know by name.</p><div class="pf">Proof: add your Rocket partner's name</div></div></div>
<div><div class="label" style="margin-bottom:10px">Your first 30 days</div><div class="wk"><div><div class="num">1</div><b>Set up</b><span>Tools, licensing, shadow two tours.</span></div><div><div class="num">2</div><b>First customers</b><span>Take routed tours with a mentor.</span></div><div><div class="num">3</div><b>First offers</b><span>Write with your manager on the call.</span></div><div><div class="num">4</div><b>First 1:1 on your data</b><span>Set the next 60 days.</span></div></div></div>
<div class="tile pick cta"><p>${esc(f.cta)}</p><div style="text-align:right"><b>${esc(f.manager)}</b><div class="small muted">${esc(f.contact)}</div></div></div>
<div class="foot"><span>This page describes the role. It is not a promise of income or production. Employment terms come from the offer letter.</span><span style="text-align:right;white-space:nowrap">${esc(f.brand)}</span></div>
</div></div>`; } });

/* ---------- builders ---------- */
const HOUSE_RULES = [
  "Use the style file verbatim. Add no colors, gradients, shadows, glows, emoji, stock icons, or rounded-everything defaults that are not in it.",
  "One accent color. The green and the behind color appear only on a value compared with a target or a prior period, always with ▲ or ▼. ▲ means better and ▼ means worse, whichever way the number moved; add the word (faster, slower, over, under).",
  "The display face is for the headline and numerals only. The body face is for everything else. No third typeface.",
  "Where the structure asks for a headline, it states a finding in ten words or fewer, never a label such as \"Weekly update.\" Where the structure names what the headline is (an agent's name, a price), use exactly that.",
  "Keep the fixed design size, the section order, and the class names from the reference. If my content is longer than its slot, cut words. Never shrink type below 10.5px.",
  "Text is left-aligned. Numbers in tables are right-aligned with tabular figures.",
  "One visual per section. No decorative charts, no filler tiles, no lorem ipsum."
];
const DATA_RULES = [
  "Every name and number in the reference markup is a placeholder. Replace each one from MY DATA only.",
  "Echo my numbers exactly as given. Do not round differently, average, or infer a value I did not give.",
  "If a value is missing, show an em dash in its place and list it under Gaps.",
  "A detail marked BLANK is not set. Never reuse the sample text from the reference markup for it.",
  "If a detail I did set disagrees with MY DATA, keep my wording and say so under Check before sharing."
];
/* What a blank detail means in the prompt. "write": the AI writes it from the data. "keep": the default is a real default.
   Anything else: taken from the data, or shown as a gap. The preview's sample text never reaches the prompt as if it were the user's. */
const FIELD_MODE = {
  write: ["scoreboard.headline", "scoreboard.focus", "one-on-one.gap", "agenda.headline", "agenda.leave", "pipeline-3d.headline", "pipeline-3d.lede", "market-card.headline"],
  keep: ["scoreboard.source", "pipeline-3d.source", "recognition.kicker", "recognition.countLabel", "pricing.headline", "buyer-roadmap.headline", "recruiting.headline", "recruiting.lede", "recruiting.cta"]
};
function blankCount(tpl, state) { const mine = (state && state.fields && state.fields[tpl.id]) || {}; return tpl.fields.filter(x => !(mine[x.key] || "").trim() && FIELD_MODE.keep.indexOf(tpl.id + "." + x.key) < 0).length; }
const FLOOR = [
  "Fair Housing: describe properties and market facts only. Nothing about who lives somewhere, schools, safety, or any protected class (federal and California).",
  "Rocket Mortgage is an option, never a condition. No rates, payments, or approval promises. Cue the affiliated business disclosure on client pages that mention it.",
  "Any price opinion carries \"This is not an appraisal.\"",
  "This is a draft for a person to review and send. Do not address it to a client as if it has been sent."
];

function values(tpl, state) {
  const f = {}; GLOBAL_FIELDS.forEach(g => f[g.key] = (state && state.globals && state.globals[g.key] != null && state.globals[g.key] !== "") ? state.globals[g.key] : g.def);
  const mine = (state && state.fields && state.fields[tpl.id]) || {};
  tpl.fields.forEach(x => f[x.key] = (mine[x.key] != null && mine[x.key] !== "") ? mine[x.key] : x.def);
  return f;
}
function css(tpl, state) { return kitCss(state && state.kit, state && state.accent) + BASE_CSS + "\n" + tpl.css; }
function markup(tpl, state) { return tpl.html(values(tpl, state)); }
function standalone(tpl, state) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(tpl.name)}</title>
<link rel="stylesheet" href="${FONT_HREF}">
<style>
html,body{margin:0;background:#D9DBE0}body{padding:20px 0;overflow-x:hidden}.stage{position:relative;margin:0 auto}.fit{transform-origin:top left;position:absolute;left:0;top:0}
${css(tpl, state)}
</style></head><body>
<div class="stage"><div class="fit">
${markup(tpl, state)}
</div></div>
<script>(function(){var s=document.querySelector(".stage"),f=s.firstElementChild,W=${tpl.w},H=${tpl.h};function fit(){var k=Math.min(1,(document.documentElement.clientWidth-24)/W);f.style.transform="scale("+k+")";s.style.width=W*k+"px";s.style.height=H*k+"px"}fit();addEventListener("resize",fit)})();</script>
</body></html>`;
}
function prompt(tpl, state) {
  const f = values(tpl, state), kit = KITS[(state && state.kit)] || KITS.market, data = (state && state.data && state.data[tpl.id] || "").trim();
  const L = [];
  L.push("ROLE", "You are a senior visual designer and front-end builder. Rebuild the finished page below exactly, then fill it with my data.", "");
  L.push("WHAT TO BUILD", tpl.name + ". " + tpl.purpose, "Audience: " + tpl.audience + ".", "Output: one self-contained HTML page (an artifact if you can make one), fixed design size " + tpl.w + "×" + tpl.h + " px, scaled down to fit narrower screens. Plain HTML and CSS. The only external resource allowed is the Google Fonts link given below.", "");
  const mine = (state && state.fields && state.fields[tpl.id]) || {};
  L.push("MY DETAILS"); GLOBAL_FIELDS.forEach(x => L.push("- " + x.label + ": " + f[x.key]));
  tpl.fields.forEach(x => { const k = tpl.id + "." + x.key, v = (mine[x.key] || "").trim();
    L.push("- " + x.label + ": " + (v ? v : FIELD_MODE.keep.indexOf(k) >= 0 ? f[x.key] : FIELD_MODE.write.indexOf(k) >= 0 ? "[BLANK: write this from MY DATA, following the design rules]" : "[BLANK: take this from MY DATA; if it is not there, show an em dash and list it under Gaps]")); });
  L.push("");
  L.push("MY DATA", data || "[PASTE HERE: " + tpl.dataHint + "]", "");
  L.push("STRUCTURE, TOP TO BOTTOM"); tpl.spec.forEach((s, i) => L.push((i + 1) + ". " + s)); L.push("");
  L.push("DESIGN RULES"); HOUSE_RULES.forEach((s, i) => L.push((i + 1) + ". " + s)); L.push("");
  L.push("DATA RULES"); DATA_RULES.forEach((s, i) => L.push((i + 1) + ". " + s)); L.push("");
  L.push("COMPLIANCE"); tpl.compliance.concat(FLOOR).forEach(s => L.push("- " + s)); L.push("");
  L.push("FONTS", '<link rel="stylesheet" href="' + FONT_HREF + '">', "");
  L.push("STYLE FILE (" + kit.name + " kit, use verbatim)", "<style>", css(tpl, state), "</style>", "");
  L.push("REFERENCE MARKUP (the finished design; keep the structure, replace the content)", markup(tpl, state), "");
  L.push("AFTER THE PAGE, REPLY WITH", "- Gaps: every value I did not supply.", "- Assumptions: anything you decided for me.", "- Check before sharing: the one thing a person should verify.");
  return L.join("\n");
}

const SHELF = { KITS, T, GLOBAL_FIELDS, HOUSE_RULES, DATA_RULES, FLOOR, FONT_HREF, esc, values, css, markup, standalone, prompt, kitCss, BASE_CSS, FIELD_MODE, blankCount };
root.SHELF = SHELF;
if (typeof module !== "undefined" && module.exports) module.exports = SHELF;
})(typeof globalThis !== "undefined" ? globalThis : this);
