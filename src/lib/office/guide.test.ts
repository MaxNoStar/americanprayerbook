import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_INTRO, GUIDE_SECTIONS } from "../../data/guide.ts";

test("first-time guide explains the office, settings, rosary, articles, and privacy", () => {
  assert.match(GUIDE_INTRO.kicker ?? "", /Before you begin/);
  assert.match(GUIDE_INTRO.lead, /1928/);
  assert.match(GUIDE_INTRO.lead, /1662/);
  assert.match(GUIDE_INTRO.lead, /Reformed to Anglo-Catholic/);
  assert.match(GUIDE_INTRO.lead, /Homilies/);
  assert.match(GUIDE_INTRO.lead, /confessions/);
  const titles = GUIDE_SECTIONS.map((s) => s.title);
  assert.deepEqual(titles, [
    "The Daily Office",
    "The Reading",
    "What the settings do",
    "The Bible",
    "The Rosary",
    "The Articles of Religion",
    "On this device",
    "About this book",
  ]);
  const all = GUIDE_SECTIONS.flatMap((s) => s.body).join(" ");
  assert.match(all, /King James/);
  assert.match(all, /30-day/);
  assert.match(all, /Coverdale/);
  assert.match(all, /RSVP/);
  assert.match(all, /verse at a time/);
  assert.match(all, /progress bar/);
  assert.match(all, /without an internet connection/);
  assert.match(all, /Home Screen/);
  assert.match(all, /Safari/);
  assert.match(all, /Share/);
  assert.match(all, /Open as Web App/);
  assert.match(all, /Android/);
  assert.match(all, /Check for a new version/);
  assert.match(all, /Books of Homilies/);
  assert.match(all, /Article XXXV/);
  assert.match(all, /1687/);
  assert.match(all, /Anglican rosary/);
  assert.match(all, /Pre-Trent/);
  assert.doesNotMatch(all, /Pachomius/);
  assert.doesNotMatch(all, /shorter office/i);
  assert.doesNotMatch(all, /prayer for congress/i);
  assert.match(all, /Prayer lists/);
  assert.match(all, /bracketed words/);
  assert.match(all, /Trent/);
  assert.match(all, /Hymnal of 1916/);
  assert.match(all, /Salve Regina/);
  assert.match(all, /Fatima/);
  assert.match(all, /Saint Michael/);
  assert.match(all, /Augsburg/);
  assert.match(all, /Scots Confession/);
  assert.match(all, /Heidelberg/);
  assert.match(all, /Dort/);
  assert.match(all, /Westminster/);
  assert.match(all, /1871/);
  assert.match(all, /lessons appointed for today/);
  assert.match(all, /A Reading/);
  assert.match(all, /homily on the day’s Gospel/);
  assert.match(all, /eves of principal feasts/);
  assert.match(all, /no reading repeats/);
  assert.match(all, /Reading tradition/);
  assert.match(all, /Luther and Calvin/);
  assert.match(all, /1662 Book of Common Prayer/);
  assert.match(all, /Athanasian Creed/);
  assert.match(all, /Quicunque Vult/);
  assert.match(all, /thirteen feasts/);
  assert.match(all, /State prayers/);
  assert.match(all, /US civil/);
  assert.match(all, /Royal prayers/);
});

test("the guide says what is collected, whose book this is, and where the texts come from", () => {
  const body = (title: string) => GUIDE_SECTIONS.find((s) => s.title === title)!.body.join(" ");
  const device = body("On this device");
  assert.match(device, /Nothing is collected/);
  assert.match(device, /no analytics/);
  assert.match(device, /GitHub Pages, which hosts the site, logs visitors’ IP addresses/);
  assert.match(device, /printer icon/);
  assert.match(device, /white paper/);
  assert.match(device, /two-column/i);
  assert.match(device, /save as a PDF/i);
  const about = body("About this book");
  assert.match(about, /1928 and 1662 Books of Common Prayer/);
  assert.match(about, /Reformed to Anglo-Catholic/);
  assert.match(about, /not an official publication of any church or denomination/);
  assert.match(about, /as is, without warranty/);
  assert.match(about, /public domain in the United States/);
  const earlier = [GUIDE_INTRO.lead, ...GUIDE_SECTIONS.slice(0, -1).flatMap((s) => s.body)].join(
    " ",
  );
  assert.doesNotMatch(earlier, /public[\s-]domain/i);
  assert.equal(about.match(/public[\s-]domain/gi)?.length, 1);
  // No one church is named as the book's own.
  assert.doesNotMatch(about, /Episcopal|ECUSA|Anglican Church|ACNA/);
});
