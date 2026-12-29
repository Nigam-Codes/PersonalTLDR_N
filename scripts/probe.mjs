// temporary: which sources answer from a runner, and which allow browser (CORS) calls
const UA="Mozilla/5.0 (compatible; TLDRDashboard/1.0)";
const U={
bbc_world:"https://feeds.bbci.co.uk/news/world/rss.xml",bbc_biz:"https://feeds.bbci.co.uk/news/business/rss.xml",guardian_world:"https://www.theguardian.com/world/rss",npr:"https://feeds.npr.org/1004/rss.xml",aljazeera:"https://www.aljazeera.com/xml/rss/all.xml",dw:"https://rss.dw.com/rdf/rss-en-world",france24:"https://www.france24.com/en/rss",nyt_world:"https://rss.nytimes.com/services/xml/rss/nyt/World.xml",nyt_tech:"https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml",
fp:"https://foreignpolicy.com/feed/",diplomat:"https://thediplomat.com/feed/",wotr:"https://warontherocks.com/feed/",
tc:"https://techcrunch.com/feed/",tc_ai:"https://techcrunch.com/category/artificial-intelligence/feed/",tc_st:"https://techcrunch.com/category/startups/feed/",mittr:"https://www.technologyreview.com/feed/",verge:"https://www.theverge.com/rss/index.xml",verge_ai:"https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",ars:"https://feeds.arstechnica.com/arstechnica/index",ars_ai:"https://arstechnica.com/ai/feed/",ars_space:"https://arstechnica.com/space/feed/",vb:"https://venturebeat.com/category/ai/feed/",decoder:"https://the-decoder.com/feed/",ieee_robot:"https://spectrum.ieee.org/feeds/topic/robotics.rss",ieee:"https://spectrum.ieee.org/feeds/feed.rss",robotreport:"https://www.therobotreport.com/feed/",openai:"https://openai.com/news/rss.xml",googleai:"https://blog.google/technology/ai/rss/",hf:"https://huggingface.co/blog/feed.xml",nvidia:"https://blogs.nvidia.com/feed/",wired:"https://www.wired.com/feed/rss",register:"https://www.theregister.com/headlines.atom",
cnbc:"https://www.cnbc.com/id/100003114/device/rss/rss.html",cnbc_tech:"https://www.cnbc.com/id/19854910/device/rss/rss.html",cnbc_mkt:"https://www.cnbc.com/id/15839069/device/rss/rss.html",mw:"https://feeds.content.dowjones.io/public/rss/mw_topstories",wsj:"https://feeds.content.dowjones.io/public/rss/RSSMarketsMain",yahoofin:"https://finance.yahoo.com/news/rssindex",ft:"https://www.ft.com/rss/home",seekingalpha:"https://seekingalpha.com/market_currents.xml",
crunchbase:"https://news.crunchbase.com/feed/",sifted:"https://sifted.eu/feed",eustart:"https://www.eu-startups.com/feed/",
nature:"https://www.nature.com/nature.rss",scidaily:"https://www.sciencedaily.com/rss/all.xml",phys:"https://phys.org/rss-feed/",quanta:"https://www.quantamagazine.org/feed/",nasa:"https://www.nasa.gov/feed/",newsci:"https://www.newscientist.com/feed/home/",livesci:"https://www.livescience.com/feeds/all",
coindesk:"https://www.coindesk.com/arc/outboundfeeds/rss/",cointelegraph:"https://cointelegraph.com/rss",decrypt:"https://decrypt.co/feed",theblock:"https://www.theblock.co/rss.xml",
oilprice:"https://oilprice.com/rss/main",cleantech:"https://cleantechnica.com/feed/",electrek:"https://electrek.co/feed/",utilitydive:"https://www.utilitydive.com/feeds/news/",eia:"https://www.eia.gov/rss/todayinenergy.xml",wnn:"https://www.world-nuclear-news.org/rss",canary:"https://www.canarymedia.com/rss.rss",
spacenews:"https://spacenews.com/feed/",nsf:"https://www.nasaspaceflight.com/feed/",spacecom:"https://www.space.com/feeds/all",
dronedj:"https://dronedj.com/feed/",dronelife:"https://dronelife.com/feed/",breakdef:"https://breakingdefense.com/feed/",defnews:"https://www.defensenews.com/arc/outboundfeeds/rss/?outputType=xml",suas:"https://www.suasnews.com/feed/",twz:"https://www.twz.com/feed",
et_tech:"https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms",inc42:"https://inc42.com/feed/",yourstory:"https://yourstory.com/feed",hindu_tech:"https://www.thehindu.com/sci-tech/technology/feeder/default.rss",mint:"https://www.livemint.com/rss/technology",medianama:"https://www.medianama.com/feed/",
scmp_tech:"https://www.scmp.com/rss/36/feed",scmp_china:"https://www.scmp.com/rss/4/feed",technode:"https://technode.com/feed/",pandaily:"https://pandaily.com/feed/",
ann:"https://www.animenewsnetwork.com/news/rss.xml?ann-edition=us",ann2:"https://www.animenewsnetwork.com/all/rss.xml?ann-edition=us",cr:"https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss",mal:"https://myanimelist.net/rss/news.xml",animecorner:"https://animecorner.me/feed/",
semieng:"https://semiengineering.com/feed/",eetimes:"https://www.eetimes.com/feed/",toms:"https://www.tomshardware.com/feeds/all",sth:"https://www.servethehome.com/feed/",
gn_top:"https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",gn_q:"https://news.google.com/rss/search?q=nvidia+when:1d&hl=en-US&gl=US&ceid=US:en",bing:"https://www.bing.com/news/search?q=nvidia&format=rss",
hn:"https://hn.algolia.com/api/v1/search_by_date?query=nvidia&tags=story&hitsPerPage=5",hn_front:"https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=5",
guardian_api:"https://content.guardianapis.com/search?q=nvidia&order-by=newest&show-fields=trailText,thumbnail&api-key=test",
gdelt:"https://api.gdeltproject.org/api/v2/doc/doc?query=nvidia%20sourcelang:english&mode=artlist&format=json&maxrecords=10&timespan=1d&sort=datedesc",
sfn:"https://api.spaceflightnewsapi.net/v4/articles/?limit=3&search=starship",devto:"https://dev.to/api/articles?tag=ai&per_page=3",wiki:"https://en.wikipedia.org/api/rest_v1/feed/featured/2026/12/28",
cg:"https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana&sparkline=true",coinbase:"https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400",launches:"https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=3&mode=list",
yahoo:"https://query1.finance.yahoo.com/v8/finance/chart/NVDA?range=6mo&interval=1d",yahoo2:"https://query2.finance.yahoo.com/v8/finance/chart/CL=F?range=6mo&interval=1d",nasdaq:"https://api.nasdaq.com/api/quote/NVDA/info?assetclass=stocks",stooq:"https://stooq.com/q/d/l/?s=nvda.us&i=d",
allorigins:"https://api.allorigins.win/raw?url=https%3A%2F%2Ffeeds.bbci.co.uk%2Fnews%2Fworld%2Frss.xml",corsproxy:"https://corsproxy.io/?url=https%3A%2F%2Ffeeds.bbci.co.uk%2Fnews%2Fworld%2Frss.xml",
yt_bloom:"https://www.youtube.com/feeds/videos.xml?channel_id=UCIALMKvObZNtJ6AmdCLP7Lg",yt_cnbc:"https://www.youtube.com/feeds/videos.xml?channel_id=UCvJJ_dzjViJCoLf5uKUTwoA",yt_dw:"https://www.youtube.com/feeds/videos.xml?channel_id=UCknLrEdhRCp1aegoMqRaCZg",yt_aj:"https://www.youtube.com/feeds/videos.xml?channel_id=UCNye-wNBqNL5ZzHSJj3l8Bg",yt_bbc:"https://www.youtube.com/feeds/videos.xml?channel_id=UC16niRr50-MSBwiO3YDb3RA",yt_verge:"https://www.youtube.com/feeds/videos.xml?channel_id=UCddiUEpeqJcYeBxX1IVBKvQ",yt_nsf:"https://www.youtube.com/feeds/videos.xml?channel_id=UCSUu1lih2RifWkKtDOJdsBA",
};
const out={};
await Promise.all(Object.entries(U).map(async([k,u])=>{
  const t=Date.now();
  try{
    const r=await fetch(u,{headers:{"user-agent":UA,origin:"https://nigam-codes.github.io",accept:"*/*"},signal:AbortSignal.timeout(20000)});
    const b=await r.text();
    const items=(b.match(/<(item|entry)[\s>]/g)||[]).length;
    const dates=[...b.matchAll(/<(?:pubDate|updated|published|dc:date)>([^<]+)</g)].map(m=>+new Date(m[1])).filter(Boolean);
    out[k]={s:r.status,cors:r.headers.get("access-control-allow-origin"),n:items,img:/media:(content|thumbnail)|<enclosure/.test(b),newest:dates.length?new Date(Math.max(...dates)).toISOString().slice(0,16):null,ms:Date.now()-t,head:items?undefined:b.slice(0,260)};
  }catch(e){out[k]={err:String(e.cause?.code||e.name||e)};}
}));
(await import("node:fs")).writeFileSync("probe.json",JSON.stringify(out,null,0).replace(/\},"/g,'},\n"'));
