import { DESKS, ENTITIES, PLACES, PLACE, parseFeed, bullets, buildStories, outlets, latest, score, impact, matchesTag, cleanTag, tagKey, knownTag, tagRegex, trendingTerms, NOISE, toText, norm } from "./core.js";
import { LAND } from "./land.js";

const REPO = "Nigam-Codes/PersonalTLDR_N";
const REMOTE = `https://raw.githubusercontent.com/${REPO}/news-data/`;
const EDIT = f => `https://github.com/${REPO}/edit/main/config/${f}`;
const H = 36e5, DAY = 24 * H;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const link = u => /^https?:\/\//i.test(u || "") ? esc(u) : "#";
const P = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", you: "M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9z", brief: "M6 3h12v18H6zM9.500 8h5M9.500 12h5M9.500 16h3", save: "M7 4h10v16l-5-4-5 4z", search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", pin: "M4 6h16M4 12h10M4 18h7M18 14v6M15 17h6",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", refresh: "M20 12a8 8 0 1 1-2.500-5.800M20 4v5h-5", sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4.500v5M6 14.500v5", x: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14", share: "M12 15V4M8 7.500L12 4l4 3.500M5 12v8h14v-8", play: "M8 5l11 7-11 7z", sound: "M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11", stop: "M7 7h10v10H7z", up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6", menu: "M4 7h16M4 12h16M4 17h16", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", list: "M4 6h16M4 12h16M4 18h16", out: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9", filter: "M4 6h16l-6 7v6l-4-2v-4z", check: "M5 12.500l4.500 4.500L19 7.500", clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4.500l3 2", co: "M5 20V5h9v15M14 10h5v10M8 9h3M8 13h3M3 20h18", place: "M12 21s7-6.500 7-11.500a7 7 0 1 0-14 0C5 14.500 12 21 12 21zM12 7.500a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600z", person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20c.5-4 3.500-6 7-6s6.500 2 7 6", rss: "M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8M6 18h.01", tag: "M9 4L7 20M17 4l-2 16M4 9h16M4 15h16",
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const ago = t => { const m = Math.max(0, (Date.now() - t) / 6e4); return m < 1 ? "now" : m < 60 ? `${m | 0}m` : m < 1440 ? `${m / 60 | 0}h` : `${m / 1440 | 0}d`; };
const clock = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const num = n => n.toLocaleString();
const plural = (n, w, p = w + "s") => `${num(n)} ${n === 1 ? w : p}`;
const money = q => (/^\^/.test(q.sym) ? "" : "$") + q.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: q.price < 10 ? 3 : 2 });
const chg = q => `<span class="mono ${q.chg >= 0 ? "up" : "down"}">${q.chg >= 0 ? "▲" : "▼"} ${Math.abs(q.chg).toFixed(2)}%</span>`;
const DESK = Object.fromEntries(DESKS.map(d => [d.id, d]));
const deskDot = d => `<span class="dot" style="--c:${d?.color || "var(--ink3)"}"></span>`;

/* ---------- saved preferences (this browser only) ---------- */
const WIDGETS = { trending: "Trending now", latest: "Latest headlines", watch: "Watchlist", companies: "Companies in the news", map: "Where it's happening", tags: "Tags to explore", videos: "Latest video", launches: "Next rocket launches" };
const FOLDERS = ["Must read", "Watch later", "AI", "Markets", "Research"];
const old = (k, d) => { try { return JSON.parse(localStorage.getItem("tldr_v1_" + k)) ?? d; } catch { return d; } };
const S = Object.assign({
  tags: null, feeds: [], hidden: [], saved: {}, folders: FOLDERS, read: [], recent: [], searches: [], watch: null, theme: "dark", layout: "cards", widgets: Object.keys(WIDGETS), off: [], seenAt: 0,
}, (() => { try { return JSON.parse(localStorage.getItem("tldr_v2")) || {}; } catch { return {}; } })());
if (!S.tags) { // first run, or coming from the previous version of the page
  S.tags = old("tags", ["OpenAI", "NVIDIA", "Tesla", "SpaceX", "Robotics", "Semiconductors", "Quantum", "Fusion", "Defense"]);
  for (const c of old("cc", [])) c.mode === "feed" ? S.feeds.push({ id: c.id, name: c.name, url: c.url }) : S.tags.some(t => tagKey(t) === tagKey(c.q || c.name)) || S.tags.push(c.q || c.name);
  for (const t of ["Wars", "Materials Science", "Mechanical Design"]) if (!S.tags.some(x => tagKey(x) === tagKey(t))) S.tags.push(t);
  S.hidden = old("hid", []); S.recent = old("rec", []); S.searches = old("ss", []);
  try { S.theme = localStorage.getItem("tldr_v1_theme") || "dark"; } catch { /* storage off */ }
}
if (!S.watch) S.watch = [...new Set(old("wl", ["NVDA", "AMD", "TSLA", "MSFT", "AAPL", "META", "OpenAI", "SpaceX"]).map(x => x === "NVIDIA" ? "NVDA" : x))];
for (const w of Object.keys(WIDGETS)) if (!S.widgets.includes(w)) S.widgets.push(w);
if (!S.seenAt) S.seenAt = Date.now() - 2 * H; // a first visit starts with a short list, not the whole archive
const save = () => { try { localStorage.setItem("tldr_v2", JSON.stringify(S)); } catch { toast("This browser is out of storage, so the change may not be kept."); } };
const follows = t => S.tags.some(x => tagKey(x) === tagKey(t));

/* ---------- data ---------- */
let N = { at: 0, stories: [], videos: [], launches: [], tags: [] }, Q = [], state = "loading", pending = null, terms = [], hot = [], liveAt = 0, busy = false;
const byId = id => N.stories.find(s => s.id === id) || S.saved[id]?.s;
const quote = s => Q.find(q => q.sym === s);
async function grab(url, ms = 9000) { const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error("HTTP " + r.status); return r; }

async function snapshot() {
  const v = Math.floor(Date.now() / 12e4);
  const both = async base => Promise.all([grab(`${base}news.json?v=${v}`, 15000).then(r => r.json()), grab(`${base}markets.json?v=${v}`, 15000).then(r => r.json()).catch(() => null)]);
  let got = null;
  for (const b of [REMOTE, "data/"]) { try { const g = await both(b); if (!got || g[0].at > got[0].at) got = g; break; } catch { /* try the next copy */ } }
  return got;
}
/* Publishers and APIs that allow a page to read them directly: fetched fresh on every visit and refresh. */
const DIRECT = [
  ["New York Times", "geo", "https://rss.nytimes.com/services/xml/rss/nyt/World.xml"], ["New York Times", "startups", "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml"],
  ["DW", "geo", "https://rss.dw.com/rdf/rss-en-world"], ["Wired", "startups", "https://www.wired.com/feed/rss"], ["CNBC", "markets", "https://www.cnbc.com/id/100003114/device/rss/rss.html"],
  ["CNBC", "startups", "https://www.cnbc.com/id/19854910/device/rss/rss.html"], ["MarketWatch", "markets", "https://feeds.content.dowjones.io/public/rss/mw_topstories"],
  ["Wall Street Journal", "markets", "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain"], ["NASA", "propulsion", "https://www.nasa.gov/feed/"], ["Utility Dive", "energy", "https://www.utilitydive.com/feeds/news/"],
];
const feedItems = (xml, src, desk) => parseFeed(xml).filter(i => i.pub && Date.now() - i.pub < 3 * DAY && !NOISE.test(i.title)).slice(0, 40).map(i => ({ title: i.title, url: i.url, src, pub: Math.min(i.pub, Date.now()), img: i.img, bul: bullets(i.desc || i.body, i.title), desk, tag: "" }));
const hnItems = (j, tag = "") => j.hits.filter(h => h.title && h.url).map(h => ({ title: h.title, url: h.url, src: "Hacker News", pub: h.created_at_i * 1000, img: "", bul: [], desk: tag ? "" : "startups", tag }));
const spaceItems = (j, tag = "") => j.results.map(r => ({ title: toText(r.title), url: r.url, src: r.news_site, pub: +new Date(r.published_at), img: r.image_url, bul: bullets(r.summary, r.title), desk: "propulsion", tag }));
async function direct() {
  const jobs = DIRECT.map(([s, d, u]) => grab(u).then(r => r.text()).then(x => feedItems(x, s, d)));
  jobs.push(grab("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40").then(r => r.json()).then(j => hnItems(j)));
  jobs.push(grab("https://api.spaceflightnewsapi.net/v4/articles/?limit=20").then(r => r.json()).then(j => spaceItems(j)));
  const res = await Promise.allSettled(jobs);
  return { items: res.flatMap(r => r.status === "fulfilled" ? r.value : []), ok: res.filter(r => r.status === "fulfilled").length };
}
async function coins() {
  const ids = { bitcoin: "BTC-USD", ethereum: "ETH-USD", solana: "SOL-USD" };
  try {
    const j = await (await grab(`https://api.coingecko.com/api/v3/simple/price?ids=${Object.keys(ids)}&vs_currencies=usd&include_24hr_change=true`)).json();
    for (const [k, s] of Object.entries(ids)) { const q = quote(s); if (q && j[k]?.usd) Object.assign(q, { price: j[k].usd, chg: j[k].usd_24h_change ?? q.chg, at: Date.now(), live: true }); }
  } catch { /* snapshot price stays */ }
}
function index() {
  N.stories = N.stories.filter(s => s && s.t && s.u);
  terms = trendingTerms(N.stories);
  hot = terms.filter(t => t.outlets >= 7).map(t => ({ re: tagRegex(t.t), w: Math.min(3.5, Math.log2(t.outlets) * .75) }));
  cache.clear();
}
async function refresh(manual) {
  if (busy) return; busy = true; top();
  const had = N.stories.length;
  const snap = await snapshot();
  if (snap && snap[0].at > N.at) {
    const carried = N.stories.filter(s => s.live && !snap[0].stories.some(x => x.id === s.id || x.u === s.u));
    N = snap[0]; N.stories.push(...carried); if (snap[1]) Q = snap[1].quotes;
    state = "ok"; index(); if (!had || manual) draw();
  } else if (!had && !snap) state = "off";
  const [d] = await Promise.all([direct(), coins()]);
  if (d.items.length) {
    const before = new Set(N.stories.map(s => s.id)), merged = buildStories(d.items, N.stories).filter(s => s.d.length || s.g.length);
    const fresh = merged.filter(s => !before.has(s.id)); fresh.forEach(s => s.live = true);
    liveAt = Date.now(); state = "ok";
    const apply = () => { N.stories = merged; pending = null; index(); draw(); };
    if (!fresh.length) { N.stories = merged; index(); }
    else if (manual || !had || (scrollY < 60 && !$("#layer").children.length && !document.activeElement?.closest("input,select"))) apply();
    else pending = { n: fresh.length, apply };
  }
  busy = false;
  if (state === "off") draw();
  if (manual) toast(state === "off" ? "Couldn't reach any news source. Check your connection and try again." : `Up to date. ${d.ok} live sources answered.`);
  top(); ticker(); rail(); newPill();
}

/* Any tag: search the snapshot, then ask the open APIs for more. */
const asked = new Map();
async function deepen(tag) {
  const k = tagKey(tag); if (!k || Date.now() - (asked.get(k) || 0) < 5 * 6e4) return; asked.set(k, Date.now());
  const since = Math.floor(Date.now() / 1000) - 7 * 86400, q = encodeURIComponent(cleanTag(tag));
  const r = await Promise.allSettled([
    grab(`https://hn.algolia.com/api/v1/search_by_date?query=%22${q}%22&tags=story&hitsPerPage=30&numericFilters=created_at_i>${since},points>1`).then(r => r.json()).then(j => hnItems(j, tag)),
    grab(`https://api.spaceflightnewsapi.net/v4/articles/?limit=15&title_contains=${q}`).then(r => r.json()).then(j => spaceItems(j, tag).filter(i => Date.now() - i.pub < 7 * DAY)),
  ]);
  const re = knownTag(tag)?.re || tagRegex(tag);
  const items = r.flatMap(x => x.status === "fulfilled" ? x.value : []).filter(i => re.test(i.title) || i.bul.some(b => re.test(b)));
  if (!items.length) return;
  const n = N.stories.length; N.stories = buildStories(items, N.stories); if (N.stories.length > n) { index(); if (V.v === "tag" && tagKey(V.a) === k) draw(); nav(); }
}
const feedCache = {};
async function customFeed(f) {
  try { const items = feedItems(await (await grab(f.url)).text(), f.name, ""); feedCache[f.id] = { st: buildStories(items) }; }
  catch { feedCache[f.id] = { err: true }; }
  if (V.v === "feed" && V.a === f.id) draw();
}

/* ---------- selection ---------- */
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const visible = () => memo("vis" + S.hidden, () => N.stories.filter(s => !s.d.length || s.d.some(d => !S.hidden.includes(d))));
const tagged = t => memo("t:" + tagKey(t), () => N.stories.filter(s => matchesTag(s, t)));
const inDesk = d => memo("d:" + d, () => N.stories.filter(s => s.d.includes(d)));
const mine = () => memo("mine" + S.tags, () => { const ids = new Set(S.tags.flatMap(t => tagged(t).map(s => s.id))); return N.stories.filter(s => ids.has(s.id)); });
const find = q => { const w = norm(q).split(" ").filter(Boolean); if (!w.length) return []; return N.stories.filter(s => { const h = s._h ??= norm([s.t, ...s.b, ...s.a.map(a => a.t + " " + a.s), s.s, ...s.g, ...s.r.map(r => PLACE[r]?.name), ...s.d.map(d => DESK[d].name)].join(" ")); return w.every(x => h.includes(x)); }); };
const rank = s => memo("r" + s.id, () => score(s) + Math.max(0, ...hot.filter(h => h.re.test(s.t)).map(h => h.w)));
function spread(list) { // ranked, but never a run of the same desk
  const pool = [...list], out = [];
  while (pool.length && out.length < 60) { const last = out.slice(-3).map(s => s.d[0]); let bi = 0, bv = -1e9; for (let i = 0; i < Math.min(pool.length, 40); i++) { const v = rank(pool[i]) - last.filter(d => d === pool[i].d[0]).length * 1.6; if (v > bv) { bv = v; bi = i; } } out.push(pool.splice(bi, 1)[0]); }
  return [...out, ...pool];
}

/* ---------- view state ---------- */
let V = { v: "home", a: "" }, sort = "top", F = {}, showF = false, shown = 24, kb = -1, mk = { g: "Chips", s: "NVDA", r: "3M" };
const go = (v, a = "") => { location.hash = `/${v}${a ? "/" + encodeURIComponent(a) : ""}`; };
function route() {
  const [, v = "home", a = ""] = location.hash.replace(/^#/, "").split("/");
  let arg = ""; try { arg = decodeURIComponent(a); } catch { /* malformed link */ }
  if (v === "story") { openStory(arg); return; }
  const same = V.v === (v || "home") && V.a === arg;
  closeLayer(true); V = { v: v || "home", a: arg };
  if (!same) { shown = 24; F = {}; showF = false; scrollTo(0, 0); }
  if (V.v === "tag") deepen(arg);
  if (V.v === "feed") { const f = S.feeds.find(f => f.id === arg); f && !feedCache[f.id] && customFeed(f); }
  $("#nav").classList.remove("open"); draw();
}
function base() {
  switch (V.v) {
    case "you": return mine(); case "desk": return inDesk(V.a); case "tag": return tagged(V.a); case "search": return find(V.a);
    case "place": return N.stories.filter(s => s.r.includes(V.a)); case "feed": return feedCache[V.a]?.st || [];
    case "saved": return Object.values(S.saved).filter(x => !V.a || x.f === V.a).sort((a, b) => b.at - a.at).map(x => x.s);
    case "brief": return visible().filter(s => Date.now() - latest(s) < DAY); default: return visible();
  }
}
function filtered() {
  let l = base();
  if (F.r) l = l.filter(s => s.r.includes(F.r)); if (F.s) l = l.filter(s => outlets(s).includes(F.s)); if (F.c) l = l.filter(s => s.g.includes(F.c));
  if (F.g) l = l.filter(s => s.g.includes(F.g)); if (F.d) l = l.filter(s => s.d.includes(F.d)); if (F.h) l = l.filter(s => Date.now() - latest(s) < F.h * H); if (F.n) l = l.filter(s => outlets(s).length >= F.n);
  if (V.v === "saved") return l;
  if (sort === "new" || V.v === "feed") return [...l].sort((a, b) => latest(b) - latest(a));
  l = [...l].sort((a, b) => rank(b) - rank(a));
  return ["home", "brief", "you"].includes(V.v) ? spread(l) : l;
}

/* ---------- pieces ---------- */
const covBars = s => `<span class="bars" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= impact(s) ? "on" : ""}"></i>`).join("")}</span>`;
const coverage = s => { const n = outlets(s).length; return `<span class="cov" title="How many separate outlets carry this story">${covBars(s)}${n > 1 ? plural(n, "outlet") : ""}</span>`; };
const chip = t => `<button class="chip ${follows(t) ? "f" : ""}" data-go="tag" data-a="${esc(t)}">#${esc(t)}</button>`;
const points = (s, n) => {
  const b = s.b.slice(0, n).map(x => `<li class="clamp">${esc(x)}</li>`);
  for (const a of s.a) { if (b.length >= n) break; b.push(`<li class="clamp">${esc(a.t)} <em>${esc(a.s)}</em></li>`); }
  return b.length ? `<ul class="tl">${b.join("")}</ul>` : "";
};
const img = (s, c) => s.i ? `<img class="${c}" src="${link(s.i)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : "";
const actions = s => `<button class="act ${S.saved[s.id] ? "on" : ""}" data-save="${s.id}" aria-label="${S.saved[s.id] ? "Saved. Change folder" : "Save story"}">${ic("save")}</button><button class="act" data-share="${s.id}" aria-label="Share story">${ic("share")}</button>`;
const metaRow = s => `<div class="meta">${S.read.includes(s.id) ? "" : '<span class="nw" title="Unread"></span>'}<span class="desk">${deskDot(DESK[s.d[0]])}${esc(DESK[s.d[0]]?.short || s.g[0] || "News")}</span><span class="sr1">${esc(s.s)}</span><time datetime="${new Date(latest(s)).toISOString()}">${ago(latest(s))}</time></div>`;
function card(s, lead) {
  const c = S.read.includes(s.id) ? " seen" : "", t = `<h3><button data-story="${s.id}">${esc(s.t)}</button></h3>`;
  const foot = `<div class="foot">${coverage(s)}<div class="chips">${s.g.slice(0, 5).map(chip).join("")}</div>${actions(s)}</div>`;
  if (lead) return `<article class="card lead${c}" data-id="${s.id}"><div class="in">${metaRow(s)}<div class="body"><div>${t}${points(s, 4)}</div></div>${foot}</div>${img(s, "pic")}</article>`;
  return `<article class="card${c}" data-id="${s.id}">${metaRow(s)}<div class="body"><div>${t}</div>${img(s, "th")}</div>${points(s, 2)}${foot}</article>`;
}
const row = s => `<article class="row${S.read.includes(s.id) ? " seen" : ""}" data-id="${s.id}"><time>${ago(latest(s))}</time><span class="desk">${deskDot(DESK[s.d[0]])}${esc(DESK[s.d[0]]?.short || "News")}</span><h3><button data-story="${s.id}">${esc(s.t)}</button><small>${esc(s.s)}</small></h3><div class="rt">${outlets(s).length > 1 ? coverage(s) : ""}${actions(s)}</div></article>`;

/* ---------- drawing ---------- */
function top() {
  const age = N.at ? Date.now() - N.at : 0, st = state === "off" ? "off" : age > 3 * H && Date.now() - liveAt > 20 * 6e4 ? "stale" : "";
  const alerts = memo("al" + S.seenAt + S.tags, () => mine().filter(s => s.p > (S.seenAt || Date.now() - 12 * H)).length);
  const label = busy ? "Updating" : state === "off" ? "Offline" : `Updated ${ago(Math.max(N.at, liveAt))}${Math.max(N.at, liveAt) > Date.now() - 6e4 ? "" : " ago"}`;
  if (!$("#q")) {
    $("#top").innerHTML = `<button class="ib menu" data-do="menu" aria-label="Open sections">${ic("menu")}</button><a class="brand" href="#/home"><i><b></b><b></b><b></b></i>TLDR <span>Intelligence</span></a>
    <form class="search" role="search">${ic("search")}<input id="q" type="search" placeholder="Search stories, companies, places, tags" aria-label="Search" autocomplete="off" enterkeyhint="search"><kbd>/</kbd><div id="sug"></div></form><div class="tools" id="tools"></div>`;
  }
  $("#tools").innerHTML = `<button class="fresh ${st} ${busy ? "spin" : ""}" data-do="refresh" title="${N.at ? `Full collection ${ago(N.at)} ago${liveAt ? `, live sources checked at ${clock(liveAt)}` : ""}. ` : ""}Get the latest now" aria-label="${label}. Refresh now"><span>${label}</span>${ic("refresh")}</button>
    <button class="ib" data-do="alerts" aria-label="${plural(alerts, "new story", "new stories")} for your tags">${ic("bell")}${alerts ? `<span class="n">${alerts > 99 ? "99+" : alerts}</span>` : ""}</button>
    <button class="ib cust" data-do="customize" aria-label="Customize">${ic("sliders")}</button><button class="btn p" data-go="brief">${ic("brief")}Morning Brief</button>`;
}
function ticker() {
  const list = ["^GSPC", "^IXIC", "CL=F", "GC=F", "BTC-USD", "ETH-USD", "NVDA", "AMD", "TSM", "MSFT", "GOOGL", "AAPL", "TSLA", "META", "RKLB", "^VIX"].map(quote).filter(Boolean);
  $("#ticker").hidden = !list.length; $("#ticker").style.display = list.length ? "" : "none";
  $("#ticker").innerHTML = list.map(q => `<button data-quote="${esc(q.sym)}"><b>${esc(q.name)}</b><span class="mono dim">${money(q)}</span>${chg(q)}</button>`).join("");
}
function nav() {
  const at = $("#nav").scrollTop, L = (v, a, i, l, n) => `<button class="nl ${V.v === v && V.a === a ? "on" : ""}" ${V.v === v && V.a === a ? 'aria-current="page"' : ""} data-go="${v}" data-a="${esc(a)}">${i}<span class="lbl">${esc(l)}</span>${n ? `<span class="c">${num(n)}</span>` : ""}</button>`;
  $("#nav").innerHTML = L("home", "", ic("home"), "Home") + L("you", "", ic("you"), "My Feed", mine().length) + L("brief", "", ic("brief"), "Today's Brief") + L("saved", "", ic("save"), "Saved", Object.keys(S.saved).length) + L("searches", "", ic("pin"), "Saved Searches", S.searches.length)
    + `<h2>My tags <button data-do="addtag">Add tag</button></h2>` + S.tags.map(t => `<div class="tagrow">${L("tag", t, '<span class="hash">#</span>', t, tagged(t).length)}<button class="rm" data-unfollow="${esc(t)}" aria-label="Unfollow ${esc(t)}">${ic("x")}</button></div>`).join("")
    + `<h2>Desks <button data-do="customize">Edit</button></h2>` + DESKS.filter(d => !S.hidden.includes(d.id)).map(d => L("desk", d.id, deskDot(d), d.name, inDesk(d.id).length)).join("")
    + `<h2>My RSS feeds <button data-do="addfeed">Add feed</button></h2>` + S.feeds.map(f => `<div class="tagrow">${L("feed", f.id, ic("rss"), f.name)}<button class="rm" data-rmfeed="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">${ic("x")}</button></div>`).join("");
  $("#nav").scrollTop = at;
  $("#tabs").innerHTML = [["home", "home", "Home"], ["you", "you", "My Feed"], ["do:search", "search", "Search"], ["saved", "save", "Saved"], ["do:menu", "menu", "Sections"]].map(([v, i, l]) => `<button class="${V.v === v ? "on" : ""}" ${v.startsWith("do:") ? `data-do="${v.slice(3)}"` : `data-go="${v}"`}>${ic(i)}${l}</button>`).join("");
}
function hero() {
  const h = new Date().getHours(), day = visible().filter(s => Date.now() - latest(s) < DAY), src = new Set(day.flatMap(outlets)).size;
  return `<section class="hero"><div class="hero-t"><div><h1>Good ${h < 5 ? "evening" : h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}</h1><p><b>${plural(day.length, "story", "stories")}</b> from <b>${plural(src, "outlet")}</b> in the last 24 hours</p></div>
  <div class="acts"><button class="btn" data-go="brief">${ic("brief")}Read brief</button><button class="btn" data-do="listen">${speaking ? ic("stop") + "Stop" : ic("sound") + "Listen"}</button>${N.videos.length ? `<button class="btn" data-video="${esc(N.videos[0].id)}">${ic("play")}Watch</button>` : ""}</div></div>
  <div class="stats">${DESKS.filter(d => !S.hidden.includes(d.id)).map(d => { const l = inDesk(d.id).filter(s => Date.now() - latest(s) < DAY), n = l.filter(s => Date.now() - latest(s) < H).length; return `<button data-go="desk" data-a="${d.id}"><span class="l">${deskDot(d)}${d.short}</span><span class="v">${l.length}${n ? `<small>${n} this hour</small>` : ""}</span></button>`; }).join("")}</div></section>`;
}
const cats = () => `<div class="cats"><button class="chip ${V.v === "home" ? "on" : ""}" data-go="home">All</button>${DESKS.filter(d => !S.hidden.includes(d.id)).map(d => `<button class="chip ${V.v === "desk" && V.a === d.id ? "on" : ""}" data-go="desk" data-a="${d.id}">${d.short}</button>`).join("")}</div>`;
function header(n) {
  const T = { home: "Top stories", you: "My Feed", brief: "Today's Brief", desk: DESK[V.a]?.name, tag: "#" + V.a, search: `“${V.a}”`, saved: "Saved", place: PLACE[V.a]?.name, feed: S.feeds.find(f => f.id === V.a)?.name }[V.v] || "Stories";
  let x = "", note = "";
  if (V.v === "tag") { x = `<button class="btn s ${follows(V.a) ? "on" : "p"}" data-${follows(V.a) ? "unfollow" : "follow"}="${esc(V.a)}">${follows(V.a) ? ic("check") + "Following" : ic("plus") + "Follow"}</button>`; if (!N.tags.some(t => tagKey(t) === tagKey(V.a))) note = `Matched across every collected story, plus Hacker News and Spaceflight News. <a class="up" href="${EDIT("tags.json")}" target="_blank" rel="noopener">Add it to the collector</a> to search Google News for it on every update.`; }
  if (V.v === "search") x = `<button class="btn s ${S.searches.includes(V.a) ? "on" : ""}" data-do="keepsearch">${ic("pin")}${S.searches.includes(V.a) ? "Search saved" : "Save search"}</button><button class="btn s ${follows(V.a) ? "on" : ""}" data-${follows(V.a) ? "unfollow" : "follow"}="${esc(V.a)}">${ic(follows(V.a) ? "check" : "plus")}${follows(V.a) ? "Following" : "Follow as tag"}</button>`;
  if (V.v === "you") note = `Everything matching the ${plural(S.tags.length, "tag")} you follow.`;
  if (V.v === "brief") note = "The most widely covered stories of the last 24 hours, one after another.";
  const k = Object.values(F).filter(Boolean).length, H1 = V.v === "home" ? "h2" : "h1";
  return `<div class="fh"><${H1}>${esc(T)}</${H1}><span class="cnt">${plural(n, "story", "stories")}</span>${x}<span class="sp"></span>
  <button class="btn s ${k ? "on" : ""}" data-do="filters" aria-expanded="${showF}">${ic("filter")}Filters${k ? ` (${k})` : ""}</button><button class="btn s" data-do="readall" title="Mark everything here as read" aria-label="Mark everything here as read">${ic("check")}${["tag", "search"].includes(V.v) ? "" : "Mark read"}</button>
  ${V.v !== "saved" ? `<div class="seg" role="group" aria-label="Order"><button class="${sort === "top" ? "on" : ""}" data-sort="top" aria-pressed="${sort === "top"}">Top</button><button class="${sort === "new" ? "on" : ""}" data-sort="new" aria-pressed="${sort === "new"}">Newest</button></div>` : ""}
  <div class="seg" role="group" aria-label="Layout"><button class="${S.layout === "cards" ? "on" : ""}" data-layout="cards" aria-label="Cards">${ic("grid")}</button><button class="${S.layout === "list" ? "on" : ""}" data-layout="list" aria-label="Compact list">${ic("list")}</button></div>${note ? `<p class="note">${note}</p>` : ""}</div>${showF ? filters() : ""}`;
}
function filters() {
  const l = base(), tally = f => { const m = {}; for (const s of l) for (const k of f(s)) m[k] = (m[k] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 40); };
  const kind = (k, e) => ENTITIES.find(x => x.tag === e)?.kind === k;
  const sel = (k, l, any, o) => `<label class="fld">${l}<select data-f="${k}"><option value="">${any}</option>${o.map(([v, t, n]) => `<option value="${esc(v)}" ${String(F[k] || "") === String(v) ? "selected" : ""}>${esc(t)}${n ? ` (${n})` : ""}</option>`).join("")}</select></label>`;
  return `<div class="filters">${V.v !== "desk" ? sel("d", "Desk", "Any desk", tally(s => s.d).map(([k, n]) => [k, DESK[k].name, n])) : ""}${sel("r", "Country", "Any country", tally(s => s.r).map(([k, n]) => [k, PLACE[k]?.name || k, n]))}${sel("c", "Company", "Any company", tally(s => s.g.filter(g => kind("c", g))).map(([k, n]) => [k, k, n]))}${sel("g", "Tag", "Any tag", tally(s => s.g.filter(g => !kind("c", g))).map(([k, n]) => [k, "#" + k, n]))}${sel("s", "Outlet", "Any outlet", tally(outlets).map(([k, n]) => [k, k, n]))}${sel("h", "Published", "Any time", [[1, "Past hour"], [6, "Past 6 hours"], [24, "Past day"], [48, "Past 2 days"]])}${sel("n", "Coverage", "Any coverage", [[2, "2 or more outlets"], [3, "3 or more outlets"], [5, "5 or more outlets"]])}<div class="fld"><span>&nbsp;</span><button class="btn s" style="height:38px" data-do="clearf">Clear filters</button></div></div>`;
}
function draw() {
  const m = $("#main"), q = $("#q"); kb = -1;
  if (q && document.activeElement !== q) q.value = V.v === "search" ? V.a : "";
  if (V.v === "searches") m.innerHTML = `<div class="fh"><h1>Saved Searches</h1></div>` + (S.searches.length ? `<div class="feed list">${S.searches.map(q => `<div class="row" style="grid-template-columns:1fr auto"><h3><button data-go="search" data-a="${esc(q)}">${esc(q)}</button><small>${plural(find(q).length, "story", "stories")}</small></h3><div class="rt"><button class="act" data-rmsearch="${esc(q)}" aria-label="Remove ${esc(q)}">${ic("x")}</button></div></div>`).join("")}</div>` : `<div class="empty"><b>No saved searches yet</b><p>Search for anything, then choose Save search to keep it here.</p></div>`);
  else if (state === "loading" && !N.stories.length) m.innerHTML = `<div class="feed" aria-busy="true">${'<div class="sk"></div>'.repeat(5)}</div>`;
  else {
    const list = filtered(), cut = V.v === "brief" ? Math.min(shown, 24) : shown, page = list.slice(0, cut);
    let h = cats(); if (V.v === "home") h = hero() + h;
    if (V.v === "desk" && V.a === "markets") h += markets();
    if (V.v === "saved") h += `<div class="chips" style="max-height:none;flex:none">${["", ...S.folders].map(f => `<button class="chip ${V.a === f ? "f" : ""}" data-go="saved" data-a="${esc(f)}">${esc(f || "All")} ${f ? Object.values(S.saved).filter(x => x.f === f).length : Object.keys(S.saved).length}</button>`).join("")}</div>`;
    h += header(V.v === "brief" ? Math.min(24, list.length) : list.length);
    if (!page.length) h += empty();
    else if (S.layout === "list") h += `<div class="feed list">${page.map(row).join("")}</div>`;
    else { const li = sort === "top" && V.v !== "saved" ? page.slice(0, 6).findIndex(s => s.i && (s.b.length || s.a.length)) : -1; if (li > 0) page.unshift(page.splice(li, 1)[0]); h += `<div class="feed">${page.map((s, i) => card(s, li >= 0 && !i)).join("")}</div>`; }
    if (list.length > cut && V.v !== "brief") h += `<button class="btn more" data-do="more">Show more stories</button>`;
    m.innerHTML = h;
    if ($("#cv")) chart();
  }
  document.title = (V.v === "tag" ? "#" + V.a + " · " : V.v === "desk" ? (DESK[V.a]?.name || "") + " · " : "") + "TLDR Intelligence";
  top(); nav(); ticker(); rail(); newPill();
}
function empty() {
  if (state === "off") return `<div class="empty"><b>No news source could be reached</b><p>Nothing is shown because nothing real could be loaded. Check your connection, then try again.</p><button class="btn p" data-do="refresh">Try again</button></div>`;
  if (Object.values(F).some(Boolean)) return `<div class="empty"><b>No stories match these filters</b><button class="btn" data-do="clearf">Clear filters</button></div>`;
  if (V.v === "saved") return `<div class="empty"><b>Nothing saved here yet</b><p>Use the bookmark on any story. Saved stories stay here after they leave the feed.</p></div>`;
  if (V.v === "you") return `<div class="empty"><b>${S.tags.length ? "Nothing new for your tags" : "Follow a tag to build your feed"}</b><button class="btn p" data-do="addtag">${ic("plus")}Add tag</button></div>`;
  if (V.v === "feed") return feedCache[V.a]?.err ? `<div class="empty"><b>This publisher doesn't allow web pages to read its feed</b><p>Add the address to the collector instead. It runs on GitHub, where that limit doesn't apply, and the stories will join your desks and tags.</p><a class="btn p" href="${EDIT("sources.json")}" target="_blank" rel="noopener">Add it to the collector</a></div>` : feedCache[V.a] ? `<div class="empty"><b>No stories in the last 3 days</b></div>` : `<div class="empty"><b>Loading feed</b></div>`;
  return `<div class="empty"><b>No stories about ${esc(V.a || "this")} in the last 3 days</b><p>${V.v === "tag" || V.v === "search" ? "Follow it anyway and new stories will appear as they are published." : "Check back after the next update."}</p>${V.v === "search" && !follows(V.a) ? `<button class="btn p" data-follow="${esc(V.a)}">${ic("plus")}Follow #${esc(V.a)}</button>` : ""}</div>`;
}
function newPill() { $(".new")?.remove(); if (pending) $("#main .fh")?.insertAdjacentHTML("beforebegin", `<button class="btn p s new" data-do="apply">${ic("up")}${plural(pending.n, "new story", "new stories")}</button>`); }

/* ---------- right column ---------- */
const spark = (q, w = 62, h = 24) => { const v = q.c.slice(-30).map(c => c[4]), a = Math.min(...v), b = Math.max(...v) - a || 1, p = v.map((x, i) => `${(i / (v.length - 1) * (w - 4) + 1).toFixed(1)},${(h - 3 - (x - a) / b * (h - 6)).toFixed(1)}`), c = "var(--ink3)", e = p.at(-1).split(","); return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${p.join(" ")}" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="${e[0]}" cy="${e[1]}" r="2" fill="${c}"/></svg>`; };
const qRow = q => `<button class="q" data-quote="${esc(q.sym)}"><span><b>${esc(q.name)}</b><small>${esc(q.sym)}</small></span>${spark(q)}<span class="pr">${money(q)}<div>${chg(q)}</div></span></button>`;
let landPath = "";
const LANDD = () => landPath ||= LAND.split("|").map((r, y) => r ? r.split(",").map(x => { const [a, n] = x.split(":").map(Number); return Array.from({ length: n }, (_, i) => `M${a + i} ${y}h0`).join(""); }).join("") : "").join("");
const W = {
  trending() {
    const day = visible().filter(s => Date.now() - latest(s) < 1.5 * DAY), m = new Map(); for (const s of day) for (const g of s.g) if (ENTITIES.find(e => e.tag === g)?.kind !== "c" && !["AI", "Anime", "Crypto"].includes(g)) { if (!m.has(g)) m.set(g, new Set()); outlets(s).forEach(o => m.get(g).add(o)); }
    const l = [...terms.map(t => ({ t: t.t, n: t.outlets })), ...[...m].map(([t, o]) => ({ t, n: o.size }))].sort((a, b) => b.n - a.n).slice(0, 9), mx = l[0]?.n || 1;
    return l.length && `<h2>${WIDGETS.trending} <small>by outlets</small></h2>` + l.map(x => `<button class="r tb" style="--w:${Math.round(x.n / mx * 100)}%" data-go="tag" data-a="${esc(x.t)}"><span class="g">${esc(x.t)}</span><span class="mono dim">${x.n}</span></button>`).join("");
  },
  latest() { const l = [...visible()].sort((a, b) => b.p - a.p).slice(0, 7); return l.length && `<h2>${WIDGETS.latest} <button data-do="alllatest">See all</button></h2>` + l.map(s => `<button class="lt" data-story="${s.id}"><time>${ago(s.p)}</time><span>${esc(s.t)}</span></button>`).join(""); },
  watch() { return `<h2>${WIDGETS.watch} <button data-do="watch">Edit</button></h2>` + (S.watch.map(w => quote(w) ? qRow(quote(w)) : `<button class="q" data-go="tag" data-a="${esc(w)}" style="grid-template-columns:1fr auto"><span><b>${esc(w)}</b></span><span class="pr dim">${plural(tagged(w).length, "story", "stories")}</span></button>`).join("") || `<p class="dim">Add companies to follow their price and news.</p>`); },
  companies() { const m = {}; for (const s of visible()) for (const g of s.g) { const e = ENTITIES.find(e => e.tag === g); if (e?.kind === "c") m[g] = (m[g] || 0) + 1; } const l = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 9); return l.length && `<h2>${WIDGETS.companies} <small>stories</small></h2>` + l.map(([g, n]) => { const q = quote(knownTag(g)?.sym); return `<button class="r" data-go="tag" data-a="${esc(g)}"><span class="g">${esc(g)}</span>${q ? chg(q) : ""}<span class="mono dim">${n}</span></button>`; }).join(""); },
  map() {
    const m = {}; for (const s of visible()) for (const r of s.r) m[r] = (m[r] || 0) + 1; const l = Object.entries(m).filter(([k]) => PLACE[k]).sort((a, b) => b[1] - a[1]); if (!l.length) return "";
    const mx = l[0][1], xy = p => [(p.lon + 168) / 3, (78 - p.lat) / 3], put = [];
    const hs = l.slice(0, 22).map(([k, n]) => { const [x, y] = xy(PLACE[k]); return `<circle class="hs" data-go="place" data-a="${k}" cx="${x}" cy="${y}" r="${(1.2 + 4.2 * Math.sqrt(n / mx)).toFixed(1)}"><title>${esc(PLACE[k].name)}: ${plural(n, "story", "stories")}</title></circle>`; }).join("");
    const lb = l.slice(0, 9).map(([k]) => { const [x, y] = xy(PLACE[k]); if (put.some(([a, b]) => Math.abs(a - x) < 17 && Math.abs(b - y) < 5)) return ""; put.push([x, y]); return `<text x="${x}" y="${y - 4.5}" text-anchor="middle">${esc(PLACE[k].name.replace("United States", "USA").replace("United Kingdom", "UK"))}</text>`; }).join("");
    return `<h2>${WIDGETS.map} <small>stories</small></h2><svg class="map" viewBox="0 0 120 45" role="img" aria-label="World map of countries in the news"><path d="${LANDD()}" stroke="currentColor" stroke-width=".62" stroke-linecap="round"/>${hs}${lb}</svg><div class="chips">${l.slice(0, 8).map(([k, n]) => `<button class="chip" data-go="place" data-a="${k}">${esc(PLACE[k].name)} <span class="mono dim">${n}</span></button>`).join("")}</div>`;
  },
  tags() { const l = suggestions().slice(0, 16); return l.length && `<h2>${WIDGETS.tags} <button data-do="addtag">Add tag</button></h2><div class="chips">${l.map(chip).join("")}</div>`; },
  videos() { return N.videos.length && `<h2>${WIDGETS.videos}</h2>` + N.videos.slice(0, 4).map(vRow).join(""); },
  launches() { const l = N.launches.filter(x => x.at > Date.now() - H).slice(0, 5); return l.length && `<h2>${WIDGETS.launches}</h2>` + l.map(x => `<div class="lt" style="grid-template-columns:74px 1fr"><time>${new Date(x.at).toLocaleDateString([], { month: "short", day: "numeric" })}<br>${clock(x.at)}</time><span>${esc(x.n.replace(" | ", ": "))}<br><small class="dim">${esc(x.by || "")}</small></span></div>`).join(""); },
};
const vRow = v => `<button class="vid" data-video="${esc(v.id)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><div><span>${esc(v.t)}</span><small>${esc(v.s)}, ${ago(v.p)}</small></div></button>`;
function rail() { const at = $("#rail").scrollTop; $("#rail").innerHTML = N.stories.length ? S.widgets.filter(w => W[w] && !S.off.includes(w)).map(w => { const h = W[w](); return h ? `<section class="w">${h}</section>` : ""; }).join("") : ""; $("#rail").scrollTop = at; }
function suggestions() { const m = {}; for (const s of visible()) for (const g of s.g) m[g] = (m[g] || 0) + outlets(s).length; return [...new Set([...terms.slice(0, 6).map(t => t.t), ...Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0])])].filter(t => !follows(t)); }

/* ---------- markets ---------- */
const WIRES = [["Oil & energy", s => s.d.includes("energy")], ["AI & robotics", s => s.d.includes("ai")], ["Chip money", s => s.g.some(g => ["Semiconductors", "NVIDIA", "TSMC", "ASML", "Micron", "Broadcom", "AMD", "Intel"].includes(g))]];
function markets() {
  if (!Q.length) return `<div class="empty"><b>Prices aren't available right now</b><p>They return with the next update.</p></div>`;
  const gs = [...new Set(Q.map(q => q.group))]; if (!gs.includes(mk.g)) mk.g = gs[0];
  const q = quote(mk.s) || Q[0], tag = ENTITIES.find(e => e.sym === q.sym)?.tag || q.name, nw = [...tagged(tag)].sort((a, b) => latest(b) - latest(a)).slice(0, 4);
  return `<section class="board"><div class="fh"><h2>Markets</h2><span class="cnt">as of ${clock(Math.max(...Q.map(q => q.at)))}, may be delayed</span><div class="grp">${gs.map(g => `<button class="btn s ${g === mk.g ? "on" : ""}" data-grp="${esc(g)}">${esc(g)}</button>`).join("")}</div></div>
  <div class="tiles">${Q.filter(q => q.group === mk.g).map(x => `<button class="tile ${x.sym === q.sym ? "on" : ""}" data-quote="${esc(x.sym)}"><b>${esc(x.name)}</b><span class="mono">${money(x)}</span>${chg(x)}</button>`).join("")}</div></section>
  <section class="board" id="chart"><div class="ch"><h2>${esc(q.name)} <span class="dim mono" style="font-size:13px">${esc(q.sym)}</span></h2><span class="big">${money(q)}</span>${chg(q)}<span class="dim" style="font-size:13px">${q.live ? "past 24 hours" : "since previous close"}</span><button class="btn s ${S.watch.includes(q.sym) ? "on" : ""}" data-watch="${esc(q.sym)}">${S.watch.includes(q.sym) ? "On watchlist" : "Add to watchlist"}</button><div class="seg">${["1M", "3M", "6M"].map(r => `<button class="${mk.r === r ? "on" : ""}" data-rng="${r}" aria-pressed="${mk.r === r}">${r}</button>`).join("")}</div></div>
  <div class="cw"><canvas id="cv" role="img"></canvas><div class="tip" hidden></div></div>${nw.length ? `<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:8px">${nw.map(s => `<button class="lt" data-story="${s.id}"><time>${ago(latest(s))}</time><span>${esc(s.t)} <small class="dim">${esc(s.s)}</small></span></button>`).join("")}</div>` : ""}</section>
  <div class="wires">${WIRES.map(([t, f]) => `<section class="w"><h2>${t}</h2>${N.stories.filter(f).sort((a, b) => latest(b) - latest(a)).slice(0, 6).map(s => `<button class="lt" data-story="${s.id}"><time>${ago(latest(s))}</time><span>${esc(s.t)}</span></button>`).join("")}</section>`).join("")}</div>`;
}
function chart(hover = -1) {
  const cv = $("#cv"), q = quote(mk.s) || Q[0]; if (!cv || !q) return;
  const d = q.c.slice(-{ "1M": 22, "3M": 64, "6M": 130 }[mk.r]), dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement), c = n => css.getPropertyValue(n).trim(); g.scale(dpr, dpr); g.font = `400 11px ${c("--mono")}`;
  const R = 62, B = 22, VH = d.some(x => x[5]) ? 44 : 0, ph = h - B - VH - 14, lo = Math.min(...d.map(x => x[3])), hi = Math.max(...d.map(x => x[2])), pad = (hi - lo) * .05 || 1, Y = v => 8 + (hi + pad - v) / (hi - lo + 2 * pad) * ph, st = (w - R) / d.length, X = i => st * (i + .5), bw = Math.max(2, Math.min(13, st * .62)), vm = Math.max(...d.map(x => x[5])) || 1;
  const fmt = v => v.toLocaleString(undefined, { maximumFractionDigits: v >= 1000 ? 0 : v >= 10 ? 1 : 2, minimumFractionDigits: v >= 1000 ? 0 : v >= 10 ? 1 : 2 });
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= raw);
  g.lineWidth = 1; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) { g.strokeStyle = c("--line"); g.beginPath(); g.moveTo(0, Math.round(Y(v)) + .5); g.lineTo(w - R, Math.round(Y(v)) + .5); g.stroke(); g.fillStyle = c("--ink3"); g.fillText(fmt(v), w - R + 8, Y(v) + 4); }
  const n = Math.min(6, Math.floor(w / 110)); g.textAlign = "center"; for (let k = 0; k < n; k++) { const i = Math.floor((k + .5) * d.length / n); g.fillStyle = c("--ink3"); g.fillText(new Date(d[i][0] * 1000).toLocaleDateString([], { month: "short", day: "numeric" }), X(i), h - 5); } g.textAlign = "left";
  d.forEach((x, i) => { const up = x[4] >= x[1], col = c(up ? "--up" : "--down"), px = Math.round(X(i)) + .5, t = Y(Math.max(x[1], x[4])), b = Math.max(1.5, Y(Math.min(x[1], x[4])) - t); g.strokeStyle = g.fillStyle = col; g.beginPath(); g.moveTo(px, Y(x[2])); g.lineTo(px, t); g.moveTo(px, t + b); g.lineTo(px, Y(x[3])); g.stroke(); up && bw > 4 ? g.strokeRect(px - bw / 2, t, bw, b) : g.fillRect(px - bw / 2, t, bw, b); if (VH) { g.globalAlpha = .3; g.fillRect(px - bw / 2, h - B - x[5] / vm * VH, bw, x[5] / vm * VH); g.globalAlpha = 1; } });
  const y = Math.round(Y(q.price)) + .5; if (y > 0 && y < h - B) { g.setLineDash([3, 4]); g.strokeStyle = c("--accent"); g.beginPath(); g.moveTo(0, y); g.lineTo(w - R, y); g.stroke(); g.setLineDash([]); g.fillStyle = c("--accent"); g.beginPath(); g.roundRect(w - R + 3, y - 9, R - 5, 18, 4); g.fill(); g.fillStyle = c("--on-accent"); g.fillText(fmt(q.price), w - R + 8, y + 4); }
  const tip = $(".tip"), x = d[hover]; tip.hidden = !x; if (x) { g.strokeStyle = c("--line2"); g.beginPath(); g.moveTo(X(hover), 0); g.lineTo(X(hover), h - B); g.stroke(); tip.innerHTML = `${new Date(x[0] * 1000).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}<br>Open ${fmt(x[1])}  High ${fmt(x[2])}<br>Low ${fmt(x[3])}  Close ${fmt(x[4])}${x[5] ? `<br>Volume ${Intl.NumberFormat([], { notation: "compact" }).format(x[5])}` : ""}`; tip.style.left = Math.min(Math.max(4, X(hover) + (X(hover) > w / 2 ? -tip.offsetWidth - 14 : 14)), w - tip.offsetWidth - 4) + "px"; tip.style.top = "10px"; }
  cv.setAttribute("aria-label", `${q.name} daily candlesticks, ${mk.r}. Range ${fmt(lo)} to ${fmt(hi)}, last ${fmt(q.price)}.`);
  cv.onpointermove = cv.onpointerdown = e => chart(Math.min(d.length - 1, Math.max(0, Math.floor(e.offsetX / st)))); cv.onpointerleave = () => chart();
}

/* ---------- dialogs ---------- */
let back = null;
function layer(html, cls = "", label = "") { const had = $("#layer").children.length; if (!had) back = document.activeElement; $("#layer").innerHTML = `<div class="scrim"><div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1"><button class="x" data-do="close" aria-label="Close">${ic("x")}</button>${html}</div></div>`; document.body.classList.add("locked"); const f = $("#layer [autofocus]"); f && innerWidth > 820 ? f.focus() : $("#layer .sheet").focus(); }
function closeLayer(quiet) { if (!$("#layer").children.length) return; $("#layer").innerHTML = ""; document.body.classList.remove("locked"); if (!quiet && location.hash.startsWith("#/story/")) history.replaceState(null, "", `#/${V.v}${V.a ? "/" + encodeURIComponent(V.a) : ""}`); back?.isConnected && back.focus(); back = null; }
function openStory(id) {
  const s = byId(id);
  if (!s) { if (state === "loading") return; toast("That story is no longer in the feed."); V.v === "story" && (V = { v: "home", a: "" }); draw(); return; }
  if (!S.read.includes(id)) { S.read.push(id); S.read = S.read.slice(-1500); save(); $$(`[data-id="${id}"]`).forEach(e => { e.classList.add("seen"); $(".nw", e)?.remove(); }); }
  const time = [{ t: s.t, u: s.u, s: s.s, p: s.p }, ...s.a].sort((a, b) => a.p - b.p), n = outlets(s).length;
  const rel = N.stories.filter(x => x.id !== id).map(x => [x, x.g.filter(g => s.g.includes(g) && !["AI", "Crypto", "Anime"].includes(g)).length * 2 + (x.d[0] === s.d[0] ? 1 : 0) + rank(x) / 12]).filter(x => x[1] > 1.4).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
  layer(`${img(s, "big")}<div class="rd"><div><div class="meta" style="margin-bottom:10px;padding-right:44px"><span class="desk">${deskDot(DESK[s.d[0]])}${esc(DESK[s.d[0]]?.name || "News")}</span><span>${esc(s.s)}</span><span class="mono">${new Date(s.p).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span></div><h1>${esc(s.t)}</h1></div>
  <div class="bar"><a class="btn p" href="${link(s.u)}" target="_blank" rel="noopener noreferrer">Read at ${esc(s.s)} ${ic("out")}</a><button class="btn ${S.saved[id] ? "on" : ""}" data-save="${id}">${ic("save")}${S.saved[id] ? "Saved" : "Save"}</button><button class="btn" data-share="${id}">${ic("share")}Share</button></div>
  <section><h2>In short</h2>${s.b.length ? `<ul class="tl">${s.b.map(b => `<li>${esc(b)}</li>`).join("")}</ul><p class="dim" style="font-size:13px;margin-top:9px">In the publisher's own words.</p>` : `<p class="dim">${esc(s.s)} didn't publish a summary with this story.${n > 1 ? " The other headlines below show how it's being reported." : ""}</p>`}</section>
  ${n > 1 ? `<section><h2>How ${plural(n, "outlet")} covered it</h2>${time.map(a => `<a class="src" href="${link(a.u)}" target="_blank" rel="noopener noreferrer"><time>${ago(a.p)}</time><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span></a>`).join("")}</section>` : ""}
  ${s.g.length || s.r.length ? `<section><h2>Tags</h2><div class="chips" style="max-height:none">${s.g.map(chip).join("")}${s.r.map(r => `<button class="chip" data-go="place" data-a="${r}">${esc(PLACE[r]?.name || r)}</button>`).join("")}</div></section>` : ""}
  ${rel.length ? `<section><h2>Related</h2>${rel.map(r => `<button class="src" style="width:100%" data-story="${r.id}"><time>${ago(latest(r))}</time><span><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span></button>`).join("")}</section>` : ""}</div>`, "", s.t);
  $(".scrim").scrollTop = 0;
}
function addTag() {
  layer(`<h1>Follow any tag</h1><p>A company, person, place, topic or phrase. Separate several with commas.</p><form class="addr" data-form="tag"><input class="txt" id="nt" autofocus maxlength="120" placeholder="For example: robotaxi, Taylor Swift, CES 2027" aria-label="Tag" autocomplete="off"><button class="btn p">Follow</button></form><div class="prev" id="pv"></div><section><h3>In the news now</h3><div class="chips" id="sg"></div></section>${S.tags.length ? `<section><h3>Following</h3><div class="chips" id="fg"></div></section>` : ""}`, "sm", "Follow any tag");
  tagLists(); $("#nt").oninput = e => { const t = cleanTag(e.target.value.split(",").pop()), l = t.length > 1 ? N.stories.filter(s => matchesTag(s, t)).sort((a, b) => rank(b) - rank(a)) : []; $("#pv").innerHTML = t.length < 2 ? "" : `${l.length ? `${plural(l.length, "story", "stories")} right now` : "No stories right now. New ones will appear as they are published."}<ul>${l.slice(0, 3).map(s => `<li>${esc(s.t)}</li>`).join("")}</ul>`; };
}
function tagLists() { if ($("#sg")) $("#sg").innerHTML = suggestions().slice(0, 18).map(t => `<button class="chip" data-follow="${esc(t)}">+ ${esc(t)}</button>`).join(""); if ($("#fg")) $("#fg").innerHTML = S.tags.map(t => `<button class="chip f" data-unfollow="${esc(t)}" aria-label="Unfollow ${esc(t)}">${esc(t)} ×</button>`).join(""); }
function follow(raw) { const add = raw.split(",").map(cleanTag).filter(t => tagKey(t)).map(t => knownTag(t)?.tag || t).filter(t => !follows(t)); if (!add.length) return toast("You already follow that."); S.tags.unshift(...add); save(); add.forEach(deepen); toast(`Following ${add.map(t => "#" + t).join(", ")}`); if ($("#nt")) { $("#nt").value = ""; $("#pv").innerHTML = ""; } draw(); tagLists(); }
function unfollow(t) { const i = S.tags.findIndex(x => tagKey(x) === tagKey(t)); if (i < 0) return; const [x] = S.tags.splice(i, 1); save(); draw(); tagLists(); toast(`Unfollowed #${x}`, "Undo", () => { S.tags.splice(i, 0, x); save(); draw(); tagLists(); }); }
function saveDlg(id) { const cur = S.saved[id]?.f; layer(`<h1>${cur ? "Saved" : "Save story"}</h1><p>${esc(byId(id).t)}</p><div class="chips">${S.folders.map(f => `<button class="chip ${f === cur ? "f" : ""}" data-folder="${esc(f)}" data-id2="${id}">${esc(f)}</button>`).join("")}</div><form class="addr" data-form="folder" data-id2="${id}" style="margin-top:14px"><input class="txt" id="nf" maxlength="30" placeholder="New folder" aria-label="New folder name"><button class="btn">Create</button></form>${cur ? `<section><button class="btn" data-unsave="${id}">Remove from Saved</button></section>` : ""}`, "sm", "Save story"); }
function saveTo(id, f) { const { _h, ...s } = byId(id); S.saved[id] = { f, at: S.saved[id]?.at || Date.now(), s }; save(); closeLayer(); draw(); toast(`Saved to ${f}`); }
function customize() {
  const ord = S.widgets.map((w, i) => `<div class="ord"><label><input type="checkbox" data-widget="${w}" ${S.off.includes(w) ? "" : "checked"}>${WIDGETS[w]}</label><button class="act" data-move="${i}" data-by="-1" ${i ? "" : "disabled"} aria-label="Move ${WIDGETS[w]} up">${ic("up")}</button><button class="act" data-move="${i}" data-by="1" ${i < S.widgets.length - 1 ? "" : "disabled"} aria-label="Move ${WIDGETS[w]} down">${ic("down")}</button></div>`).join("");
  layer(`<h1>Customize</h1><p>Changes are kept in this browser.</p><section><h3>Theme</h3><div class="chips">${["dark", "light"].map(t => `<button class="chip ${S.theme === t ? "f" : ""}" data-theme-set="${t}">${t === "dark" ? "Dark" : "Light"}</button>`).join("")}</div></section><section><h3>Desks to show</h3><div class="chips">${DESKS.map(d => `<button class="chip ${S.hidden.includes(d.id) ? "" : "f"}" data-desk="${d.id}" aria-pressed="${!S.hidden.includes(d.id)}">${d.name}</button>`).join("")}</div></section><section><h3>Side panels</h3>${ord}</section>`, "sm", "Customize");
}
function watchDlg() { layer(`<h1>Watchlist</h1><p>Pick what to track, or type any company to follow its stories.</p><form class="addr" data-form="watch"><input class="txt" id="nw" placeholder="Company name or symbol" aria-label="Company"><button class="btn p">Add</button></form>${[...new Set(Q.map(q => q.group))].map(g => `<section><h3>${esc(g)}</h3><div class="chips">${Q.filter(q => q.group === g).map(q => `<button class="chip ${S.watch.includes(q.sym) ? "f" : ""}" data-watch="${esc(q.sym)}">${esc(q.name)}</button>`).join("")}</div></section>`).join("")}${S.watch.some(w => !quote(w)) ? `<section><h3>Followed for news only</h3><div class="chips">${S.watch.filter(w => !quote(w)).map(w => `<button class="chip f" data-watch="${esc(w)}">${esc(w)} ×</button>`).join("")}</div></section>` : ""}`, "sm", "Watchlist"); }
function toggleWatch(w) { S.watch = S.watch.includes(w) ? S.watch.filter(x => x !== w) : [...S.watch, w]; save(); rail(); if ($("#nw")) watchDlg(); else draw(); }
function feedDlg() { layer(`<h1>Add an RSS feed</h1><p>Paste a feed address, or import the OPML file from another reader.</p><form data-form="feed" style="display:grid;gap:9px"><input class="txt" id="fu" type="url" required autofocus placeholder="https://example.com/feed" aria-label="Feed address"><input class="txt" id="fn" maxlength="40" placeholder="Name (optional)" aria-label="Feed name"><div class="addr"><button class="btn p" style="flex:1">Add feed</button><label class="btn" style="cursor:pointer">Import OPML<input type="file" id="opml" accept=".opml,.xml,text/xml" class="sr"></label></div></form>`, "sm", "Add an RSS feed"); }
function video(id) { const v = N.videos.find(v => v.id === id); if (!v) return; layer(`<iframe class="frame" src="https://www.youtube-nocookie.com/embed/${esc(id)}?autoplay=1" title="${esc(v.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><div class="rd"><div><h1 style="font-size:20px">${esc(v.t)}</h1><p class="dim">${esc(v.s)}, ${ago(v.p)} ago. <a class="up" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener">Open on YouTube</a></p></div><section><h2>More video</h2>${N.videos.filter(x => x.id !== id).slice(0, 8).map(vRow).join("")}</section></div>`, "", v.t); }
function alerts() { const from = S.seenAt || Date.now() - 12 * H, l = mine().filter(s => s.p > from).sort((a, b) => b.p - a.p); layer(`<h1>New for your tags</h1><p>${l.length ? `${plural(l.length, "story", "stories")} since ${new Date(from).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : "Nothing new since you last looked."}</p>${l.slice(0, 25).map(s => `<button class="lt" data-story="${s.id}"><time>${ago(s.p)}</time><span>${esc(s.t)} <small class="dim">${esc(S.tags.filter(t => matchesTag(s, t)).slice(0, 2).map(t => "#" + t).join(" "))}</small></span></button>`).join("")}`, "sm", "New for your tags"); S.seenAt = Date.now(); save(); top(); }
function toast(t, act, fn) { const e = document.createElement("div"); e.className = "toast"; e.append(t); if (act) { const b = document.createElement("button"); b.textContent = act; b.onclick = () => { fn(); e.remove(); }; e.append(b); } $("#toasts").replaceChildren(e); setTimeout(() => e.remove(), act ? 6000 : 3200); }
let speaking = false;
function listen() {
  if (!("speechSynthesis" in window)) return toast("This browser can't read aloud.");
  if (speaking) { speechSynthesis.cancel(); speaking = false; return draw(); }
  const l = spread([...visible()].filter(s => Date.now() - latest(s) < DAY).sort((a, b) => rank(b) - rank(a))).slice(0, 8); if (!l.length) return;
  speechSynthesis.cancel(); speaking = true; l.forEach((s, i) => { const u = new SpeechSynthesisUtterance(`${s.t}. ${s.b[0] || ""} From ${s.s}.`); if (i === l.length - 1) u.onend = () => { speaking = false; if (V.v === "home") draw(); }; speechSynthesis.speak(u); }); draw(); toast(`Reading the top ${l.length} stories`);
}

/* ---------- search box ---------- */
let hi = -1;
function suggest() {
  const q = $("#q").value.trim(), box = $("#sug"), item = (i, l, sub, v, a) => `<button type="button" class="sug" ${v === "story" ? `data-story="${esc(a)}"` : `data-go="${v}" data-a="${esc(a)}"`}>${ic(i)}<span>${esc(l)}</span><small>${esc(sub)}</small></button>`; hi = -1; let h = "";
  if (!q) { if (S.recent.length) h += `<h4>Recent <button type="button" data-do="clearrecent">Clear</button></h4>` + S.recent.slice(0, 5).map(r => item("clock", r, "", "search", r)).join(""); if (S.searches.length) h += `<h4>Saved searches</h4>` + S.searches.slice(0, 5).map(r => item("pin", r, "", "search", r)).join(""); h += `<h4>Trending</h4>` + (terms.length ? terms.slice(0, 5).map(t => t.t) : suggestions().slice(0, 5)).map(t => item("tag", t, plural(tagged(t).length, "story", "stories"), "tag", t)).join(""); }
  else {
    const n = q.toLowerCase(), hit = x => x.toLowerCase().split(" ").some(w => w.startsWith(n)) || x.toLowerCase().startsWith(n);
    h += item("search", `Search “${q}”`, plural(find(q).length, "story", "stories"), "search", q);
    const ent = ENTITIES.filter(e => hit(e.tag)).slice(0, 5).map(e => item({ c: "co", p: "person", t: "tag" }[e.kind], e.tag, { c: "Company", p: "Person", t: "Topic" }[e.kind], "tag", e.tag)).join(""), pl = PLACES.filter(p => hit(p.name)).slice(0, 3).map(p => item("place", p.name, "Country", "place", p.code)).join(""), dk = DESKS.filter(d => hit(d.name) || hit(d.short)).slice(0, 3).map(d => item("list", d.name, "Desk", "desk", d.id)).join("");
    if (ent || pl || dk) h += `<h4>Tags, places and desks</h4>${ent}${pl}${dk}`;
    const st = find(q).sort((a, b) => rank(b) - rank(a)).slice(0, 6); if (st.length) h += `<h4>Stories</h4>` + st.map(s => item("brief", s.t, s.s, "story", s.id)).join("");
    if (!knownTag(q) && !follows(q)) h += `<h4>Follow</h4><button type="button" class="sug" data-follow="${esc(q)}">${ic("plus")}<span>Follow #${esc(cleanTag(q))}</span></button>`;
  }
  box.className = "suggest"; box.innerHTML = h;
}
const shut = () => { $("#sug").className = ""; $("#sug").innerHTML = ""; };
function search(q) { q = q.trim(); if (!q) return; S.recent = [q, ...S.recent.filter(x => x !== q)].slice(0, 8); save(); $("#q").blur(); shut(); go("search", q); }

/* ---------- events ---------- */
const DO = {
  refresh: () => refresh(true), menu: () => $("#nav").classList.toggle("open"), customize, addtag: addTag, addfeed: feedDlg, watch: watchDlg, alerts, close: () => closeLayer(), listen,
  search: () => { scrollTo(0, 0); $("#q").focus(); }, filters: () => { showF = !showF; draw(); }, clearf: () => { F = {}; draw(); }, more: () => { shown += 24; const y = scrollY; draw(); scrollTo(0, y); }, apply: () => { pending?.apply(); scrollTo(0, 0); },
  readall: () => { const l = filtered().map(s => s.id), prev = [...S.read]; S.read = [...new Set([...S.read, ...l])].slice(-1500); save(); draw(); toast(`${plural(l.length, "story", "stories")} marked read`, "Undo", () => { S.read = prev; save(); draw(); }); },
  keepsearch: () => { S.searches = S.searches.includes(V.a) ? S.searches.filter(x => x !== V.a) : [V.a, ...S.searches]; save(); draw(); }, clearrecent: () => { S.recent = []; save(); suggest(); }, alllatest: () => { sort = "new"; V.v === "home" ? draw() : go("home"); scrollTo(0, 0); },
};
document.addEventListener("click", async e => {
  if (e.target.classList?.contains("scrim")) return closeLayer();
  if ($("#nav").classList.contains("open") && !e.target.closest("#nav,.menu,#tabs")) $("#nav").classList.remove("open");
  if (!e.target.closest(".search")) shut();
  const b = e.target.closest("button,[data-go]"); if (!b) return; const d = b.dataset;
  if (d.do) DO[d.do]?.();
  else if (d.unfollow) unfollow(d.unfollow); else if (d.follow) { shut(); follow(d.follow); }
  else if (d.story) { shut(); location.hash === "#/story/" + d.story ? openStory(d.story) : location.hash = "/story/" + d.story; }
  else if (d.go) { shut(); if (d.go === "search") return search(d.a); const h = `#/${d.go}${d.a ? "/" + encodeURIComponent(d.a) : ""}`; if (location.hash === h) { route(); scrollTo(0, 0); } else go(d.go, d.a); }
  else if (d.save) saveDlg(d.save); else if (d.folder) saveTo(d.id2, d.folder); else if (d.unsave) { delete S.saved[d.unsave]; save(); closeLayer(); draw(); toast("Removed from Saved"); }
  else if (d.share) { const s = byId(d.share); if (navigator.share) navigator.share({ title: s.t, url: s.u }).catch(() => {}); else try { await navigator.clipboard.writeText(s.u); toast("Link copied"); } catch { toast("Couldn't copy the link. Open the story to copy its address."); } }
  else if (d.sort) { sort = d.sort; shown = 24; draw(); } else if (d.layout) { S.layout = d.layout; save(); draw(); }
  else if (d.quote) { mk.s = d.quote; mk.g = quote(d.quote).group; const y = scrollY; if (V.v === "desk" && V.a === "markets") { draw(); scrollTo(0, y); } else go("desk", "markets"); }
  else if (d.grp) { mk.g = d.grp; mk.s = Q.find(q => q.group === d.grp).sym; draw(); } else if (d.rng) { mk.r = d.rng; $$("[data-rng]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); chart(); }
  else if (d.watch) toggleWatch(d.watch); else if (d.video) video(d.video);
  else if (d.rmsearch) { S.searches = S.searches.filter(x => x !== d.rmsearch); save(); draw(); } else if (d.rmfeed) { S.feeds = S.feeds.filter(f => f.id !== d.rmfeed); save(); V.v === "feed" && V.a === d.rmfeed ? go("home") : nav(); }
  else if (d.themeSet) { S.theme = document.documentElement.dataset.theme = d.themeSet; save(); customize(); if ($("#cv")) chart(); } else if (d.desk) { S.hidden = S.hidden.includes(d.desk) ? S.hidden.filter(x => x !== d.desk) : [...S.hidden, d.desk]; save(); cache.clear(); draw(); customize(); }
  else if (d.move) { const i = +d.move, j = i + +d.by; [S.widgets[i], S.widgets[j]] = [S.widgets[j], S.widgets[i]]; save(); rail(); customize(); }
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target.dataset.form;
  if (e.target.matches(".search")) { const h = $$(".sug")[hi]; h ? h.click() : search($("#q").value); }
  else if (f === "tag") follow($("#nt").value); else if (f === "folder") { const n = $("#nf").value.trim(); if (n) { if (!S.folders.includes(n)) S.folders.push(n); saveTo(e.target.dataset.id2, n); } }
  else if (f === "watch") { const v = $("#nw").value.trim(); if (v) { const q = Q.find(q => q.sym.toLowerCase() === v.toLowerCase() || q.name.toLowerCase() === v.toLowerCase()); const w = q?.sym || knownTag(v)?.tag || v; if (!S.watch.includes(w)) toggleWatch(w); } }
  else if (f === "feed") { const u = $("#fu").value.trim(); if (!/^https?:\/\//i.test(u)) return toast("Enter an address that starts with https://"); const id = "f" + Date.now(); S.feeds.push({ id, name: $("#fn").value.trim() || new URL(u).hostname.replace(/^www\./, ""), url: u }); save(); go("feed", id); }
});
document.addEventListener("change", async e => {
  if (e.target.dataset.f) { const v = e.target.value; F[e.target.dataset.f] = "hn".includes(e.target.dataset.f) ? +v : v; shown = 24; draw(); }
  else if (e.target.dataset.widget) { const w = e.target.dataset.widget; S.off = S.off.includes(w) ? S.off.filter(x => x !== w) : [...S.off, w]; save(); rail(); }
  else if (e.target.id === "opml") { const o = [...new DOMParser().parseFromString(await e.target.files[0].text(), "text/xml").querySelectorAll("outline[xmlUrl]")].map(o => ({ name: (o.getAttribute("title") || o.getAttribute("text") || "Feed").slice(0, 40), url: o.getAttribute("xmlUrl") })).filter(f => /^https?:\/\//i.test(f.url) && !S.feeds.some(x => x.url === f.url)); o.forEach((f, i) => S.feeds.push({ id: `f${Date.now()}_${i}`, ...f })); save(); nav(); closeLayer(); toast(o.length ? `${plural(o.length, "feed")} imported` : "No new feeds found in that file"); }
});
document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.remove(); }, true);
document.addEventListener("input", e => { if (e.target.id === "q") suggest(); });
document.addEventListener("focusin", e => { if (e.target.id === "q") suggest(); });
document.addEventListener("keydown", e => {
  const box = $("#layer .sheet");
  if (e.key === "Escape") { shut(); $("#nav").classList.remove("open"); return closeLayer(); }
  if (e.key === "Tab" && box) { const f = $$("button:not(:disabled),a[href],input,select,iframe", box); if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } return; }
  if (e.target.id === "q" && /^Arrow(Up|Down)$/.test(e.key)) { const l = $$(".sug"); if (!l.length) return; e.preventDefault(); hi = (hi + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length; l.forEach((x, i) => x.classList.toggle("hi", i === hi)); l[hi].scrollIntoView({ block: "nearest" }); return; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return $("#q").focus(); }
  if (e.target.matches("input,select,textarea") || e.metaKey || e.ctrlKey || e.altKey || box) return;
  if (e.key === "/") { e.preventDefault(); $("#q").focus(); } else if (e.key === "r") refresh(true); else if (e.key === "t") { e.preventDefault(); addTag(); }
  const l = $$("#main [data-id]");
  if ((e.key === "j" || e.key === "k") && l.length) { kb = Math.max(0, Math.min(l.length - 1, kb + (e.key === "j" ? 1 : -1))); l.forEach((x, i) => x.classList.toggle("kb", i === kb)); l[kb].scrollIntoView({ block: "center", behavior: "smooth" }); }
  else if (kb >= 0 && l[kb]) { if (e.key === "Enter" && !e.target.closest("button,a")) location.hash = "/story/" + l[kb].dataset.id; if (e.key === "b") saveDlg(l[kb].dataset.id); }
});
addEventListener("hashchange", route);
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => $("#cv") && chart(), 120); });
const tick = () => { if (!document.hidden && Date.now() - Math.max(liveAt, 0) > 4.5 * 6e4) refresh(); else top(); };
setInterval(tick, 6e4); document.addEventListener("visibilitychange", tick);

/* ---------- start ---------- */
top(); route();
refresh().then(() => { if (location.hash.startsWith("#/story/") && !$("#layer").children.length) route(); S.tags.slice(0, 12).forEach((t, i) => N.tags.some(x => tagKey(x) === tagKey(t)) || setTimeout(deepen, i * 400, t)); });
