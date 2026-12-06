export type GuideSection = {
  kicker?: string;
  title: string;
  body: string[];
};

export const GUIDE_INTRO = {
  kicker: "First time here",
  title: "A companion to the Prayer Book",
  lead: "This book is for praying Morning and Evening Prayer according to the 1928 American Book of Common Prayer. Everything you need is on this device: the office, the Holy Bible, a rosary, the Hymnal of 1916, the Articles of Religion, the Books of Homilies, other confessions of the Reformation, and readings from the Fathers, the Reformers and the English divines.",
};

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    title: "The Daily Office",
    body: [
      "The Office tab is Morning Prayer and Evening Prayer. Choose the office at the top; today’s date is already set. The arrows turn the day, so you may pray yesterday’s or tomorrow’s office if you need to catch up.",
      "An office that is open is never changed while it is being read, even when midnight passes. It moves on to the office of the hour only when you choose the Office tab again, or come back to the book after an hour or more away. Until three in the morning the book opens on the evening’s office, so that Evening Prayer said late is not taken for the next morning’s.",
      "On a feast of a saint who has a collect in the 1928 book, that collect is the Collect of the Day. It is not said again afterwards. The lessons and psalms appointed for the feast are read that day. The common collect, with a blank for a saint’s name, is used only when a saint is remembered and the day is not already that feast.",
      "Hymns, turned on, are read from The Hymnal of 1916: one before Benedictus at Morning Prayer, and one before Magnificat at Evening Prayer. A red-letter day has hymns for that feast, and the days of the Blessed Virgin and of the archangels have hymns of their own. A memorial, whose common collect follows the Collect of the Day, keeps the hymns of the season, as every other day does: in Lent they are lenten, and on an ordinary weekday they are hymns for the morning and the evening. The evening’s hymn is never the one read that morning.",
    ],
  },
  {
    title: "The Reading",
    body: [
      "If you turn it on, a Reading follows the Creed, as the second reading follows the psalms and the Scripture in the Office of Readings: a passage from a Father of the Church, a Reformer such as Luther or Calvin, or an English divine such as Andrewes, Latimer, Keble or Wesley. It stands where the Communion office has its sermon, or one of the Homilies.",
      "On Sundays and holy days it is a homily on the Gospel of the day, read at Morning Prayer, or at Evening Prayer if only the evening has a Reading. On other days it is a commentary on one of the psalms appointed, by Augustine, Calvin, George Horne, or J. M. Neale and R. F. Littledale. The shorter office has it too.",
      "Each Reading has RSVP. Under Articles, beside the Homilies, the Readings are listed, by day and by psalm.",
    ],
  },
  {
    title: "What the settings do",
    body: [
      "The gear opens the settings. They stay on this device only.",
      "Bible — the King James Version, or the World English Bible. Both include the Apocrypha.",
      "Daily lessons — the 1928 Christian-year lectionary, Cranmer’s original 1662 table, or the 1871 revised tables printed in later 1662 books. The last two run by the civil year.",
      "Psalm cycle — which psalms are appointed: the thirty-day Psalter printed in the Prayer Book, or the 1928 lectionary tables.",
      "Psalm text — the Coverdale Psalter as printed in 1928, or the psalms from the Bible you have selected.",
      "Sundays & holy days — 1928 or 1662 propers for red-letter days. You may keep or omit the proper psalms.",
      "Devotional kalendar — an optional year of Eastern, Western, and old English saints, with the English Reformation martyrs. Turned on, the saint is named under the date, and the common collect follows the Collect of the Day. A red-letter feast is not replaced.",
      "A Reading — off, or after the Creed at Morning Prayer, Evening Prayer, or both.",
      "Marian anthems — turned on, the anthem of the season is said after the third collect: Alma Redemptoris Mater until the Purification, Ave Regina caelorum until Wednesday in Holy Week, Regina caeli from Easter to the Saturday after Pentecost, and Salve Regina from Trinity Sunday to Advent. None is said in the Triduum.",
      "Office text — show or hide the rubrics (the italic directions), include the long exhortation before Confession, and choose the type size.",
      "Lay reader — for saying the office without a priest. The Collect “Grant, we beseech thee, merciful Lord” takes the place of the Absolution, and “O Lord, hear our prayer. And let our cry come unto thee.” takes the place of “The Lord be with you. And with thy spirit.”",
      "Shorter office — Morning and Evening Prayer cut as the 1928 rubrics themselves allow, with nothing added: the Sentence, the Lord’s Prayer, the Venite in the morning without its antiphon, one psalm, the two lessons with a canticle after the first (and the second canticle in the evening), the Creed, the suffrages, the Collect of the Day, and the Grace. Before the Grace you may keep a time of reflection, and add the Prayer for all Conditions of Men and the General Thanksgiving. On a fast-day morning the Confession is kept, with the short bidding. Your choice of Bible and psalm text still applies.",
      "Prayer lists — the names and intentions you add are said in the Prayer for all Conditions of Men and the General Thanksgiving, in place of the words in brackets: “especially Anna and John”, or “particularly for the harvest”. The rest of each prayer stays as printed in 1928. The lists stay on this device.",
      "RSVP reading — one word at a time. Choose 200 to 500 words a minute, and parchment, night, or lamplight.",
    ],
  },
  {
    title: "The Bible",
    body: [
      "The Bible tab opens on the lessons appointed for the day: morning and evening, first and second, from whichever table you have chosen. Each reading has RSVP. Browse any book and chapter if you would rather read straight through.",
      "The translation you pick here is the same one used for the lessons at Morning and Evening Prayer.",
      "RSVP opens a word-by-word reader for the chapter, or for a lesson or psalm in the Office. Tap the word to play or pause. Drag the bar to move through the reading, or skip a verse at a time.",
    ],
  },
  {
    title: "The Rosary",
    body: [
      "The Anglican rosary is the usual form here: thirty-three beads, the Trisagion on the cruciforms and the Jesus Prayer on the weeks.",
      "The Pre-Trent rosary uses the older Hail Mary, ending at the Holy Name, and Joyful, Sorrowful, Glorious, and Luminous mysteries. The Glorious mysteries keep the Communion of Saints and the New Heaven and the New Earth in the last two decades.",
      "The Rosary of Trent uses the full Hail Mary. The Glorious mysteries close with the Assumption and the Coronation, and the Luminous mysteries may be said as well. The Fatima prayer follows the Glory be of each decade. Hail, holy Queen follows the decades, and the prayer to Saint Michael is said before the Sign of the Cross. You may reset or jump to a mystery as you pray.",
    ],
  },
  {
    title: "The Articles of Religion",
    body: [
      "The Thirty-nine Articles as printed in the 1928 book. Article XXI is omitted, as in the American Prayer Book, with the historic note.",
      "The same tab holds the two Books of Homilies appointed in Article XXXV: twelve sermons from the time of Edward the Sixth, and twenty-one from the reign of Elizabeth, in the historic 1687 English. Jump to a part of a long homily, and use RSVP on that part, one word at a time.",
      "Beside them are other Reformation confessions: the Augsburg Confession, the Scots Confession, the Heidelberg Catechism, the Canons of Dort, and both Westminster standards—the Confession of Faith and the Shorter Catechism.",
    ],
  },
  {
    title: "On this device",
    body: [
      "After the office has loaded once, the Prayer Book and the Bible remain here and may be prayed without an internet connection.",
      "Nothing is collected here. There is no account, no advertising and no analytics, and your settings stay in this browser. GitHub, which hosts the site, logs visitors’ IP addresses for security, as its privacy statement explains.",
      "You may pin this book to the Home Screen, so it opens as its own app with the parchment cross.",
      "On an iPhone or iPad, open this page in Safari (not inside another app). Tap the Share button — the square with the arrow pointing up — then Add to Home Screen. Leave Open as Web App turned on, and tap Add. If an older icon is already there, delete it first, then add it again so the cross appears.",
      "On Android, open this page in Chrome, tap the menu, and choose Add to Home screen or Install app.",
      "When the book is updated, there is no need to add it again: open Settings and tap Check for a new version. Your settings and saved texts are kept.",
    ],
  },
  {
    title: "About this book",
    body: [
      "This is an independent book of devotion, not an official publication of any church or denomination. It is offered freely and as is, without warranty of any kind.",
      "The prayers, scriptures and confessions here are in the public domain in the United States: the Book of Common Prayer of 1928 and its Coverdale Psalter, the lectionary tables, the King James Version and the World English Bible, the Hymnal of 1916, the Books of Homilies, and the confessions of the Reformation, among them the Augsburg Confession in the Triglotta of 1921 and the Heidelberg Catechism in Philip Schaff’s English of 1877.",
      "So are the Readings, each from a translation or an edition published before 1931: the Fathers in the Nicene and Post-Nicene Fathers edited by Philip Schaff, and in D. G. Hubert’s Sundays and Festivals with the Fathers of the Church (1901); Calvin in the translations of the Calvin Translation Society; Luther’s Church Postil in John Nicholas Lenker’s edition; Andrewes in the Library of Anglo-Catholic Theology; and the sermons of Latimer, Keble, Newman and Wesley, and the commentaries of Horne, Neale and Littledale, in nineteenth-century and early twentieth-century printings. The texts were transcribed from the Christian Classics Ethereal Library and the Internet Archive, without their notes.",
    ],
  },
];
