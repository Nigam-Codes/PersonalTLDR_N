/* Shared by the browser app and the scheduled collector (scripts/fetch-news.mjs).
   Pure functions only: no DOM, no network. Everything here is rule-based. */

export const DESKS = [
  { id: "ai", name: "AI & Robotics", short: "AI", color: "#38bdf8" },
  { id: "geo", name: "Geopolitics", short: "Geopolitics", color: "#fb7185" },
  { id: "markets", name: "Stock Market", short: "Markets", color: "#34d399" },
  { id: "startups", name: "Tech & Startups", short: "Tech", color: "#a78bfa" },
  { id: "science", name: "Science", short: "Science", color: "#22d3ee" },
  { id: "crypto", name: "Crypto", short: "Crypto", color: "#f59e0b" },
  { id: "energy", name: "Energy", short: "Energy", color: "#facc15" },
  { id: "propulsion", name: "Propulsion", short: "Space", color: "#f472b6" },
  { id: "drones", name: "Drone Technology", short: "Drones", color: "#60a5fa" },
  { id: "india", name: "India Tech", short: "India", color: "#fb923c" },
  { id: "china", name: "China Tech", short: "China", color: "#f87171" },
  { id: "anime", name: "Anime", short: "Anime", color: "#c084fc" },
];

/* Entity dictionary: [tag, kind, pattern, ticker?]
   kind: c company · t topic · p person. Patterns run on the title and summary. */
const E = [
  ["OpenAI", "c", /\b(OpenAI|ChatGPT|GPT-\d)/], ["Anthropic", "c", /\b(Anthropic|Claude (Opus|Sonnet|Haiku|Fable|Code))\b/],
  ["NVIDIA", "c", /\bnvidia\b/i, "NVDA"], ["AMD", "c", /\b(AMD|Ryzen|Radeon)\b/, "AMD"], ["Intel", "c", /\bIntel\b/, "INTC"],
  ["TSMC", "c", /\b(TSMC|Taiwan Semiconductor)\b/, "TSM"], ["ASML", "c", /\bASML\b/, "ASML"], ["Broadcom", "c", /\bBroadcom\b/, "AVGO"],
  ["Micron", "c", /\bMicron\b/, "MU"], ["Arm", "c", /\bArm (Holdings|chip|CPU|Ltd|says|CEO)/, "ARM"], ["Qualcomm", "c", /\b(Qualcomm|Snapdragon)\b/, "QCOM"],
  ["Samsung", "c", /\bSamsung\b/], ["SK Hynix", "c", /\bSK Hynix\b/i],
  ["Microsoft", "c", /\b(Microsoft|Windows 1\d|Azure|Xbox)\b/, "MSFT"], ["Google", "c", /\b(Google|Alphabet|DeepMind|Gemini|Waymo)\b/, "GOOGL"],
  ["Apple", "c", /\b(Apple|iPhone|iPad|MacBook|iOS \d+)\b/, "AAPL"], ["Meta", "c", /\b(Meta (Platforms|AI|CEO|says|to|will|is|has)|Meta's|Facebook|Instagram|WhatsApp|Zuckerberg)\b/, "META"],
  ["Amazon", "c", /\b(Amazon(?! (rainforest|river|basin))|AWS)\b/, "AMZN"], ["Tesla", "c", /\b(Tesla|Cybertruck|Optimus robot)\b/, "TSLA"],
  ["SpaceX", "c", /\b(SpaceX|Starship|Starlink|Falcon (9|Heavy))\b/], ["xAI", "c", /\b(xAI|Grok)\b/], ["Mistral", "c", /\bMistral\b/],
  ["DeepSeek", "c", /\bDeepSeek\b/i], ["Hugging Face", "c", /\bHugging Face\b/i], ["Palantir", "c", /\bPalantir\b/, "PLTR"],
  ["Oracle", "c", /\bOracle\b/, "ORCL"], ["Netflix", "c", /\bNetflix\b/, "NFLX"], ["Boeing", "c", /\bBoeing\b/, "BA"],
  ["Lockheed Martin", "c", /\bLockheed\b/, "LMT"], ["Anduril", "c", /\bAnduril\b/], ["Rocket Lab", "c", /\bRocket Lab\b/, "RKLB"],
  ["Blue Origin", "c", /\b(Blue Origin|New Glenn)\b/], ["Boston Dynamics", "c", /\bBoston Dynamics\b/], ["Figure", "c", /\bFigure (AI|0\d)\b/],
  ["Huawei", "c", /\bHuawei\b/], ["SMIC", "c", /\bSMIC\b/], ["Alibaba", "c", /\b(Alibaba|Qwen)\b/, "BABA"], ["Tencent", "c", /\b(Tencent|WeChat)\b/],
  ["ByteDance", "c", /\b(ByteDance|TikTok|Douyin)\b/], ["Baidu", "c", /\bBaidu\b/, "BIDU"], ["Xiaomi", "c", /\bXiaomi\b/], ["BYD", "c", /\bBYD\b/], ["CATL", "c", /\bCATL\b/],
  ["DJI", "c", /\bDJI\b/], ["Reliance", "c", /\b(Reliance (Industries|Jio)|Jio)\b/], ["Tata", "c", /\bTata\b/], ["Infosys", "c", /\bInfosys\b/, "INFY"], ["Flipkart", "c", /\bFlipkart\b/],
  ["Coinbase", "c", /\bCoinbase\b/, "COIN"], ["Binance", "c", /\bBinance\b/], ["Strategy", "c", /\b(MicroStrategy|Michael Saylor)\b/, "MSTR"], ["Ripple", "c", /\b(Ripple|XRP)\b/],
  ["ExxonMobil", "c", /\bExxon/, "XOM"], ["Chevron", "c", /\bChevron\b/, "CVX"], ["Sony", "c", /\b(Sony|PlayStation)\b/, "SONY"], ["Crunchyroll", "c", /\bCrunchyroll\b/], ["Studio Ghibli", "c", /\bGhibli\b/],
  ["NASA", "c", /\bNASA\b/], ["ISRO", "c", /\bISRO\b/],

  ["AI", "t", /\b(AI|A\.I\.|artificial intelligence|machine learning|LLMs?|chatbots?|generative)\b/], ["AI Agents", "t", /\b(AI agents?|agentic)\b/i],
  ["Robotics", "t", /\b(robot(ic|ics|s)?|humanoids?)\b/i], ["Humanoids", "t", /\bhumanoids?\b/i], ["Self-Driving", "t", /\b(self-driving|driverless|robotaxis?|autonomous vehicles?)\b/i],
  ["Semiconductors", "t", /\b(semiconductors?|chip(s|maker|makers|making)?|GPUs?|foundry|wafers?|HBM|DRAM|lithography)\b/i], ["Data Centers", "t", /\bdata ?cent(er|re)s?\b/i],
  ["Quantum", "t", /\b(quantum (comput|process|chip|network|advantage|error|bit)\w*|qubits?)\b/i], ["Cybersecurity", "t", /\b(cyber(security|attack|crime)?|ransomware|hack(ed|ers?|ing)|malware|data breach|zero-day|vulnerabilit(y|ies))\b/i],
  ["Defense", "t", /\b(defen[cs]e|military|Pentagon|missiles?|army|navy|air force|warships?|fighter jets?)\b/i], ["Drones", "t", /\b(drones?|UAVs?|UAS|unmanned|quadcopters?)\b/i],
  ["Space", "t", /\b(NASA|spacecraft|satellites?|orbit(al)?|rockets?|astronauts?|lunar|Mars|space station|telescope)\b/], ["Fusion", "t", /\b(nuclear fusion|fusion (energy|power|reactor|plant)|tokamak|stellarator)\b/i],
  ["Nuclear", "t", /\b(nuclear (power|energy|plant|reactor)s?|SMRs?|uranium)\b/i], ["Batteries", "t", /\b(batter(y|ies)|lithium|sodium-ion|solid-state)\b/i], ["Solar", "t", /\b(solar|photovoltaics?)\b(?! (system|flare|storm|eclipse))/i],
  ["EVs", "t", /\b(EVs?|electric (vehicle|car|truck)s?)\b/], ["Oil", "t", /\b(crude|oil (price|output|field|market|tanker|production|demand|supply|export)s?|OPEC\+?|Brent|WTI|barrels?)\b/i], ["Natural Gas", "t", /\b(natural gas|LNG)\b/i], ["Climate", "t", /\b(climate|carbon emissions?|global warming|decarboni[sz]\w+)\b/i],
  ["Bitcoin", "t", /\b(bitcoin|BTC)\b/i, "BTC-USD"], ["Ethereum", "t", /\b(ethereum|ether|ETH)\b/, "ETH-USD"], ["Solana", "t", /\bSolana\b/, "SOL-USD"], ["Stablecoins", "t", /\b(stablecoins?|USDC|USDT|Tether)\b/i], ["Crypto", "t", /\b(crypto(currenc(y|ies))?|blockchain|bitcoin|ethereum|tokeni[sz]\w+|DeFi|stablecoins?)\b/i],
  ["Earnings", "t", /\b(earnings|quarterly (profit|results|revenue))\b/i], ["Fed", "t", /\b(Federal Reserve|the Fed|Fed (chair|rate|official|minutes)|interest rates?|rate cuts?)\b/], ["Inflation", "t", /\b(inflation|CPI|consumer prices)\b/i], ["IPO", "t", /\bIPOs?\b/], ["Funding", "t", /\b(raises? \$|raised \$|Series [A-F]\b|seed round|funding round|valuation)/i], ["Tariffs", "t", /\b(tariffs?|trade (war|deal|talks))\b/i], ["Layoffs", "t", /\b(layoffs?|job cuts)\b/i],
  ["Biotech", "t", /\b(biotech|gene (therapy|editing)|CRISPR|clinical trial|mRNA|vaccines?)\b/i], ["Physics", "t", /\b(physic(s|ists?)|particles?|dark (matter|energy)|black holes?)\b/i], ["Gaming", "t", /\b(video games?|gamers?|gaming|Nintendo|Steam Deck)\b/i], ["Open Source", "t", /\b(open[- ]source|open[- ]weights?|Linux)\b/i], ["Anime", "t", /\b(anime|manga|light novel|mangaka)\b/i], ["Wars", "t", /(?<!\b(?:trade|price|bidding|culture|star|console|tariff|chip|tech|ratings|streaming|browser|talent|turf|cold|format|AI|civil|board|space|world)[ -])\bwars?\b(?! (on (cancer|drugs|talent|inflation|poverty|christmas)|chest|room|of words|games?|thunder))|\b(civil wars?|warfare|wartime|war crimes?|ceasefires?|cease-fires?|air ?strikes?|front ?lines?|shelling|invasion of|invade[sd]?|insurgen(ts?|cy)|peace (talks|deal|plan)|military (strikes?|attacks?|offensive|operation)|missile (strikes?|attacks?|barrage)|drone (strikes?|attacks?)|(strikes?|struck|attack(s|ed)?)( on| in)? (Cuban?|Havana|Ukrain(e|ian)|Russian?|Iran(ian)?|Israeli?|Gaza|Kyiv|Leban(on|ese)|Syrian?|Yemen|Houthis?|Venezuelan?|Taiwan|Sudan))\b/i],
  ["Materials Science", "t", /\b(materials? (science|scientists?|engineering|discovery|research)|(new|novel|smart|quantum|magnetic|advanced) materials|(2D|composite|superhard) materials?|metamaterials?|nano(materials?|tubes?|particles?|composites?)|graphene|(super)?alloys?(?! (wheel|wealth)s?)|carbon fib(er|re)s?|polymers?|perovskites?|aerogels?|hydrogels?|biomaterials?|superconduct(or|ors|ing|ivity)|metallurg(y|ical|ists?)|ceramics|crystal (structure|lattice)s?)\b/i],
  ["Mechanical Design", "t", /\b(mechanical (design|engineer(s|ing)?|metamaterials?|systems?)|(product|machine|generative|computer-aided|engineering) design|additive manufacturing|3D[- ]print(s|ed|ers?|ing)?|CAD (software|models?|files?|tools?)|SolidWorks|Autodesk|finite element|gearbox(es)?|actuators?|exoskeletons?|soft robot(s|ics)?|CNC|machining|turbomachinery|tribology|compliant mechanisms?|kinematics?)\b/i],
  ["Sanctions", "t", /\bsanctions?\b/i], ["Elections", "t", /\b(elections?|ballot|voters?)\b/i],

  ["Elon Musk", "p", /\bMusk\b/], ["Sam Altman", "p", /\bAltman\b/], ["Jensen Huang", "p", /\bJensen Huang\b/], ["Donald Trump", "p", /\bTrump\b/], ["Xi Jinping", "p", /\bXi Jinping\b/], ["Vladimir Putin", "p", /\bPutin\b/], ["Narendra Modi", "p", /\bModi\b/], ["Volodymyr Zelenskyy", "p", /\bZelensk/],
];
export const ENTITIES = E.map(([tag, kind, re, sym]) => ({ tag, kind, re, sym }));
export const ENTITY = Object.fromEntries(ENTITIES.map(e => [e.tag.toLowerCase(), e]));

/* Places: [code, name, lon, lat, pattern] */
export const PLACES = [
  ["US", "United States", -98, 39, /\b(U\.S\.|US|USA|United States|American?s?|Washington|White House|Pentagon|California|Texas|New York|Trump|Congress|NASA)\b/],
  ["CN", "China", 104, 35, /\b(China|Chinese|Beijing|Shanghai|Shenzhen|Hong Kong|Xi Jinping)\b/],
  ["IN", "India", 79, 22, /\b(India|Indian|New Delhi|Delhi|Mumbai|Bengaluru|Modi|ISRO)\b/],
  ["JP", "Japan", 138, 37, /\b(Japan|Japanese|Tokyo)\b/], ["TW", "Taiwan", 121, 24, /\b(Taiwan|Taiwanese|Taipei|TSMC)\b/],
  ["KR", "South Korea", 128, 36, /\b(South Korean?|Seoul|Samsung|SK Hynix)\b/], ["RU", "Russia", 45, 56, /\b(Russian?s?|Moscow|Kremlin|Putin)\b/],
  ["UA", "Ukraine", 31, 49, /\b(Ukraine|Ukrainians?|Kyiv|Zelensk\w+)\b/], ["GB", "United Kingdom", -2, 54, /\b(U\.K\.|UK|Britain|British|London|England|Scotland)\b/],
  ["EU", "European Union", 4.5, 50.8, /\b(EU|European Union|Brussels|European Commission)\b/], ["DE", "Germany", 10, 51, /\b(Germany|German|Berlin)\b/],
  ["FR", "France", 2, 47, /\b(France|French|Paris|Macron)\b/], ["IL", "Israel", 35, 31, /\b(Israeli?s?|Netanyahu|Tel Aviv)\b/], ["PS", "Gaza", 34, 31.4, /\b(Gaza|Palestinians?|West Bank|Hamas)\b/],
  ["IR", "Iran", 53, 32, /\b(Iran|Iranian|Tehran)\b/], ["SA", "Saudi Arabia", 45, 24, /\b(Saudi|Riyadh)\b/], ["AE", "UAE", 54, 24, /\b(UAE|Emirates|Dubai|Abu Dhabi)\b/],
  ["TR", "Türkiye", 35, 39, /\b(Turkey|Türkiye|Turkish|Ankara|Erdogan)\b/], ["SY", "Syria", 38, 35, /\b(Syrian?|Damascus)\b/], ["CA", "Canada", -106, 56, /\b(Canada|Canadian|Ottawa|Toronto)\b/],
  ["MX", "Mexico", -102, 23, /\bMexic(o|an)\b/], ["BR", "Brazil", -52, -10, /\b(Brazil|Brazilian|Lula)\b/], ["VE", "Venezuela", -66, 7, /\b(Venezuelan?|Caracas|Maduro)\b/],
  ["AU", "Australia", 134, -25, /\b(Australian?|Sydney|Canberra)\b/], ["ID", "Indonesia", 114, -2, /\b(Indonesian?|Jakarta)\b/], ["PK", "Pakistan", 69, 30, /\b(Pakistani?|Islamabad)\b/],
  ["SG", "Singapore", 104, 1.3, /\bSingapore\b/], ["ZA", "South Africa", 24, -29, /\bSouth African?\b/], ["NG", "Nigeria", 8, 9, /\bNigerian?\b/], ["SD", "Sudan", 30, 15, /\bSudan(ese)?\b/],
  ["CU", "Cuba", -78, 21.8, /\b(Cuba|Cubans?|Havana)\b/], ["ET", "Ethiopia", 40, 9, /\bEthiopian?\b/], ["EG", "Egypt", 30, 27, /\b(Egypt|Egyptian|Cairo)\b/], ["LB", "Lebanon", 35.8, 34, /\b(Lebanon|Lebanese|Hezbollah|Beirut)\b/], ["CO", "Colombia", -73, 4, /\bColombian?\b/], ["PH", "Philippines", 122, 12, /\b(Philippines?|Filipinos?|Manila)\b/], ["ES", "Spain", -4, 40, /\b(Spain|Spanish|Madrid)\b/], ["IT", "Italy", 12, 42.5, /\b(Italy|Italian|Rome)\b/],
  ["KP", "North Korea", 127, 40, /\b(North Korean?|Pyongyang)\b/], ["PL", "Poland", 19, 52, /\b(Poland|Polish|Warsaw)\b/], ["NL", "Netherlands", 5, 52.3, /\b(Netherlands|Dutch|ASML)\b/], ["VN", "Vietnam", 106, 16, /\bVietnam(ese)?\b/],
].map(([code, name, lon, lat, re]) => ({ code, name, lon, lat, re }));
export const PLACE = Object.fromEntries(PLACES.map(p => [p.code, p]));

/* ---------- text ---------- */
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", eacute: "é", uuml: "ü", ouml: "ö", pound: "£", euro: "€", bull: "•", copy: "©", reg: "®", trade: "™", deg: "°", times: "×" };
export function decode(s) {
  return String(s ?? "").replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ""; }
    return NAMED[e.toLowerCase()] ?? m;
  });
}
export function toText(html) {
  let s = decode(html);
  s = s.replace(/<(script|style|figure|figcaption)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(p|li|h\d|div)>|<br\s*\/?>/gi, " ¶ ").replace(/<[^>]*>/g, " ");
  return decode(s).replace(/\s+/g, " ").trim();
}
const BOILER = /(appeared first on|the post .{0,120} appeared|continue reading|read more|read the full|click here|subscribe|sign up|newsletter|all rights reserved|view entire|submitted by|photo(graph)? by|image credit|getty images|\[…\]$|^comments?$|^source:|follow us|this article (was|is) )/i;
/* Split into sentences, then rejoin where the full stop belonged to an abbreviation
   ("Dec. 28", "U.S. Navy", "Mr. Lee") or fell inside an open bracket. */
const ABBR = /(?:\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Mr|Mrs|Ms|Dr|Prof|Sen|Rep|Gov|Gen|Lt|Col|Sgt|Capt|Adm|St|Mt|No|vs|Inc|Corp|Ltd|Co|Jr|Sr|Fig|approx|est|al|e\.g|i\.e)|\b\p{Lu}(?:\.\p{Lu})*)\.$/u;
export function sentences(text) {
  const out = [];
  for (const p of text.split(/(?<=[.!?…][”"’')]?)\s+(?=[\p{Lu}0-9“"‘'$€£(])/u)) {
    const l = out.at(-1);
    if (l !== undefined && (ABBR.test(l) || (l.match(/\(/g) || []).length > (l.match(/\)/g) || []).length)) out[out.length - 1] = l + " " + p; else out.push(p);
  }
  return out;
}
/* Publisher summary → up to `max` complete sentences. Nothing is rewritten. */
export function bullets(html, title = "", max = 4) {
  const t = norm(title);
  const out = [];
  for (const para of toText(html).split("¶")) {
    for (let s of sentences(para)) {
      s = s.replace(/\s*(\[…\]|\[\.\.\.\]|\[&#8230;\])\s*$/, "…").trim();
      if (s.length < 32 || BOILER.test(s)) continue;
      const n = norm(s);
      if (t && (t.includes(n) || n === t || (n.startsWith(t.slice(0, 40)) && n.length < t.length * 1.25))) continue;
      if (out.some(o => norm(o) === n)) continue;
      out.push(s.length > 320 ? s.slice(0, 317).replace(/\s+\S*$/, "") + "…" : s);
      if (out.length >= max) return out;
    }
  }
  return out;
}
export const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export function hash(s) { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).slice(0, 11); }

/* ---------- feeds ---------- */
const tagText = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i")); return m ? m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "").trim() : ""; };
const safeUrl = u => /^https?:\/\//i.test(u || "") ? u.trim() : "";
export function parseFeed(xml) {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocks.map(x => {
    let link = tagText(x, "link");
    if (!safeUrl(link)) link = (x.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)/i) || x.match(/<link[^>]*href=["']([^"']+)/i) || [])[1] || tagText(x, "guid");
    const desc = tagText(x, "description") || tagText(x, "summary") || tagText(x, "media:description");
    const body = tagText(x, "content:encoded") || tagText(x, "content");
    const date = tagText(x, "pubDate") || tagText(x, "published") || tagText(x, "updated") || tagText(x, "dc:date");
    let img = "";
    for (const m of x.matchAll(/<(media:content|media:thumbnail|enclosure)\s([^>]*)>/gi)) {
      const u = (m[2].match(/url=["']([^"']+)/i) || [])[1];
      if (u && !/audio|video/i.test(m[2]) && !/\.(mp3|mp4|m4a|webm)(\?|$)/i.test(u)) { img = u; if (+((m[2].match(/width=["'](\d+)/i) || [])[1] || 0) >= 400) break; }
    }
    if (!img) img = (decode(body || desc).match(/<img[^>]+src=["'](https?:[^"']+)/i) || [])[1] || "";
    return {
      title: toText(tagText(x, "title")).replace(/¶/g, "").trim(), url: safeUrl(decode(link)), desc, body, pub: +new Date(decode(date)) || 0,
      img: /pixel|tracker|feedburner|1x1|gravatar|emoji|doubleclick/i.test(img) ? "" : safeUrl(decode(img)),
      source: toText(tagText(x, "source")), videoId: tagText(x, "yt:videoId"),
    };
  }).filter(i => i.title && i.url);
}

/* ---------- tagging ---------- */
export function tagsFor(title, extra = "", desk = "") {
  const inTitle = [], inBody = [];
  // Business stories mention wars in passing, so outside world news the headline has to say it.
  for (const e of ENTITIES) { if (e.re.test(title)) inTitle.push(e.tag); else if (extra && (e.tag !== "Wars" || desk === "geo") && e.re.test(extra)) inBody.push(e.tag); }
  return [...inTitle, ...inBody].slice(0, 9);
}
export function placesFor(title, extra = "") {
  const a = PLACES.filter(p => p.re.test(title)).map(p => p.code);
  return (a.length ? a : PLACES.filter(p => p.re.test(extra)).map(p => p.code)).slice(0, 3);
}
const DESK_RULES = [
  ["ai", /\b(AI|artificial intelligence|OpenAI|ChatGPT|Anthropic|humanoids?|robot(s|ics)?|LLMs?|DeepMind)\b/],
  ["crypto", /\b(bitcoin|crypto\w*|ethereum|stablecoins?|blockchain)\b/i], ["drones", /\b(drones?|UAVs?|unmanned aerial)\b/i],
  ["propulsion", /\b(SpaceX|Starship|Falcon 9|Rocket Lab|Blue Origin|rocket (launch|engine)s?|hypersonic|ramjet|NASA|spacecraft)\b/],
  ["energy", /\b(crude oil|oil prices?|OPEC\+?|LNG|nuclear (power|plant|reactor)|solar (power|farm|panel)s?|power grid|battery storage)\b/i], ["anime", /\b(anime|manga)\b/i],
];
const TECHY = new Set(["AI", "Semiconductors", "Robotics", "EVs", "Batteries", "Data Centers", "Quantum", "Space", "Funding", "IPO", "Self-Driving", "Drones"]);
export function desksFor(base, title, tags, places) {
  const d = base ? [base] : [];
  for (const [id, re] of DESK_RULES) if (!d.includes(id) && re.test(title)) d.push(id);
  const tech = tags.some(t => TECHY.has(t));
  const techDesk = tech || base === "startups" || base === "ai" || base === "crypto";
  if (techDesk && places.includes("IN") && !d.includes("india")) d.push("india");
  if (techDesk && places.includes("CN") && !d.includes("china")) d.push("china");
  if (!d.length) { // came from a tag search with no desk of its own
    if (/\b(stocks?|shares?|investors?|investing|analysts?|Wall Street|Buffett|Nasdaq)\b/i.test(title)) d.push("markets");
    else { const f = FALLBACK.find(([, l]) => tags.some(t => l.includes(t))); if (f) d.push(f[0]); else if (tags.some(t => ENTITY[t.toLowerCase()]?.kind === "c")) d.push("startups"); }
  }
  return d.slice(0, 4);
}
const FALLBACK = [
  ["geo", ["Wars", "Defense", "Sanctions", "Elections", "Donald Trump", "Xi Jinping", "Vladimir Putin", "Narendra Modi", "Volodymyr Zelenskyy"]], ["markets", ["Earnings", "Fed", "Inflation", "IPO", "Tariffs"]],
  ["energy", ["Fusion", "Nuclear", "Batteries", "Solar", "EVs", "Oil", "Natural Gas", "Climate"]], ["science", ["Materials Science", "Mechanical Design", "Biotech", "Quantum", "Physics"]], ["propulsion", ["Space"]],
  ["startups", ["Semiconductors", "Data Centers", "Cybersecurity", "Self-Driving", "Gaming", "Open Source", "Funding", "Layoffs", "Elon Musk", "Sam Altman", "Jensen Huang"]],
];

/* Does a story match a free-form tag? Known tags use the dictionary; anything else is
   matched as whole words, so #RobotDogs, "robot dogs" and #robot-dogs are the same tag. */
export const cleanTag = s => String(s).replace(/^[#\s]+/, "").replace(/\s+/g, " ").trim().slice(0, 40);
export const tagKey = s => cleanTag(s).toLowerCase().replace(/[\s_-]+/g, "");
const matchers = new Map();
export function tagRegex(tag) {
  const k = cleanTag(tag);
  if (!matchers.has(k)) {
    const words = k.replace(/([a-z\d])([A-Z])/g, "$1 $2").split(/[\s_-]+/).filter(Boolean).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    matchers.set(k, words.length ? new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[\\s_-]*")}(?:s|es|'s|’s)?(?![\\p{L}\\p{N}])`, "iu") : /$^/);
  }
  return matchers.get(k);
}
const KEYS = new Map(ENTITIES.map(e => [tagKey(e.tag), e]));
for (const [alias, tag] of [["war", "Wars"], ["materials", "Materials Science"], ["material science", "Materials Science"], ["material design", "Materials Science"], ["mechanical engineering", "Mechanical Design"]]) KEYS.set(tagKey(alias), ENTITY[tag.toLowerCase()]);
export const knownTag = tag => KEYS.get(tagKey(tag));
export function matchesTag(st, tag) {
  const k = tagKey(tag);
  if (!k) return false;
  if (st.g.some(g => tagKey(g) === k)) return true;
  const known = KEYS.get(k);
  if (known) return st.g.includes(known.tag);
  const re = tagRegex(tag);
  return re.test(st.t) || st.b.some(b => re.test(b)) || st.a.some(a => re.test(a.t));
}

/* ---------- clustering: same event, several outlets ---------- */
const STOP = new Set("the a an of to in on for and as at by with its is are was were be has have had after over from new up out how what why says said say will could would this that it his her their your more than into amid about not no you we they he she who when where can may may just first last year years day week set gets get back off all now one two three top best live update updates report reports news video watch here s t".split(" "));
const stem = w => w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w.replace(/s$/, "");
const toks = t => [...new Set(norm(t).split(" ").filter(w => w.length > 1 && !STOP.has(w)).map(stem))];

/* items: {title,url,src,pub,img,bul,desk,tag} → stories. `seed` lets the browser
   merge freshly fetched items into an existing snapshot. */
export function buildStories(items, seed = [], { windowMs = 40 * 36e5, threshold = 0.44 } = {}) {
  const df = new Map(), all = [];
  for (const s of seed) for (const t of [s.t, ...s.a.map(a => a.t)]) all.push(toks(t));
  for (const i of items) all.push(i._k = toks(i.title));
  for (const k of all) for (const w of k) df.set(w, (df.get(w) || 0) + 1);
  const N = Math.max(all.length, 50), idf = w => Math.log(1 + N / (df.get(w) || 1));
  const vec = k => { const m = new Map(k.map(w => [w, idf(w)])); let n = 0; for (const v of m.values()) n += v * v; m.len = Math.sqrt(n) || 1; return m; };
  const cos = (a, b) => { let d = 0; for (const [w, v] of a) if (b.has(w)) d += v * b.get(w); return d / (a.len * b.len); };
  const stories = [], index = new Map(), urls = new Set();
  const add = (st, k) => { const v = vec(k), n = { st, v }; for (const w of k) { if (!index.has(w)) index.set(w, []); index.get(w).push(n); } };
  for (const s of seed) { const c = { ...s, a: [...s.a], g: [...s.g], d: [...s.d], b: s.b }; stories.push(c); urls.add(c.u); add(c, toks(c.t)); for (const a of c.a) { urls.add(a.u); add(c, toks(a.t)); } }
  let fresh = 0;
  for (const it of [...items].sort((a, b) => b.pub - a.pub)) {
    if (urls.has(it.url)) { const s = stories.find(s => s.u === it.url); if (s) absorb(s, it); continue; }
    urls.add(it.url);
    const v = vec(it._k), seen = new Set();
    let best = null, bs = 0;
    for (const w of it._k) if ((df.get(w) || 0) < N * 0.06 + 8) for (const n of index.get(w) || []) {
      if (seen.has(n)) continue; seen.add(n);
      if (Math.abs(n.st.p - it.pub) > windowMs) continue;
      let shared = 0; for (const x of v.keys()) if (n.v.has(x)) shared++;
      if (shared < 3 && shared < Math.min(v.size, n.v.size)) continue;
      const c = cos(v, n.v); if (c > bs) { bs = c; best = n.st; }
    }
    if (best && bs >= threshold) {
      // One outlet counts once, and so does one wire story reprinted by many papers.
      const head = norm(it.title).slice(0, 42);
      const dupe = [best, ...best.a].some(a => a.s === it.src || norm(a.t).slice(0, 42) === head);
      if (!dupe) best.a.push({ t: it.title, u: it.url, s: it.src, p: it.pub });
      // Prefer the version that carries a real summary as the lead.
      if (!dupe && !best.b.length && it.bul.length) { const l = best.a.pop(); best.a.push({ t: best.t, u: best.u, s: best.s, p: best.p }); Object.assign(best, { t: l.t, u: l.u, s: l.s, p: l.p, b: it.bul }); }
      absorb(best, it); add(best, it._k);
      continue;
    }
    const text = it.bul.join(" "), g = tagsFor(it.title, text, it.desk), r = placesFor(it.title, text);
    const st = { id: hash(it.url), t: it.title, u: it.url, s: it.src, p: it.pub, d: desksFor(it.desk, it.title, g, r), g, r, b: it.bul, i: it.img || "", a: [] };
    if (it.tag && !st.g.some(x => tagKey(x) === tagKey(it.tag))) st.g.push(it.tag);
    stories.push(st); add(st, it._k); fresh++;
  }
  for (const i of items) delete i._k;
  stories.fresh = fresh;
  return stories;
}
function absorb(s, it) {
  if (!s.i && it.img) s.i = it.img;
  if (!s.b.length && it.bul.length) s.b = it.bul;
  if (it.desk && !s.d.includes(it.desk) && s.d.length < 4) s.d.push(it.desk);
  if (it.tag && !s.g.some(x => tagKey(x) === tagKey(it.tag))) s.g.push(it.tag);
}
export const outlets = st => [...new Set([st.s, ...st.a.map(a => a.s)])];
export const latest = st => Math.max(st.p, ...st.a.map(a => a.p));
/* Ranking is coverage plus recency, nothing else. */
export function score(st, now = Date.now()) {
  const h = Math.max(0, now - latest(st)) / 36e5;
  return Math.log2(1 + outlets(st).length) * 5 - h / 5 + (st.b.length ? 1.2 : 0) + (st.i ? 0.5 : 0);
}
/* 1–5 from how many separate outlets carry the story */
export const impact = st => { const n = outlets(st).length; return n >= 8 ? 5 : n >= 5 ? 4 : n >= 3 ? 3 : n >= 2 ? 2 : 1; };
/* Names and phrases in the headlines right now that the dictionary doesn't know.
   Counted by separate outlets, so one busy feed can't create a trend by itself. */
const DULL = new Set("monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december opinion review new year ceo ai us uk eu tv i it's here's what's president report exclusive breaking watch week chief prime minister former company companies people today tomorrow christmas world global news season episode trailer series film movie part inc ltd corp north south east west million billion the".split(" "));
export function trendingTerms(stories, now = Date.now(), n = 14) {
  const m = new Map(), plain = new Set();
  for (const s of stories) for (const w of s.t.split(/\s+/).slice(1)) if (/^\p{Ll}+$/u.test(w)) plain.add(w);
  for (const s of stories) {
    if (now - latest(s) > 30 * 36e5) continue;
    for (const { t, s: src } of [s, ...s.a]) {
      const words = t.split(/\s+/), caps = words.filter(w => /^\p{Lu}/u.test(w)).length;
      if (caps / words.length > 0.6) continue; // Title Case headline: capitals carry no signal
      for (const x of t.replace(/['’]s\b/g, "").matchAll(/(?<=[\p{Ll}\d,:’'”"] )\p{Lu}[\p{L}\d-]{2,}(?: \p{Lu}[\p{L}\d-]{2,}){0,2}/gu)) {
        const k = x[0]; if (k.split(" ").every(w => DULL.has(w.toLowerCase()) || plain.has(w.toLowerCase())) || KEYS.has(tagKey(k)) || ENTITIES.some(e => e.re.test(k)) || PLACES.some(p => p.re.test(k) && p.code !== "CU")) continue;
        if (!m.has(k)) m.set(k, { o: new Set(), s: new Set() }); m.get(k).o.add(src); m.get(k).s.add(s.id);
      }
    }
  }
  return [...m].map(([t, v]) => ({ t, outlets: v.o.size, n: v.s.size })).filter(x => x.outlets >= 4).sort((a, b) => b.outlets - a.outlets)
    // "Cuba" and "Cuban", or "Claude" and "Claude Desktop", are one trend.
    .filter((x, i, l) => !l.slice(0, i).some(y => x.t.startsWith(y.t) || y.t.startsWith(x.t))).slice(0, n);
}
export const NOISE = /\b(horoscope|crossword|wordle|connections hints?|coupons?|promo codes?|sponsored|best deals?|deals? of the day|% off|gift guide|lottery|sudoku|quiz|should you buy|better buy|millionaire[- ]maker|price prediction|stocks? to buy|moneyist|obituary|binge-watch|how to watch|ways to watch)\b|^prediction:/i;
