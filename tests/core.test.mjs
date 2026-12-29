import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, bullets, buildStories, matchesTag, outlets, trendingTerms } from "../assets/core.js";

const now = Date.now();
const item = (title, src, o = {}) => ({ title, url: `https://${src}.example/${encodeURIComponent(title)}`, src, pub: now - 1000, img: "", bul: [], desk: "", tag: "", ...o });
const story = t => ({ t, b: [], a: [], g: [] });

test("reads RSS and Atom, and rejects non-web links", () => {
  const rss = parseFeed(`<rss><item><title><![CDATA[A &amp; B]]></title><link>https://a.example/1</link><pubDate>Mon, 28 Dec 2026 10:00:00 GMT</pubDate><media:content url="https://a.example/i.jpg" width="800"/></item><item><title>Bad</title><link>javascript:alert(1)</link></item></rss>`);
  assert.equal(rss.length, 1); assert.equal(rss[0].title, "A & B"); assert.equal(rss[0].img, "https://a.example/i.jpg");
  assert.equal(parseFeed(`<feed><entry><title>X</title><link rel="alternate" href="https://b.example/2"/><updated>2026-12-28T10:00:00Z</updated></entry></feed>`)[0].url, "https://b.example/2");
});
test("abbreviations don't split a summary", () => {
  assert.deepEqual(bullets("The rocket rolled out on Monday, Dec. 28, 2026 ahead of a test. The U.S. Navy said it would send a ship on Friday."), ["The rocket rolled out on Monday, Dec. 28, 2026 ahead of a test.", "The U.S. Navy said it would send a ship on Friday."]);
});
test("any free-form tag matches whole words", () => {
  assert.ok(matchesTag(story("New robot dogs patrol the port"), "RobotDogs")); assert.ok(matchesTag(story("Zeppelins return"), "zeppelin"));
  assert.ok(!matchesTag(story("A catalogue of errors"), "cat")); assert.ok(!matchesTag(story("Anything"), "  # "));
});
test("one event from several outlets becomes one story", () => {
  const s = buildStories([item("Singapore charges Megaspeed over Nvidia chip exports", "one"), item("Megaspeed charged in Singapore over Nvidia chips", "two"), item("Studio announces new anime film for spring", "three")]);
  assert.equal(s.length, 2); assert.equal(Math.max(...s.map(x => outlets(x).length)), 2);
});
test("a reprinted wire story counts once", () => {
  const s = buildStories(["one", "two", "three"].map(n => item("Watchdog tells consumers not to share bank details with agents", n)));
  assert.equal(s.length, 1); assert.equal(outlets(s[0]).length, 1);
});
test("trends need several outlets", () => assert.deepEqual(trendingTerms(buildStories([item("People in the town of Fooville celebrate", "one")])), []));
