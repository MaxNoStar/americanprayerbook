import type { OfficeLessons } from "@/lib/office/types";

type Proper = { mp: OfficeLessons; ep: OfficeLessons };

function o(ps: string[], first: string, second: string): OfficeLessons {
  return { psalms: ps, first, second };
}

/** Original 1662 Table of Proper Lessons (1662 BCP: International Edition). Empty second = keep the daily NT. */
export const PROPERS_1662: Record<string, Proper> = {
  "advent-1": { mp: o([], "Isaiah 1", ""), ep: o([], "Isaiah 2", "") },
  "advent-2": { mp: o([], "Isaiah 5", ""), ep: o([], "Isaiah 24", "") },
  "advent-3": { mp: o([], "Isaiah 25", ""), ep: o([], "Isaiah 26", "") },
  "advent-4": { mp: o([], "Isaiah 30", ""), ep: o([], "Isaiah 32", "") },
  christmas: {
    mp: o(["Ps 19", "Ps 45", "Ps 85"], "Isaiah 9:1-7", "Luke 2:1-14"),
    ep: o(["Ps 89", "Ps 110", "Ps 132"], "Isaiah 7:10-16", "Titus 3:4-8"),
  },
  "christmas-1": { mp: o([], "Isaiah 37", ""), ep: o([], "Isaiah 38", "") },
  "christmas-2": { mp: o([], "Isaiah 41", ""), ep: o([], "Isaiah 43", "") },
  circumcision: {
    mp: o([], "Genesis 17", "Romans 2"),
    ep: o([], "Deuteronomy 10:12-22", "Colossians 2"),
  },
  epiphany: {
    mp: o([], "Isaiah 60", "Luke 3:1-22"),
    ep: o([], "Isaiah 49", "John 2:1-11"),
  },
  "epiphany-1": { mp: o([], "Isaiah 44", ""), ep: o([], "Isaiah 46", "") },
  "epiphany-2": { mp: o([], "Isaiah 51", ""), ep: o([], "Isaiah 53", "") },
  "epiphany-3": { mp: o([], "Isaiah 55", ""), ep: o([], "Isaiah 56", "") },
  "epiphany-4": { mp: o([], "Isaiah 57", ""), ep: o([], "Isaiah 58", "") },
  "epiphany-5": { mp: o([], "Isaiah 59", ""), ep: o([], "Isaiah 64", "") },
  "epiphany-6": { mp: o([], "Isaiah 65", ""), ep: o([], "Isaiah 66", "") },
  septuagesima: { mp: o([], "Genesis 1", ""), ep: o([], "Genesis 2", "") },
  sexagesima: { mp: o([], "Genesis 3", ""), ep: o([], "Genesis 6", "") },
  quinquagesima: { mp: o([], "Genesis 9:1-19", ""), ep: o([], "Genesis 12", "") },
  "ash-wednesday": {
    mp: o(["Ps 6", "Ps 32", "Ps 38"], "", ""),
    ep: o(["Ps 102", "Ps 130", "Ps 143"], "", ""),
  },
  "lent-1": { mp: o([], "Genesis 19:1-29", ""), ep: o([], "Genesis 22", "") },
  "lent-2": { mp: o([], "Genesis 27", ""), ep: o([], "Genesis 34", "") },
  "lent-3": { mp: o([], "Genesis 39", ""), ep: o([], "Genesis 42", "") },
  "lent-4": { mp: o([], "Genesis 43", ""), ep: o([], "Genesis 45", "") },
  "lent-5": { mp: o([], "Exodus 3", ""), ep: o([], "Exodus 5", "") },
  "palm-sunday": {
    mp: o([], "Exodus 9", "Matthew 26"),
    ep: o([], "Exodus 10", "Hebrews 5:1-10"),
  },
  "holy-wednesday": { mp: o([], "Hosea 13", "John 11:45-57"), ep: o([], "Hosea 14", "") },
  "maundy-thursday": { mp: o([], "Daniel 9", "John 13"), ep: o([], "Jeremiah 31", "") },
  "good-friday": {
    mp: o(["Ps 22", "Ps 40", "Ps 54"], "Genesis 22:1-19", "John 18"),
    ep: o(["Ps 69", "Ps 88"], "Isaiah 53", "1 Peter 2"),
  },
  "easter-even": {
    mp: o([], "Zechariah 9", "Luke 23:50-56"),
    ep: o([], "Exodus 13", "Hebrews 4"),
  },
  easter: {
    mp: o(["Ps 2", "Ps 57", "Ps 111"], "Exodus 12", "Romans 6"),
    ep: o(["Ps 113", "Ps 114", "Ps 118"], "Exodus 14", "Acts 2:22-47"),
  },
  "easter-monday": {
    mp: o([], "Exodus 16", "Matthew 28"),
    ep: o([], "Exodus 17", "Acts 3"),
  },
  "easter-tuesday": {
    mp: o([], "Exodus 20", "Luke 24:1-12"),
    ep: o([], "Exodus 32", "1 Corinthians 15"),
  },
  "easter-1": { mp: o([], "Numbers 16", ""), ep: o([], "Numbers 22", "") },
  "easter-2": { mp: o([], "Numbers 23-24", ""), ep: o([], "Numbers 25", "") },
  "easter-3": { mp: o([], "Deuteronomy 4", ""), ep: o([], "Deuteronomy 5", "") },
  "easter-4": { mp: o([], "Deuteronomy 6", ""), ep: o([], "Deuteronomy 7", "") },
  "easter-5": { mp: o([], "Deuteronomy 8", ""), ep: o([], "Deuteronomy 9", "") },
  ascension: {
    mp: o(["Ps 8", "Ps 15", "Ps 21"], "Deuteronomy 10", "Luke 24:44-53"),
    ep: o(["Ps 24", "Ps 47", "Ps 108"], "2 Kings 2", "Ephesians 4:1-16"),
  },
  "ascension-sunday": { mp: o([], "Deuteronomy 12", ""), ep: o([], "Deuteronomy 13", "") },
  whitsunday: {
    mp: o(["Ps 48", "Ps 68"], "Deuteronomy 16:1-17", "Acts 10:34-48"),
    ep: o(["Ps 104", "Ps 145"], "Isaiah 11", "Acts 19:1-20"),
  },
  "whit-monday": {
    mp: o([], "Genesis 11:1-9", "1 Corinthians 12"),
    ep: o([], "Numbers 11:16-29", "1 Corinthians 14:1-25"),
  },
  "whit-tuesday": {
    mp: o([], "1 Samuel 19:18-24", "1 Thessalonians 5:12-23"),
    ep: o([], "Deuteronomy 30", "1 John 4:1-13"),
  },
  trinity: {
    mp: o([], "Genesis 1", "Matthew 3"),
    ep: o([], "Genesis 18", "1 John 5"),
  },
  "trinity-1": { mp: o([], "Joshua 10", ""), ep: o([], "Joshua 23", "") },
  "trinity-2": { mp: o([], "Judges 4", ""), ep: o([], "Judges 5", "") },
  "trinity-3": { mp: o([], "1 Samuel 2", ""), ep: o([], "1 Samuel 3", "") },
  "trinity-4": { mp: o([], "1 Samuel 12", ""), ep: o([], "1 Samuel 13", "") },
  "trinity-5": { mp: o([], "1 Samuel 15", ""), ep: o([], "1 Samuel 17", "") },
  "trinity-6": { mp: o([], "2 Samuel 12", ""), ep: o([], "2 Samuel 19", "") },
  "trinity-7": { mp: o([], "2 Samuel 21", ""), ep: o([], "2 Samuel 24", "") },
  "trinity-8": { mp: o([], "1 Kings 13", ""), ep: o([], "1 Kings 17", "") },
  "trinity-9": { mp: o([], "1 Kings 18", ""), ep: o([], "1 Kings 19", "") },
  "trinity-10": { mp: o([], "1 Kings 21", ""), ep: o([], "1 Kings 22", "") },
  "trinity-11": { mp: o([], "2 Kings 5", ""), ep: o([], "2 Kings 9", "") },
  "trinity-12": { mp: o([], "2 Kings 10", ""), ep: o([], "2 Kings 18", "") },
  "trinity-13": { mp: o([], "2 Kings 19", ""), ep: o([], "2 Kings 23", "") },
  "trinity-14": { mp: o([], "Jeremiah 5", ""), ep: o([], "Jeremiah 22", "") },
  "trinity-15": { mp: o([], "Jeremiah 35", ""), ep: o([], "Jeremiah 36", "") },
  "trinity-16": { mp: o([], "Ezekiel 2", ""), ep: o([], "Ezekiel 13", "") },
  "trinity-17": { mp: o([], "Ezekiel 14", ""), ep: o([], "Ezekiel 18", "") },
  "trinity-18": { mp: o([], "Ezekiel 20", ""), ep: o([], "Ezekiel 24", "") },
  "trinity-19": { mp: o([], "Daniel 3", ""), ep: o([], "Daniel 6", "") },
  "trinity-20": { mp: o([], "Joel 2", ""), ep: o([], "Micah 6", "") },
  "trinity-21": { mp: o([], "Habakkuk 2", ""), ep: o([], "Proverbs 1", "") },
  "trinity-22": { mp: o([], "Proverbs 2", ""), ep: o([], "Proverbs 3", "") },
  "trinity-23": { mp: o([], "Proverbs 11", ""), ep: o([], "Proverbs 12", "") },
  "trinity-24": { mp: o([], "Proverbs 13", ""), ep: o([], "Proverbs 14", "") },
  "trinity-25": { mp: o([], "Proverbs 15", ""), ep: o([], "Proverbs 16", "") },
  "trinity-26": { mp: o([], "Proverbs 17", ""), ep: o([], "Proverbs 19", "") },
  "next-before-advent": { mp: o([], "Proverbs 15", ""), ep: o([], "Proverbs 16", "") },
  stephen: {
    mp: o([], "Proverbs 28", "Acts 6:8-7:29"),
    ep: o([], "Ecclesiastes 4", "Acts 7:30-54"),
  },
  john: { mp: o([], "Ecclesiastes 5", "Revelation 1"), ep: o([], "Ecclesiastes 6", "Revelation 22") },
  innocents: { mp: o([], "Jeremiah 31:1-17", ""), ep: o([], "Wisdom 1", "") },
  paul: { mp: o([], "Wisdom 5", "Acts 22:1-21"), ep: o([], "Wisdom 6", "Acts 26") },
  purification: { mp: o([], "Wisdom 9", ""), ep: o([], "Wisdom 12", "") },
  matthias: { mp: o([], "Wisdom 19", ""), ep: o([], "Ecclesiasticus 1", "") },
  annunciation: { mp: o([], "Ecclesiasticus 2", ""), ep: o([], "Ecclesiasticus 3", "") },
  mark: { mp: o([], "Ecclesiasticus 4", ""), ep: o([], "Ecclesiasticus 5", "") },
  "philip-james": {
    mp: o([], "Ecclesiasticus 7", "John 1:43-51"),
    ep: o([], "Ecclesiasticus 9", ""),
  },
  barnabas: {
    mp: o([], "Ecclesiasticus 10", "Acts 14"),
    ep: o([], "Ecclesiasticus 12", "Acts 15:1-35"),
  },
  baptist: { mp: o([], "Malachi 3", "Matthew 3"), ep: o([], "Malachi 4", "Matthew 14:1-12") },
  peter: { mp: o([], "Ecclesiasticus 15", "Acts 3"), ep: o([], "Ecclesiasticus 19", "Acts 4") },
  james: { mp: o([], "Ecclesiasticus 21", ""), ep: o([], "Ecclesiasticus 22", "") },
  transfiguration: { mp: o([], "Exodus 24:12-18", ""), ep: o([], "Exodus 34:29-35", "") },
  bartholomew: { mp: o([], "Ecclesiasticus 24", ""), ep: o([], "Ecclesiasticus 29", "") },
  matthew: { mp: o([], "Ecclesiasticus 35", ""), ep: o([], "Ecclesiasticus 38", "") },
  michael: {
    mp: o([], "Genesis 32", "Acts 12:1-19"),
    ep: o([], "Daniel 10:5-21", "Jude 1:6-15"),
  },
  luke: { mp: o([], "Ecclesiasticus 51", ""), ep: o([], "Job 1", "") },
  "simon-jude": { mp: o([], "Job 24-25", ""), ep: o([], "Job 42", "") },
  "all-saints": {
    mp: o([], "Wisdom 3:1-9", "Hebrews 11:33-12:6"),
    ep: o([], "Wisdom 5:1-16", "Revelation 19:1-16"),
  },
  andrew: { mp: o([], "Proverbs 20", ""), ep: o([], "Proverbs 21", "") },
  thomas: { mp: o([], "Proverbs 23", ""), ep: o([], "Proverbs 24", "") },
};

/**
 * The weekdays the 1662 Table of Proper Lessons names, besides Ash Wednesday, Good Friday
 * and Ascension Day. They have Lessons of their own in 1662 and no proper Psalms. By their
 * Collects, so that the rest of Easter and Whitsun Weeks, which say the Sunday's Collect,
 * keep the daily table.
 */
export const PROPER_WEEKDAYS_1662: ReadonlySet<string> = new Set([
  "holy-wednesday",
  "maundy-thursday",
  "easter-even",
  "easter-monday",
  "easter-tuesday",
  "whit-monday",
  "whit-tuesday",
]);
