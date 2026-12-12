import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_INTRO, GUIDE_SECTIONS } from "../../data/guide.ts";

test("first-time guide explains the office, settings, rosary, articles, and privacy", () => {
  assert.match(GUIDE_INTRO.kicker ?? "", /Before you begin/);
  assert.match(GUIDE_INTRO.lead, /1928/);
  assert.match(GUIDE_INTRO.lead, /Homilies/);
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
  assert.match(all, /thirty-day/i);
  assert.match(all, /Coverdale/);
  assert.match(all, /RSVP/);
  assert.match(all, /skip a verse/);
  assert.match(all, /bar may be dragged/);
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
  assert.match(all, /Shorter office/);
  assert.match(all, /The shorter office omits it/);
  assert.match(all, /Confession and Absolution are omitted on all days, including fast-day mornings/);
  assert.match(all, /abridgments of this book/);
  assert.doesNotMatch(all, /fast-day morning the Confession is kept/);
  assert.match(all, /Prayer lists/);
  assert.match(all, /in place of the words in brackets/);
  assert.match(all, /Trent/);
  assert.match(all, /Hymnal of 1916/);
  assert.match(all, /before Benedictus/);
  assert.match(all, /Salve Regina/);
  assert.match(all, /Fatima/);
  assert.match(all, /Saint Michael/);
  assert.match(all, /Collect of the Day/);
  assert.match(all, /not said again/);
  assert.match(all, /lessons and psalms appointed for the feast/);
  assert.match(all, /Augsburg/);
  assert.match(all, /Scots Confession/);
  assert.match(all, /Heidelberg/);
  assert.match(all, /Dort/);
  assert.match(all, /Westminster/);
  assert.match(all, /1871/);
  assert.match(all, /lessons appointed for the day/);
  assert.match(GUIDE_INTRO.lead, /confessions/);
  assert.match(all, /A Reading may be left off/);
  assert.match(all, /after the Creed at Morning Prayer, at Evening Prayer, or at both/);
  assert.match(all, /homily on the Gospel of the day/);
  assert.match(all, /Reading tradition/);
  assert.match(all, /Luther or Calvin/);
});

test("the guide says what is collected, whose book this is, and where the texts come from", () => {
  const body = (title: string) => GUIDE_SECTIONS.find((s) => s.title === title)!.body.join(" ");
  const device = body("On this device");
  assert.match(device, /Nothing is collected/);
  assert.match(device, /no analytics/);
  assert.match(device, /GitHub, which hosts the site, logs visitors’ IP addresses/);
  const about = body("About this book");
  assert.match(about, /not an official publication of any church or denomination/);
  assert.match(about, /as is, without warranty/);
  assert.match(about, /public domain in the United States/);
  assert.match(about, /Schaff/);
  assert.match(about, /published before 1931/);
  // No one church is named as the book's own.
  assert.doesNotMatch(about, /Episcopal|ECUSA|Anglican Church|ACNA/);
});
