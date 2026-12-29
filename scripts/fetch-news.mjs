#!/usr/bin/env node
/* Collects real headlines, quotes, launches and videos, then writes data/*.json.
   No dependencies, no API keys.  node scripts/fetch-news.mjs [--out data] [--raw file] [--from file] */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseFeed, bullets, buildStories, toText, score, knownTag, NOISE, DESKS } from "../assets/core.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = n => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : null; };
const out = path.resolve(arg("out") || path.join(root, "data"));
const cfg = JSON.parse(await fs.readFile(path.join(root, "config/sources.json"), "utf8"));
const tags = JSON.parse(await fs.readFile(path.join(root, "config/tags.json"), "utf8")).tags.map(t => typeof t === "string" ? { tag: t, search: `"${t}"` } : t);
const UA = "Mozilla/5.0 (compatible; TLDRDashboard/2.0)";
const MAX_AGE = 72 * 36e5, PER_DESK = 90;

async function get(url, { tries = 2, timeout = 20000 } = {}) {
  let err;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, accept: "*/*" }, signal: AbortSignal.timeout(timeout) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const buf = await r.arrayBuffer();
      const head = new TextDecoder("latin1").decode(buf.slice(0, 200));
      const cs = (r.headers.get("content-type")?.match(/charset=([\w-]+)/i) || head.match(/encoding=["']([\w-]+)/i) || [])[1] || "utf-8";
      try { return new TextDecoder(cs).decode(buf); } catch { return new TextDecoder().decode(buf); }
    } catch (e) { err = e; if (i + 1 < tries) await new Promise(r => setTimeout(r, 1500)); }
  }
  throw new Error(err.cause?.code || err.message);
}
async function pool(list, n, fn) { const q = [...list.entries()], res = []; await Promise.all(Array.from({ length: n }, async () => { for (let e; (e = q.shift());) res[e[0]] = await fn(e[1]); })); return res; }

const outlet = s => s.replace(/^www\.|\.(com|org|net|co\.uk)$/gi, "").replace(/ \(\.gov\)$/, "").replace(/^The (?=New York Times|Wall Street Journal|Economic Times|Associated Press)/, "").replace(/^WSJ$/, "Wall Street Journal").replace(/^AP News$/, "Associated Press").replace(/^SCMP$/, "South China Morning Post").replace(/^Crunchyroll$/, "Crunchyroll News").replace(/^(BBC|bbc)$/, "BBC News");
const health = [];
async function feed(f) {
  const t0 = Date.now();
  try {
    const items = parseFeed(await get(f.url)).filter(i => i.pub).slice(0, f.max || 60);
    health.push({ name: f.name, url: f.url, ok: true, n: items.length, newest: Math.max(0, ...items.map(i => i.pub)) });
    return items.map(i => {
      let title = i.title, src = f.name;
      if (f.google) { src = i.source || "Google News"; if (title.endsWith(" - " + src)) title = title.slice(0, -(src.length + 3)); src = outlet(src); }
      const bul = f.google ? [] : [...new Set([...bullets(i.desc, title), ...(i.body ? bullets(i.body, title, 4) : [])])].slice(0, 4);
      return { title: title.trim(), url: i.url, src, pub: Math.min(i.pub, Date.now()), img: i.img, bul, desk: f.desk || "", tag: f.tag || "", days: f.days };
    }).filter(i => !f.strict || f.strict.test(i.title));
  } catch (e) { health.push({ name: f.name, url: f.url, ok: false, err: e.message, ms: Date.now() - t0 }); return []; }
}
const gn = (q, x) => ({ name: "Google News: " + (x.tag || x.desk), google: true, max: 25, url: `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:2d")}&hl=en-US&gl=US&ceid=US:en`, ...x });

async function json(name, url, fn) { try { const v = fn(JSON.parse(await get(url))); health.push({ name, url, ok: true, n: v.length }); return v; } catch (e) { health.push({ name, url, ok: false, err: e.message }); return []; } }

async function quote([sym, name, group]) {
  try {
    const j = JSON.parse(await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=6mo&interval=1d`));
    const r = j.chart.result[0], q = r.indicators.quote[0], p = v => +v.toPrecision(7);
    const c = r.timestamp.map((t, i) => [t, q.open[i], q.high[i], q.low[i], q.close[i], q.volume[i] || 0]).filter(x => x.slice(1, 5).every(v => v != null)).map(x => [x[0], p(x[1]), p(x[2]), p(x[3]), p(x[4]), x[5]]);
    if (c.length < 2) throw new Error("no candles");
    // meta.chartPreviousClose is the close before the whole 6-month range, so daily change has to come from the bars.
    const price = r.meta.regularMarketPrice ?? c.at(-1)[4];
    let prev = c.at(-2)[4];
    // A continuous futures series jumps when it rolls to the next month; the one-day view compares like with like.
    if (sym.endsWith("=F")) { try { const d = JSON.parse(await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m`)).chart.result[0].meta; const p1 = d.previousClose ?? d.chartPreviousClose; if (p1) { if (Math.abs(p1 / prev - 1) > 0.02) console.log(`${sym}: previous close ${prev} → ${p1} (contract roll)`); prev = p1; } } catch { /* keep the bar-based value */ } }
    return { sym, name, group, price, prev, chg: (price / prev - 1) * 100, cur: r.meta.currency, at: r.meta.regularMarketTime * 1000, c };
  } catch (e) { return { sym, name, group, err: e.message }; }
}

let raw;
if (arg("from")) raw = JSON.parse(await fs.readFile(arg("from"), "utf8"));
else {
  const searches = [...Object.entries(cfg.desk_searches).map(([desk, q]) => gn(q, { desk })), ...tags.map(t => gn(t.search, { tag: t.tag, strict: t.search.includes(" OR ") && knownTag(t.tag)?.re }))];
  const symbols = Object.entries(cfg.symbols).flatMap(([g, m]) => Object.entries(m).map(([s, n]) => [s, n, g]));
  const [a, b, hn, sfn, videos, launches, quotes] = await Promise.all([
    pool(cfg.feeds, 16, feed), pool(searches, 5, feed),
    json("Hacker News", "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40", j => j.hits.filter(h => h.title && h.url).map(h => ({ title: h.title, url: h.url, src: "Hacker News", pub: h.created_at_i * 1000, img: "", bul: [], desk: "startups", tag: "" }))),
    json("Spaceflight News", "https://api.spaceflightnewsapi.net/v4/articles/?limit=40", j => j.results.map(r => ({ title: toText(r.title), url: r.url, src: r.news_site, pub: +new Date(r.published_at), img: r.image_url, bul: bullets(r.summary, r.title), desk: "propulsion", tag: "" }))),
    pool(cfg.videos, 4, async v => { try { return parseFeed(await get("https://www.youtube.com/feeds/videos.xml?channel_id=" + v.channel)).slice(0, 8).map(i => ({ id: i.videoId, t: i.title, s: v.name, p: i.pub })).filter(i => i.id); } catch (e) { health.push({ name: "YouTube: " + v.name, ok: false, err: e.message }); return []; } }),
    json("Launch Library", "https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=8&hide_recent_previous=true", j => j.results.map(l => ({ n: l.name, at: +new Date(l.net), st: l.status?.abbrev, by: l.launch_service_provider?.name, pad: l.pad?.location?.name }))),
    pool(symbols, 8, quote),
  ]);
  raw = { at: Date.now(), items: [...a.flat(), ...b.flat(), ...hn, ...sfn], videos: videos.flat().sort((x, y) => y.p - x.p).slice(0, 24), launches, quotes, health };
}
if (arg("raw")) await fs.writeFile(arg("raw"), JSON.stringify(raw));

const now = raw.at;
const items = raw.items.filter(i => now - i.pub < (i.days ? i.days * 864e5 : MAX_AGE) && !NOISE.test(i.title) && i.title.length > 14 && !/youtube/i.test(i.src));
const built = buildStories(items).filter(s => s.d.length || s.g.length).sort((x, y) => score(y, now) - score(x, now));
// Keep each desk full but bounded, so a busy desk cannot crowd out a quiet one.
const count = {}, stories = [];
for (const s of built) {
  const keys = [...s.d.map(d => "d:" + d), ...s.g.map(g => "g:" + g)];
  if (keys.some(k => (count[k] || 0) < (k[0] === "d" ? PER_DESK : 14))) { stories.push(s); keys.forEach(k => count[k] = (count[k] || 0) + 1); }
}
for (const s of stories) { s.a = s.a.slice(0, 14); s.b = s.b.slice(0, 4); }
const good = raw.quotes.filter(q => !q.err);
if (stories.length < 50) { console.error("Only", stories.length, "stories collected; keeping the previous snapshot."); process.exit(1); }
await fs.mkdir(out, { recursive: true });
const news = { v: 2, at: now, outlets: new Set(stories.flatMap(s => [s.s, ...s.a.map(a => a.s)])).size, tags: tags.map(t => t.tag), stories, videos: raw.videos, launches: raw.launches, health: raw.health.map(({ name, ok, n, err }) => ({ name, ok, n, err })) };
await fs.writeFile(path.join(out, "news.json"), JSON.stringify(news));
await fs.writeFile(path.join(out, "markets.json"), JSON.stringify({ v: 2, at: now, quotes: good }));

console.log(`${stories.length} stories from ${news.outlets} outlets · ${items.length} items · ${good.length}/${raw.quotes.length} quotes · ${raw.videos.length} videos · ${raw.launches.length} launches`);
console.log(DESKS.map(d => `${d.short} ${stories.filter(s => s.d.includes(d.id)).length}`).join(" · "));
const bad = [...raw.health.filter(h => !h.ok).map(h => `${h.name} (${h.err})`), ...raw.quotes.filter(q => q.err).map(q => `${q.sym} (${q.err})`)];
if (bad.length) console.log("Unavailable this run: " + bad.join(", "));
