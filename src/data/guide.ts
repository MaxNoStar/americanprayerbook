export type GuideSection = {
  kicker?: string;
  title: string;
  body: string[];
};

export const GUIDE_INTRO = {
  kicker: "Before you begin",
  title: "A companion to the Prayer Book",
  lead: "I made this app for all Anglicans, from Reformed to Anglo-Catholic, so you can pray Morning and Evening Prayer from either the 1928 American or the classic 1662 Book of Common Prayer the way you actually pray. That’s why there are so many options here: you can stick closely to the 1928 or 1662 rubrics, or bring in things like the Reformation confessions and Reformed readings on one side, or saints’ days, hymns, Marian anthems, Anglo-Catholic readings, and the Rosary on the other. Everything lives right on this device, including the Bible with the Apocrypha, the Hymnal of 1916, the Articles, the Homilies, the confessions, the Readings, and the Rosary, so you can pray offline wherever you are.",
};

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    title: "The Daily Office",
    body: [
      "The Office tab holds Morning and Evening Prayer and opens straight to the office for the time of day. You can switch between Morning and Evening Prayer at the top, or use the arrows to step back to an office you missed or look ahead to another day.",
      "Once you open an office, it won’t jump away while you’re praying, even past midnight. It only moves on when you tap the Office tab again or return after an hour or more away. Until three in the morning, the app still opens on Evening Prayer so late-night prayers aren’t mistaken for the next morning.",
      "On feast days and saints’ days, the right collects, lessons, and psalms are placed automatically. If you turn on the devotional kalendar or hymns from the Hymnal of 1916, the app weaves in the day’s saint and seasonal hymns alongside the Prayer Book’s own order, while keeping Sundays and major feasts in their proper place.",
      "You can pray either the 1928 American office or the 1662 Book of Common Prayer office. In the 1662 office, the Athanasian Creed (Quicunque Vult) is appointed at Morning Prayer on its thirteen feasts, the 1662 collects, canticles, suffrages, and Litany are used throughout, and you can choose between US civil-authority prayers and the historic 1662 Royal prayers.",
    ],
  },
  {
    title: "The Reading",
    body: [
      "If you’d like a short spiritual reading after the Creed, much like the Office of Readings, you can turn on A Reading in Settings. It draws from the Church Fathers, the Reformers (such as Luther and Calvin), and English divines like Andrewes, Latimer, Keble, Newman, Pusey, and Wesley.",
      "On Sundays and holy days, Morning Prayer pairs with a homily on the day’s Gospel and Evening Prayer brings a second reading for the feast, with dedicated readings on the eves of principal feasts and red-letter days. On weekdays, the office matches a commentary to one of the appointed Old or New Testament lessons or psalms, scheduled so no reading repeats during the year.",
      "You can pick Traditional or Anglo-Catholic under Reading tradition in Settings to shape which voices appear, and you can browse or search the whole collection under Articles, or read any passage one word at a time with RSVP. The shorter office leaves the Reading out.",
    ],
  },
  {
    title: "What the settings do",
    body: [
      "Open Settings from the gear icon. Everything you choose stays on this device alone, and nothing optional is forced on you.",
      "Prayer Book at the top lets you choose between the 1928 American and 1662 Classic offices, switching the paired lesson and proper tables while keeping your personal preferences. When the 1662 Prayer Book is active, State prayers lets you choose between US civil authorities (the President and Congress, “O Lord, save the State”) and the historic 1662 Royal prayers (King Charles and the Royal Family, “O Lord, save the King”).",
      "Office defaults gives you two quick buttons for whichever Prayer Book you’ve chosen: Lectionary psalter or 30-day psalter for 1928, and 1662 lessons or 1871 lessons for 1662. Either button resets your tables to that Prayer Book’s full office and turns off optional extras (the devotional kalendar, hymns, Marian anthems, and the Reading), while leaving your Bible, Creed, Litany, state prayers, exhortation, rubrics, lay reader setting, and prayer lists untouched.",
      "Bible, Daily lessons, Psalms, and Propers let you pair the King James Version or the World English Bible (both with the Apocrypha) with the American, 1662, or 1871 lectionaries, the 30-day or lectionary psalm cycle, the 1928 Coverdale Psalter or your chosen Bible, and either 1928 or 1662 feast-day propers.",
      "Devotional kalendar adds saints from across East and West, the old English kalendar, and the martyrs of the English Reformation. Their names appear below the date with a collect for the day, without ever displacing a red-letter feast.",
      "A Reading adds a patristic, Reformed, or Anglican reading after the Creed at Morning Prayer, Evening Prayer, or both, with a choice between Traditional and Anglo-Catholic traditions.",
      "Shorter office offers a briefer daily form built from the 1928 office: one psalm, one lesson and short canticle, the Creed, the Lord’s Prayer, two collects, and the Grace, with the option to include a pause for reflection and the closing prayers before the Grace. It skips the Confession and optional extras, and applies to the 1928 office only (the 1662 Prayer Book always says the full office).",
      "Office text lets you show or hide rubrics, use the full or brief exhortation before the Confession (in the 1928 office; 1662 always says the full exhortation), add a seasonal Marian anthem (Alma Redemptoris Mater, Ave Regina caelorum, Regina caeli, or Salve Regina) after the third collect, turn hymns from the Hymnal of 1916 on or off, switch to Lay reader form when no priest is present, and pick your text size.",
      "Prayer lists hold names and intentions that appear right inside the Prayer for all Conditions of Men and the General Thanksgiving in place of the bracketed words, kept privately on this device.",
      "Appearance, RSVP reading, and Rosary let you choose light, dark, or automatic colors, set the pace (200 to 500 words a minute) and theme for one-word-at-a-time reading, and choose between interactive 3D rosary beads (with your choice of color, finish, and metal) or the classic flat layout.",
    ],
  },
  {
    title: "The Bible",
    body: [
      "The Bible tab opens to the lessons appointed for today from whichever lectionary you’ve chosen, and you can also open any book and chapter to read straight through. The translation you pick here is used in Morning and Evening Prayer as well.",
      "Any lesson, psalm, Bible chapter, homily, or Reading can be opened in the RSVP reader to read one word at a time. Tap the word to play or pause, drag the progress bar to move through the passage, or step forward and back a verse at a time.",
    ],
  },
  {
    title: "The Rosary",
    body: [
      "You can pray three forms here: the thirty-three-bead Anglican rosary (with the Trisagion on the cruciforms and the Jesus Prayer on the weeks), the Pre-Trent rosary with the older Hail Mary ending at the Holy Name, and the Rosary of Trent with the full Hail Mary, the Fatima prayer, Hail, holy Queen, and the prayer to Saint Michael. Both five-decade forms include the Joyful, Sorrowful, Glorious, and Luminous mysteries.",
      "By default, the beads render in 3D so you can tap or drag your way through each decade, or jump straight to any mystery. The app remembers your place on this device so you can pray a rosary in parts throughout the day, and Settings lets you customize the bead color, finish, and metal, or switch to the classic flat layout.",
    ],
  },
  {
    title: "The Articles of Religion",
    body: [
      "Here you’ll find the Thirty-nine Articles as printed in the 1928 Prayer Book, alongside the two Books of Homilies commended in Article XXXV (in the 1687 English text). Longer homilies are split into parts, and each part can be read with RSVP.",
      "Beside them sit six historic confessions of the Reformation for study and comparison: the Augsburg Confession, the Scots Confession, the Heidelberg Catechism, the Canons of Dort, and the Westminster Confession of Faith and Shorter Catechism.",
    ],
  },
  {
    title: "On this device",
    body: [
      "Once you open the app, the offices, psalter, kalendar, and hymnal stay stored on this device. The Bible, Homilies, Confessions, and Readings save as you read them, or you can download the whole library at once under Offline in Settings so everything works without an internet connection.",
      "Nothing is collected here. There’s no account, no advertising, and no analytics, and your settings stay in this browser alone. GitHub Pages, which hosts the site, logs visitors’ IP addresses for security, as its privacy statement explains.",
      "On the Office, Bible, Rosary, and Articles pages, tap the arrow beside the gear to roll up the top controls for more reading room, and tap it again to bring them back. Each page remembers its own state on this device.",
      "You can also keep the app on your Home Screen so it opens full-screen with its own parchment-cross icon. On iPhone or iPad, open this page in Safari, tap Share, choose Add to Home Screen, leave Open as Web App turned on, and tap Add. On Android, open it in Chrome, open the menu, and choose Add to Home screen or Install app.",
      "When updates arrive, you don’t need to reinstall anything. The app checks once a day and asks before reloading, or you can check anytime under Updates in Settings with Check for a new version. Your settings and saved texts stay right where you left them.",
    ],
  },
  {
    title: "About this book",
    body: [
      "I built this app so Anglicans across the whole tradition, from Reformed to Anglo-Catholic, could share one reliable companion to the 1928 and 1662 Books of Common Prayer. This is an independent book of devotion, not an official publication of any church or denomination. It is offered freely and as is, without warranty of any kind.",
      "Every prayer, scripture, hymn, confession, and reading here is in the public domain in the United States: the 1928 and 1662 Books of Common Prayer, the 1928 Coverdale Psalter, the lectionary tables, the King James Version and World English Bible, the Hymnal of 1916, the Books of Homilies, and the Reformation confessions (including the Augsburg Confession in the 1921 Triglotta and the Heidelberg Catechism in Philip Schaff’s 1877 translation).",
      "The Readings likewise come from editions and translations published before 1931, including the Nicene and Post-Nicene Fathers edited by Philip Schaff, D. G. Hubert’s Sundays and Festivals with the Fathers of the Church (1901), Calvin Translation Society editions, John Nicholas Lenker’s edition of Luther’s Church Postil, the Library of Anglo-Catholic Theology, and nineteenth- and early twentieth-century printings of Latimer, Keble, Newman, Pusey, Neale, Horne, Littledale, and Wesley, transcribed from the Christian Classics Ethereal Library and the Internet Archive.",
    ],
  },
];
