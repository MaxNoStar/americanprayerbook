export type GuideSection = {
  kicker?: string;
  title: string;
  body: string[];
};

export const GUIDE_INTRO = {
  kicker: "Before you begin",
  title: "A companion to the Prayer Book",
  lead: "This book is for the saying of Morning and Evening Prayer according to the American Book of Common Prayer of 1928. It keeps everything on this device: the office itself, the Holy Bible, a rosary, the Hymnal of 1916, the Articles of Religion, the Books of Homilies, other confessions of the Reformation, and readings from the Fathers, the Reformers and the English divines.",
};

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    title: "The Daily Office",
    body: [
      "The Office tab holds Morning Prayer and Evening Prayer, and opens on the office of the present hour. The other office may be chosen at the top of the page, and the arrows turn the day back or forward, for an office that was missed or one to be read ahead.",
      "An office that is open is never changed while it is being read, even when midnight passes. It moves on to the office of the hour only when you choose the Office tab again, or come back to the book after an hour or more away. Until three in the morning the book opens on the evening’s office, so that Evening Prayer said late is not taken for the next morning’s.",
      "On the feast of a saint for whom the 1928 book provides a collect, that collect is the Collect of the Day and is not said again after it, and the lessons and psalms appointed for the feast are read. A saint of the devotional kalendar is remembered with a collect of the saint’s own, where an older book has left one, and otherwise with the common collect, which has a blank for the saint’s name. On an ordinary weekday the saint’s own collect is said first, in the place of the Collect of the Day; in Advent, Lent and the octaves, the collect of the week and the collect of the season follow it, as they do after a weekday red-letter feast. When a red-letter feast falls on an Ember Day, the Ember collect follows the feast’s collect in place of the week’s, followed by any seasonal collect. On a Sunday or a red-letter day, on a weekday that has a collect of its own, and at Evening Prayer on the eve of a Sunday or a feast, the saint’s collect is said after the Collects of the day. A feast of the Blessed Virgin that falls on a Sunday is the one exception: her collect is said first, and the Sunday’s follows it.",
      "When hymns are turned on, they are taken from the Hymnal of 1916: one before Benedictus at Morning Prayer, and one before Magnificat at Evening Prayer. A red-letter day has hymns for its feast. When a saint’s own collect is said first, the hymn is chosen for the saint, from those for martyrs, for pastors and teachers, for virgins and holy women, for the Blessed Virgin, for the angels, and the like; such a hymn with an Alleluia in it is passed over from Septuagesima until Easter. When the saint’s collect follows the Collects of the day, the hymn is the day’s or the season’s. A saint remembered with the common collect keeps the hymns of the season, except on the days of the Blessed Virgin and of the archangels, which have hymns of their own. Every other day keeps the hymns of the season, so that they are lenten in Lent, and on an ordinary weekday are hymns for the morning and the evening. The evening’s hymn is never the one read that morning.",
    ],
  },
  {
    title: "The Reading",
    body: [
      "When it is turned on, a Reading follows the Creed, much as the second reading follows the psalms and the Scripture in the Office of Readings. It is a passage from a Father of the Church, from a Reformer such as Luther or Calvin, or from an English divine such as Andrewes, Latimer, Keble, Newman, Pusey or Wesley, and it stands where the Communion office has its sermon, or one of the Homilies.",
      "On Sundays and holy days the Reading is a homily on the Gospel of the day, read at Morning Prayer, or at Evening Prayer when only the evening has a Reading. Under Reading tradition in Settings, Traditional keeps the Fathers with the Reformers and the classic High Church divines on those days and keeps Calvin among the weekday psalm commentaries, while Anglo-Catholic keeps the Fathers with the Caroline and Oxford divines and replaces Calvin’s weekday psalm commentaries with the Fathers and High Church divines while sharing the rest. The shorter office omits it.",
      "Each Reading may also be read one word at a time, with RSVP. The whole collection is listed under Articles, beside the Homilies, by day and by psalm.",
    ],
  },
  {
    title: "What the settings do",
    body: [
      "The settings are opened from the gear, and they are kept on this device alone.",
      "At the top, under 1928 office defaults, are two buttons, Lectionary psalter and 30-day psalter. Either one sets the American lessons, the Coverdale Psalter, the 1928 propers with proper psalms and the full office, and turns off the devotional kalendar, the hymns, the Marian anthems and the Reading. The Bible, the Creed, the Litany, the exhortation, the rubrics, the lay reader and the prayer lists are left as they were.",
      "The Bible setting chooses between the King James Version and the World English Bible, both of which include the Apocrypha.",
      "Daily lessons sets the table from which the lessons are read: the American lectionary of the Christian year, Cranmer’s original table of 1662, or the revised tables of 1871 printed in later 1662 books. The last two follow the civil year.",
      "Psalm cycle decides which psalms are appointed, either by the thirty-day Psalter printed in the Prayer Book or by the American lectionary tables.",
      "Psalm text gives the psalms in the Coverdale Psalter as printed in 1928, or in the translation of the Bible that has been chosen.",
      "Sundays & holy days chooses the 1928 or the 1662 propers for red-letter days, and whether their proper psalms are kept or omitted.",
      "Devotional kalendar adds, for those who wish it, a year of saints of the East and the West and of the old English kalendar, with the martyrs of the English Reformation. When it is on, the saint is named beneath the date, and the saint’s own collect, or the common collect, is said with the Collects of the day. It never displaces a red-letter feast.",
      "A Reading may be left off, or placed after the Creed at Morning Prayer, at Evening Prayer, or at both. When it is on, Reading tradition chooses between Traditional and Anglo-Catholic homilies on Sundays and holy days, and under Anglo-Catholic replaces Calvin’s weekday psalm commentaries with the Fathers and High Church divines.",
      "Marian anthems adds the anthem of the season after the third collect: Alma Redemptoris Mater until the Purification, Ave Regina caelorum until Wednesday in Holy Week, Regina caeli from Easter to the Saturday after Pentecost, and Salve Regina from Trinity Sunday to Advent. None is said in the Triduum.",
      "Office text shows or hides the rubrics, the directions printed in italic; includes or leaves out the long exhortation before the Confession; and sets the size of the type.",
      "Lay reader is for saying the office where no priest is present. The Collect “Grant, we beseech thee, merciful Lord” is said in place of the Absolution, and “O Lord, hear our prayer. And let our cry come unto thee.” in place of “The Lord be with you. And with thy spirit.”",
      "Shorter office gives a briefer daily form drawn from the 1928 office: the Sentence, the opening versicles, the Venite in the morning without its antiphon, one psalm, one lesson (the first in the morning and the second in the evening, with a choice of either in the office itself) followed by one short canticle, the Creed, the Lord’s Prayer, two suffrages, the Collect of the Day with the Collect for Grace or for Aid against Perils, and the Grace. The Confession and Absolution are omitted on all days, including fast-day mornings, as are the Reading, the devotional kalendar’s collect, the hymns and the Marian anthem. Passing to the opening versicles, one psalm, one lesson and canticle at Evening Prayer and ending before the closing prayers are allowed by the 1928 rubrics; omitting the fast-day Confession and one lesson at Morning Prayer, omitting the Collect for Peace and using two suffrages at Evening Prayer are abridgments of this book. By default the office ends with the Grace; Before the Grace may add a time of reflection, or reflection with the Prayer for all Conditions of Men and the General Thanksgiving. The chosen Bible and psalm text are used here as well.",
      "Prayer lists hold names and intentions, which are said in the Prayer for all Conditions of Men and the General Thanksgiving in place of the words in brackets, as “especially Anna and John” or “particularly for the harvest”. The rest of each prayer stands as printed in 1928, and the lists are kept on this device.",
      "RSVP reading shows a passage one word at a time, at any pace from 200 to 500 words a minute, in parchment, night or lamplight colors.",
      "Rosary chooses between three-dimensional beads that move and may be handled on screen and the classic flat layout. With three-dimensional beads, Settings also chooses the bead color, the bead finish (marble, solid, wood or pearl) and the metal of the cross and chain (silver or brass).",
    ],
  },
  {
    title: "The Bible",
    body: [
      "The Bible tab opens on the lessons appointed for the day, morning and evening, first and second, from whichever table has been chosen, and each may be read one word at a time with RSVP. Any book and chapter may also be opened, for reading straight through.",
      "The translation chosen here is also the one used for the lessons at Morning and Evening Prayer.",
      "RSVP opens a reader that shows the chapter, or a lesson or psalm in the Office, one word at a time. A tap on the word plays or pauses it. The bar may be dragged to move through the reading, and there are buttons to skip a verse at a time.",
    ],
  },
  {
    title: "The Rosary",
    body: [
      "The usual form here is the Anglican rosary, of thirty-three beads, with the Trisagion said on the cruciforms and the Jesus Prayer on the weeks.",
      "The Pre-Trent rosary has the older Hail Mary, which ends at the Holy Name, and the Joyful, Sorrowful, Glorious and Luminous mysteries. Its Glorious mysteries keep the Communion of Saints and the New Heaven and the New Earth for the last two decades.",
      "The Rosary of Trent has the full Hail Mary, and its Glorious mysteries close with the Assumption and the Coronation; the Luminous mysteries may be said as well. The Fatima prayer follows the Glory be of each decade, Hail, holy Queen follows the decades, and the prayer to Saint Michael is said before the Sign of the Cross. The prayers may be begun again at any point, or taken up at a chosen mystery, and the book remembers your place on this device so that a rosary may be prayed in parts through the day.",
      "By default the beads appear in three dimensions, with one form for the Anglican rosary and another, with a crucifix and centerpiece medal, for the five-decade forms. Moving from the last Hail Mary of a decade to the next large bead passes through the Glory be and the Fatima prayer on the chain between them, while choosing any Our Father bead directly begins at that mystery. Settings chooses between three-dimensional beads and the classic flat layout, along with the color, finish and metal of the beads.",
    ],
  },
  {
    title: "The Articles of Religion",
    body: [
      "The Thirty-nine Articles are given as they are printed in the 1928 book, with Article XXI omitted and the historic note in its place.",
      "The same tab holds the two Books of Homilies appointed in Article XXXV: twelve sermons from the time of Edward the Sixth, and twenty-one from the reign of Elizabeth, in the English of 1687. A long homily may be opened at any of its parts, and that part read one word at a time with RSVP.",
      "Beside them stand other confessions of the Reformation: the Augsburg Confession, the Scots Confession, the Heidelberg Catechism, the Canons of Dort, and the Westminster Confession of Faith and Shorter Catechism.",
    ],
  },
  {
    title: "On this device",
    body: [
      "Once the book has been opened, its prayers, psalter, kalendar and hymnal are kept on this device. The Bible, the Homilies, the Confessions and the Readings are kept as they are read, and may all be saved at once under Offline in Settings, after which the whole book may be prayed without an internet connection.",
      "Nothing is collected here. There is no account, no advertising and no analytics, and the settings are kept in this browser alone. GitHub, which hosts the site, logs visitors’ IP addresses for security, as its privacy statement explains.",
      "On the Office, Bible, Rosary and Articles pages, the arrow beside the gear rolls up the options at the top of the page to leave more room on screen, and brings them back again when chosen a second time. Each section remembers its own state on this device.",
      "The book may be kept on the Home Screen, where it opens as an app of its own, with the parchment cross for its icon.",
      "On an iPhone or iPad, open the page in Safari itself rather than inside another app, tap the Share button (the square with an arrow pointing up), and choose Add to Home Screen. Leave Open as Web App turned on, and tap Add. If an older icon is already there, delete it first and add the book again, so that the cross appears.",
      "On Android, open the page in Chrome, open its menu, and choose Add to Home screen or Install app.",
      "When the book is revised there is no need to add it again. Once a day the book looks for a new version, and when it finds one it asks before loading it; a revision that is left for later waits in Settings, under Updates, where Check for a new version will also look at any time. The settings and saved texts are kept.",
    ],
  },
  {
    title: "About this book",
    body: [
      "This is an independent book of devotion, not an official publication of any church or denomination. It is offered freely and as is, without warranty of any kind.",
      "The prayers, scriptures and confessions here are in the public domain in the United States: the Book of Common Prayer of 1928 and its Coverdale Psalter, the lectionary tables, the King James Version and the World English Bible, the Hymnal of 1916, the Books of Homilies, and the confessions of the Reformation, among them the Augsburg Confession in the Triglotta of 1921 and the Heidelberg Catechism in Philip Schaff’s English of 1877.",
      "So are the Readings, each from a translation or an edition published before 1931: the Fathers in the Nicene and Post-Nicene Fathers edited by Philip Schaff, and in D. G. Hubert’s Sundays and Festivals with the Fathers of the Church (1901); Calvin in the translations of the Calvin Translation Society; Luther’s Church Postil in John Nicholas Lenker’s edition; Andrewes in the Library of Anglo-Catholic Theology; and the sermons of Latimer, Keble, Newman, Pusey, Neale and Wesley, and the commentaries of Horne, Neale and Littledale, in nineteenth-century and early twentieth-century printings. The texts were transcribed from the Christian Classics Ethereal Library and the Internet Archive, without their notes.",
    ],
  },
];
