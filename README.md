# TLDR Intelligence

A personal news terminal. It shows real headlines from hundreds of outlets, grouped by story and filtered by any tag you follow.

**Live page:** https://nigam-codes.github.io/PersonalTLDR_N/

There is no generated text. Summaries are the publishers' own sentences, stories are grouped by matching headline words, and ranking uses only how many outlets carry a story and how recent it is.

## How it stays current

1. **Collector.** `.github/workflows/update-news.yml` runs three times an hour. `scripts/fetch-news.mjs` reads about 95 publisher feeds, searches Google News for each tag in `config/tags.json` (including wars, materials science and mechanical design), and fetches market prices, rocket launches and news videos. The result replaces the single commit on the `news-data` branch.
2. **Page.** The page loads that snapshot, then asks the sources that allow it (New York Times, CNBC, Wired, DW, MarketWatch, WSJ, NASA, Hacker News, Spaceflight News, CoinGecko) directly. It checks again every 5 minutes and whenever you press refresh.

If nothing can be reached, the page says so. It never shows sample stories.

No API keys are needed. GitHub can start scheduled runs late, and it pauses schedules on public repositories after 60 days without activity. Turn it back on under **Actions → Update news**.

## Tags

Press **Add tag** or `t` and type anything: a company, person, place or phrase. The page matches it against every collected story and also searches Hacker News and Spaceflight News.

To have Google News searched for a tag on every run, add it to `config/tags.json`. Publisher feeds and stock symbols are in `config/sources.json`.

## Using it

| Key | Action |
| --- | --- |
| `/` or `Ctrl K` | Search |
| `t` | Add a tag |
| `j` `k` | Next or previous story |
| `Enter` | Open the selected story |
| `b` | Save the selected story |
| `r` | Get the latest now |

**Customize** changes the theme, the desks shown, and the order of the side panels. Tags, folders, watchlist and reading history are kept in your browser only.

## Development

```sh
node scripts/fetch-news.mjs      # refresh data/ (the fallback copy)
node --test
python3 -m http.server           # then open http://localhost:8000
```

There is no build step. `assets/core.js` is shared by the page and the collector. The map uses Natural Earth data (public domain). Fonts are Schibsted Grotesk and IBM Plex Mono (SIL Open Font License).
