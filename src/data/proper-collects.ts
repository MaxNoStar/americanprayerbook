/**
 * Proper collects for days of the devotional kalendar (`sanctorale.ts`), where the
 * Church has left one. A day not named here keeps the common collect, “A Saint’s
 * Day”, with the saint’s name set into it.
 *
 * Where an Anglican book before 1931 has a collect for the saint (the Prayer Book of
 * 1549, the English book of 1928, the Scottish book of 1929), that is the text. Where
 * none has, the oldest Western collect is given as an English translation printed
 * before 1931 has it, its “prayers” and “merits” included. Every text names its book.
 *
 * The words are the book’s own. Only these things are changed, so that each collect
 * is printed as the others in this book are: the first word is set in capitals, a
 * space before a colon or semicolon is closed up, and where the book gives only the
 * opening words of the ending (“Through etc.”, “Who livest etc.”), or none, the ending
 * is written out in full, as “through Jesus Christ our Lord. Amen.” or “who livest and
 * reignest with the Father and the Holy Ghost, one God, world without end. Amen.”
 *
 * Where the collect is said, and which hymns the day then takes, is decided in
 * `lib/office/proper-saint.ts`.
 */

/**
 * Which hymns a saint’s day takes when its proper collect stands first: martyrs;
 * bishops, priests and deacons; teachers of the faith; those who carried the Gospel
 * to a people; virgins and holy women; abbots, monks and friars; other confessors,
 * kings among them; the days of the Blessed Virgin; and the archangels.
 */
export type SaintTheme =
  | "martyr"
  | "pastor"
  | "doctor"
  | "missionary"
  | "virgin"
  | "religious"
  | "confessor"
  | "marian"
  | "angel";

export type ProperCollect = {
  month: number;
  day: number;
  /** The title the collect bears when it stands first. The kalendar’s name for the day, unless given. */
  title?: string;
  text: string;
  /** The book the text is taken from, its year, and where in it. */
  source: string;
  theme: SaintTheme;
  /** Hymns of the day’s own, where the book has them, in place of the theme’s. */
  hymns?: string[];
  /**
   * On a shared day whose collect names only one saint, the others the day remembers,
   * for the common collect that follows it.
   */
  others?: { memorial: string; plural?: boolean };
};

/**
 * The hymns of each theme, by their numbers in the Hymnal of 1916, in the order of
 * the book. None is longer than the office allows, and each theme keeps at least two
 * without an Alleluia for the weeks from Septuagesima until Easter.
 *
 * - martyr: St. Stephen’s hymn, and the hymns for All Saints of those who fought and
 *   now are crowned.
 * - pastor: St. Barnabas’s, and the hymns for the Ember Days, for those who serve the
 *   altar and teach.
 * - doctor: St. Thomas’s, “We walk by faith”; “Give me the wings of faith”; the Ember
 *   hymn “on all who teach, on all who learn”; and “The Church’s one foundation”.
 * - missionary: an Ember hymn for heralds of the Gospel, the hymns for Missions, and
 *   St. Patrick’s Breastplate.
 * - virgin: “Blest are the pure in heart”, from the Annunciation, and “Rejoice, ye pure
 *   in heart”; “Hark! the sound of holy voices”, with its saintly maidens and godly
 *   matrons; and two hymns of the saints’ home.
 * - religious: hymns of labour and lowly service, and “For ever with the Lord”.
 * - confessor: the hymns for All Saints of those who strove to live in Christ.
 * - marian: the book’s own hymns for the Purification and the Annunciation.
 * - angel: the hymns for St. Michael and All Angels, and “Ye holy angels bright”.
 */
export const THEME_HYMNS: Record<SaintTheme, string[]> = {
  martyr: ["85", "294", "296", "297", "298", "300", "302"],
  pastor: ["280", "299", "450", "451", "454", "456"],
  doctor: ["270", "301", "454", "464"],
  missionary: ["453", "474", "476", "480", "483", "486", "525"],
  virgin: ["277", "297", "513", "515", "537"],
  religious: ["490", "493", "497", "516"],
  confessor: ["293", "299", "300", "301"],
  marian: ["273", "274", "276", "277"],
  angel: ["264", "289", "290", "291"],
};

/** The proper collects, in the order of the year. */
export const PROPER_COLLECTS: ProperCollect[] = [
  {
    month: 1,
    day: 13,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part I (London, 1911), St. Hilary, a memory in the octave of the Epiphany",
    text: "BE favourable, O Lord, to our prayers, and through the intercession of the blessed Hilary, thy confessor and bishop, whose deposition we commemorate, graciously bestow upon us thy perpetual mercy; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 18,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Prisca, Virgin and Martyr",
    text: "GRANT, we beseech thee, almighty God, that we who keep the feast-day of thy blessed virgin and martyr Prisca, may both rejoice in the yearly solemnity, and profit by the example of so great faith; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 19,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Wulstan, Bishop and Confessor",
    text: "POUR upon us, O Lord, the spirit of thy love, that through the intercession of thy blessed confessor and bishop Wulstan, we may be counted worthy to taste of thy sweetness in everlasting felicity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 20,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), SS. Fabian and Sebastian, Martyrs",
    text: "O GOD, who didst strengthen thy blessed martyrs Fabian and Sebastian with the virtue of constancy in their passion; grant unto us, out of love for them, and in imitation of thee, to despise the prosperity of this world, and to fear none of its adversities; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 21,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Agnes, Virgin and Martyr",
    text: "ALMIGHTY and everlasting God, who dost choose the weak things of this world to confound the things which are mighty; mercifully grant that we who celebrate the feast of thy blessed martyr Agnes, may be sensible of her patronage before thee; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 22,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Vincent, Martyr",
    text: "BE favourable, O Lord, to our supplications, that we whose consciences by sin are accused, may through the intercession of thy blessed martyr Vincent be delivered; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 27,
    theme: "doctor",
    source: "The Anglican Missal (London, 1921), St. John Chrysostom",
    text: "O LORD, who didst vouchsafe to illumine thy Church with the wondrous righteousness and doctrine of thy blessed Confessor and Bishop Saint Chrysostom: grant, we beseech thee, that the bounty of thy heavenly grace may evermore increase and multiply the same; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 28,
    theme: "doctor",
    source: "The Anglican Missal (London, 1921), St. Thomas Aquinas",
    text: "O GOD, who hast enlightened thy Church with the wondrous learning of thy blessed Confessor Saint Thomas, and enriched the same with his holiness of life: grant, we beseech thee, that we may both understand aright the doctrine that he taught, and also follow in all things the pattern of his conversation; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 1,
    day: 29,
    theme: "doctor",
    source: "The Anglican Missal (London, 1921), St. Francis of Sales",
    text: "O GOD, who for the salvation of souls didst cause thy blessed Confessor Saint Francis to become all things to all men: pour into our hearts, we pray thee, the sweetness of thy charity; that by the direction of his counsels and the succour of his merits we may attain to the joys of life everlasting; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 2,
    day: 1,
    theme: "virgin",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Bridget, Virgin",
    text: "WE beseech thee, O Lord, that the prayers of saint Bridget, thy virgin, which are pleasing to thee, may aid us, and may never cease to demand thy loving-kindness towards us; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 2,
    day: 3,
    theme: "martyr",
    others: { memorial: "Saint Anskar" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Blase, Bishop and Martyr",
    text: "LET thy blessed martyr Blase, O Lord, implore the aid of thy loving-kindness for us; that we may be sensible of the advocacy before thee of him whose feast we celebrate; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 2,
    day: 5,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Agatha, Virgin and Martyr",
    text: "O GOD, who, among other miracles of thy power, hast bestowed even upon weak woman the victory of martyrdom, mercifully grant that we who keep the birthday of blessed Agatha, virgin and martyr, may by her example progress towards thee; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 2,
    day: 10,
    theme: "virgin",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Scholastica, Virgin",
    text: "O GOD, who for the showing forth of the way of innocence didst cause the soul of thy blessed virgin Scholastica to enter heaven in the shape of a dove; grant unto us, we beseech thee, through her merits so innocently to live that we may be found worthy to attain unto the same joys; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 2,
    day: 14,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Valentine, Martyr",
    text: "GRANT, we beseech thee, almighty God, that we who celebrate the feast day of thy blessed martyr Valentine, may through his intercession be delivered from all the evils which threaten us; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 1,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. David, Bishop and Confessor",
    text: "GRANT, we beseech thee, almighty God, that in honouring the feast of thy blessed confessor and bishop David, we may both increase our devotion and further our salvation; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 2,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Chad, Bishop and Confessor",
    text: "ALMIGHTY and everlasting God, who makest us to rejoice this day in the feast of thy blessed confessor and bishop Chad; we humbly pray thy mercy, that through the holy prayers of him whose feast we devoutly venerate, we may obtain the recompence of eternal life; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 7,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), SS. Perpetua and Felicitas, Martyrs",
    text: "GRANT unto us, we beseech thee, O Lord our God, to venerate the victory of thy holy martyrs Perpetua and Felicitas with unceasing devotion; that we may at least honour with most humble dutifulness those whom we are unable to imitate with worthy intention; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 9,
    theme: "martyr",
    source: "The Anglican Missal (London, 1921), the Forty Holy Martyrs, among the other feasts of March (10 March)",
    text: "GRANT, we beseech thee, Almighty God: that, like as we have known thy glorious Martyrs to be constant in their confession of thy faith, so we may feel the succour of their loving intercession; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 12,
    theme: "doctor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Gregory, Pope and Confessor",
    text: "O GOD, who hast given unto the soul of thy servant Gregory the reward of eternal bliss; mercifully grant that we who are weighed down by the burden of our sins may be relieved by his advocacy before thee; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 17,
    theme: "missionary",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), Saint Kentigern, Saint Patrick, Saint Columba, and Saint Ninian",
    text: "O GOD, who by the preaching of thy blessed servant Saint Patrick didst cause the light of the Gospel to shine in these islands: Grant, we beseech thee that, having his life and labours in remembrance, we may shew forth our thankfulness unto thee for the same by following the example of his zeal and patience; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 18,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Edward, King and Martyr",
    text: "O GOD, triumphant in thy eternal kingdom, graciously behold thy family who celebrate the martyrdom of king Edward; and grant that as thou vouchsafest to glorify him with the gift of heaven, so at his intercession, thou wouldest make us meet to be enrolled as partakers of everlasting happiness; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 19,
    theme: "confessor",
    source: "The Anglican Missal (London, 1921), St. Joseph",
    text: "ASSIST us mercifully, we beseech thee, O Lord, by the merits of the Spouse of thy most holy Mother: and those things which for our weakness we cannot obtain, vouchsafe to grant us at his intercession, who livest and reignest with the Father and the Holy Ghost, one God, world without end. Amen.",
  },
  {
    month: 3,
    day: 20,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Cuthbert, Bishop and Confessor",
    text: "O GOD, who through the inestimable gift of thy grace makest thy saints to be glorious, grant, we beseech thee, that through the intervention of thy blessed confessor and bishop Cuthbert, we may be found worthy to attain to the height of virtue; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 21,
    theme: "religious",
    others: { memorial: "Thomas Cranmer" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Benedict, Abbot",
    text: "ALMIGHTY and everlasting God, who didst as on this day deliver thy most blessed confessor Benedict from the bondage of the flesh, and didst take him up to heaven; grant, we beseech thee, unto thy servants who celebrate this feast the pardon of all their sins, that they who with exulting heart rejoice in his renown, may through his intervention with thee have a share also in his merits; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 3,
    day: 24,
    theme: "angel",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Mass of St. Gabriel the Archangel",
    text: "DISPEL, we beseech thee, O Lord, the darkness of the Christian people by the brightness of thy light; and grant that through the salutation of thine archangel Gabriel, and fortified by the protection of all thine angels, they may always be illumined by thy visitation; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 4,
    day: 3,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Richard, Bishop and Confessor",
    text: "O GOD, who through the merits of blessed Richard thy confessor and bishop, hast made thy Church resplendent with glorious miracles; grant that we thy servants through his intercession may attain to everlasting felicity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 4,
    day: 4,
    theme: "doctor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Ambrose, Bishop and Confessor",
    text: "O GOD, who didst give the blessed Ambrose unto thy people to be a minister of eternal salvation, grant, we beseech thee, that we may be found worthy ever to have him as an intercessor in heaven, whom we have had as a teacher of life on earth; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 4,
    day: 19,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Alphege, Archbishop and Martyr",
    text: "O GOD, who didst adorn thy blessed bishop Alphege with the dignity of the priesthood, and with the palm of martyrdom; mercifully grant that we may be so assisted by his intercession before thee, that with him we may be enabled to rejoice in everlasting felicity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 4,
    day: 23,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. George, Martyr",
    text: "O GOD, who makest us to rejoice in the merits and intercession of thy blessed martyr George, mercifully grant that by the gift of thy grace we may obtain the benefits we ask of him; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 4,
    day: 30,
    theme: "virgin",
    source: "The Anglican Missal (London, 1921), St. Catherine of Siena",
    text: "GRANT, we beseech thee, Almighty God: that we who here observe the heavenly birthday of thy blessed Virgin Catherine; may in such wise rejoice in her yearly festival, that we may learn to follow rightly the pattern of her godliness; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 4,
    theme: "virgin",
    source: "The Anglican Missal (London, 1921), St. Monica",
    text: "O GOD, the comforter of them that mourn, and the hope of them that put their trust in thee, who didst favourably accept the tears of thy blessed Saint Monica for the conversion of Augustine her son: grant, we pray thee; that at the intercession of these thy servants, we may so bewail the sins that we have committed, that we may be worthy to obtain the abundant pardon of thy grace; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 6,
    theme: "doctor",
    hymns: ["86", "270", "301", "464"],
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), Saint John before the Latin Gate, which takes the Collect of December 27",
    text: "MERCIFUL Lord, we beseech thee to cast thy bright beams of light upon thy Church, that it being enlightened by the doctrine of thy blessed Apostle and Evangelist Saint John may so walk in the light of thy truth, that it may at length attain to the light of everlasting life; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 19,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Dunstan, Archbishop",
    text: "O GOD, who hast translated thy blessed bishop Dunstan to the kingdom of heaven, grant unto us, through his glorious merit to pass into joy everlasting; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 25,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Aldhelm, Bishop",
    text: "O GOD, who as on this day didst translate thy holy bishop Aldhelm to eternal joy, we beseech thee that through his merits thy mercy may lead us thither; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 26,
    theme: "missionary",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Augustine, Apostle of the English",
    text: "O GOD, who gavest the blessed bishop Augustine to be the first teacher of the English people; grant unto us, we beseech thee, that we may be conscious of the advocacy in heaven before thee of him whose merits we set forth on earth; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 5,
    day: 27,
    theme: "doctor",
    others: { memorial: "John Calvin" },
    source: "The Anglican Missal (London, 1921), St. Bede the Venerable",
    text: "O GOD, who hast enlightened thy Church with the wondrous learning of blessed Bede thy Confessor and Doctor: mercifully grant to us thy servants; that we, being in all things enlightened by his wisdom, may at all times feel the effectual succour of his righteousness; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 1,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Nichomede, Martyr",
    text: "O GOD, who makest us glad through the merits and intercession of thy blessed martyr Nichomede; mercifully grant that we who demand benefits from him, may obtain them by the gift of thy grace; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 5,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Boniface and his Companions, Martyrs",
    text: "ALMIGHTY and everlasting God, who didst bestow the palm of martyrdom upon the blessed Boniface and his companions; grant unto us thy pardon, we beseech thee, through the merits of them on whom thou deignedst to confer the crown; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 9,
    theme: "missionary",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), Saint Kentigern, Saint Patrick, Saint Columba, and Saint Ninian",
    text: "O GOD, who by the preaching of thy blessed servant Saint Columba didst cause the light of the Gospel to shine in these islands: Grant, we beseech thee that, having his life and labours in remembrance, we may shew forth our thankfulness unto thee for the same by following the example of his zeal and patience; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 13,
    theme: "religious",
    source: "The Anglican Missal (London, 1921), St. Antony of Padua",
    text: "GRANT, O Lord, that the solemn festival of thy holy Confessor Saint Antony may bring gladness to thy Church: that being defended by thy succour in all things spiritual, we may be found worthy to attain to everlasting felicity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 14,
    theme: "doctor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Basil, Bishop",
    text: "O GOD, who didst deign to choose out thy blessed confessor Basil to be a chief doctor and preacher of the Catholic faith: grant that through his intercession for us we may be found worthy to be set free from the evil of our sins, and to serve thee, O Lord, with sincerity of mind; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 17,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Alban, Protomartyr of the English (22 June)",
    text: "O GOD, who hast consecrated this day by the martyrdom of blessed Alban; grant, we beseech thee, that we may ever be comforted by the help of him in whose annual service we rejoice; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 20,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Translation of St. Edward, King and Martyr",
    text: "O GOD, who triumphest in thine eternal kingdom, mercifully look upon thy family who celebrate the translation of King Edward; and grant that as thou deignest to glorify him with the gift of heaven, so through his pleading thou wouldest make us worthy to be enrolled as heirs of everlasting felicity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 28,
    theme: "martyr",
    source: "The Anglican Missal (London, 1921), St. Irenaeus",
    text: "O GOD, who didst bestow upon blessed Irenaeus thy Martyr and Bishop grace to overcome false doctrine by the teaching of the truth, and to stablish thy Church in peace and prosperity: we beseech thee, that thou wouldest give thy people constancy in thy true religion; and grant us thy peace all the days of our life; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 6,
    day: 30,
    theme: "missionary",
    hymns: ["271", "272"],
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Commemoration of St. Paul",
    text: "O GOD, who hast taught the multitude of the gentiles through the preaching of thy blessed apostle Paul; grant unto us we beseech thee, that we may have a sense of the protection of him whose feast we keep; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 7,
    day: 2,
    theme: "marian",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), The Visitation of the Blessed Virgin Mary",
    text: "O GOD, who didst lead the Blessed Virgin Mary to visit Elisabeth, to their exceeding joy and comfort: Grant unto us thy people, that as Mary did rejoice to be called the Mother of the Lord, so we may ever rejoice to believe the incarnation of thine only-begotten Son; to whom with thee and the Holy Ghost be all honour and glory, world without end. Amen.",
  },
  {
    month: 7,
    day: 4,
    theme: "pastor",
    others: { memorial: "John Frith" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Translation and Ordination of St. Martin",
    text: "O GOD, who gavest the blessed Martin to be the minister of eternal salvation unto thy people; grant, we beseech thee, that he who was the performer of thy commands upon earth may ever deign to be our intercessor in heaven; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 7,
    day: 15,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Translation of St. Swithin and his Companions",
    text: "ALMIGHTY and everlasting God, who hast made this day honourable for us by the translation of thy blessed confessor and bishop Swithin and his companions: grant unto thy Church to rejoice in this celebration, that we may be exalted unto heaven by the intercession of those whose feast we reverently keep on earth; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 7,
    day: 20,
    theme: "martyr",
    others: { memorial: "Saint Elijah" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Margaret, Virgin and Martyr",
    text: "O GOD, who as on this day didst cause thy blessed virgin Margaret to enter heaven by the palm of martyrdom; grant unto us, we beseech thee, that by following her example, we may be found worthy to attain unto thee; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 7,
    day: 22,
    theme: "virgin",
    source: "The English Prayer Book of 1928, Saint Mary Magdalene",
    text: "O ALMIGHTY God, whose blessed Son did call and sanctify Mary Magdalene to be a witness to his resurrection: Mercifully grant that by thy grace we may be healed of all our infirmities, and always serve thee in the power of his endless life, who with thee and the Holy Ghost liveth and reigneth one God, world without end. Amen.",
  },
  {
    month: 7,
    day: 26,
    theme: "virgin",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Anne, Mother of the Blessed Virgin",
    text: "O GOD, who as on this day didst exalt the blessed Anne, the illustrious mother of thy most dearly beloved parent, to the joys of heavenly life; make us also to attain to everlasting felicity through the glorious merits of her out of whose life-giving childbirth thou didst deign to assume human flesh for the salvation of the world, who livest and reignest with the Father and the Holy Ghost, one God, world without end. Amen.",
  },
  {
    month: 7,
    day: 27,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Pantaleon, Martyr, a memory on St. Sampson (28 July)",
    text: "O GOD, who hast consecrated this day by the martyrdom of the blessed Pantaleon; grant, we beseech thee, that through his intervention we may so flourish in our actions here, as to be recompensed by the reward of heaven hereafter; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 7,
    day: 31,
    theme: "religious",
    source: "The Anglican Missal (London, 1921), St. Ignatius Loyola",
    text: "O GOD, who for the propagation of the greater glory of thy Name didst through thy blessed Saint Ignatius stablish thy Church militant with a new defence: grant, we pray thee; that, by the succour of his intercession and by the following of his example, we may so fight manfully in this life on earth, that we may be found worthy to share the glory of his crown in heaven; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 8,
    day: 5,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Oswald, King and Martyr",
    text: "ALMIGHTY and everlasting God, who hast consecrated the sacred joy and gladness of this day by the passion of thy holy servant Oswald; grant unto our hearts an increase of thy love and charity, that we may have a sense of his guardianship in heaven, the shedding of whose holy blood we commemorate on earth; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 8,
    day: 10,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Laurence, Martyr",
    text: "GRANT to us, we beseech thee, almighty God, to quench the flames of our sins, as thou didst enable the blessed Laurence to overcome his fiery torments; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 8,
    day: 15,
    theme: "marian",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), The Nativity of the Blessed Virgin Mary, also for use on August 15 and December 8",
    text: "O ALMIGHTY God, who didst endue with singular grace the Blessed Virgin Mary, the Mother of our Lord: Vouchsafe, we beseech thee, to hallow our bodies in purity, and our souls in humility and love; through the same our Lord and Saviour Jesus Christ. Amen.",
  },
  {
    month: 8,
    day: 28,
    theme: "doctor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Augustine, Bishop and Doctor",
    text: "O GOD, who didst provide the blessed Augustine to be a doctor in the Catholic Church for expounding the mysteries of holy scripture; grant unto us, we beseech thee, to be always both instructed by his doctrines, and supported by his prayer; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 8,
    day: 29,
    theme: "martyr",
    hymns: ["85", "282", "294", "300"],
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), The Beheading of Saint John Baptist",
    text: "O GOD, who didst vouchsafe to thy servant John Baptist to be in birth and death the forerunner of thy Son: Grant that as he was slain for truth and righteousness, so we may contend for the same unto the end; for the love of thy Son Jesus Christ our Lord. Amen.",
  },
  {
    month: 9,
    day: 1,
    theme: "religious",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Giles, Abbot",
    text: "O GOD, who as on this day didst make thy blessed confessor and abbot Giles to enter into the courts of the kingdom of heaven; grant, we beseech thee, that we may be sensibly succoured by his prayers in whose merits we devoutly boast ourselves; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 9,
    day: 8,
    theme: "marian",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), The Nativity of the Blessed Virgin Mary, also for use on August 15 and December 8",
    text: "O ALMIGHTY God, who didst endue with singular grace the Blessed Virgin Mary, the Mother of our Lord: Vouchsafe, we beseech thee, to hallow our bodies in purity, and our souls in humility and love; through the same our Lord and Saviour Jesus Christ. Amen.",
  },
  {
    month: 9,
    day: 16,
    theme: "missionary",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), Saint Kentigern, Saint Patrick, Saint Columba, and Saint Ninian",
    text: "O GOD, who by the preaching of thy blessed servant Saint Ninian didst cause the light of the Gospel to shine in these islands: Grant, we beseech thee that, having his life and labours in remembrance, we may shew forth our thankfulness unto thee for the same by following the example of his zeal and patience; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 9,
    day: 17,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Lambert, Bishop and Martyr",
    text: "WE beseech thee, O Lord, that the prayers of thy holy martyr and bishop Lambert may commend us unto thee; and as his glorious passion adorns this day, so may we ever be defended by his advocacy; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 9,
    day: 30,
    theme: "doctor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Jerome, Priest and Doctor",
    text: "O GOD, who hast vouchsafed to reveal unto us the truth of holy scripture and the mystery of the sacraments through thy blessed confessor and priest Jerome; grant, we beseech thee, that we may be ever both instructed by the teaching and aided by the merits of him whose feast we keep; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 1,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), SS. Remigius, Germanus, Vedast, and Bavo",
    text: "HEARKEN, we beseech thee, O Lord, unto thy people that pray unto thee under the protection of thy holy confessors Remigius, Germanus, Vedast, and Bavo; and grant unto us to rejoice in peace in this transitory life, and to find help unto life eternal; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 4,
    theme: "religious",
    source: "The Anglican Missal (London, 1921), St. Francis of Assisi",
    text: "O GOD, who by the merits of blessed Francis dost increase thy Church with a new offspring: grant, we beseech thee; that after his pattern we may learn to despise all things earthly, and ever to rejoice in the partaking of thy heavenly bounty; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 6,
    theme: "martyr",
    others: { memorial: "William Tyndale" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Faith, Virgin and Martyr",
    text: "O GOD, who dost make this day to be an holy day through the martyrdom of thy blessed virgin Faith; grant unto thy Church that it may be helped by the prayers of her in whose merits she makes her boast; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 9,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), SS. Denys, Rusticus, and Eleutherius, Martyrs",
    text: "O GOD, who as on this day didst strengthen the blessed Denys with the virtue of constancy in suffering, and didst deign to associate with him Rusticus and Eleutherius to preach thy glory unto the gentiles; grant unto us, we beseech thee, that we, following their example, may for love of thee despise the prosperity of this world, and have no fear of its adversity; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 13,
    theme: "confessor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Translation of St. Edward, King and Confessor",
    text: "O GOD, who hast crowned thy blessed king, Edward the confessor, with eternal glory; make us, we beseech thee, so to venerate him here upon earth, that we may be enabled to reign with him in heaven; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 15,
    theme: "virgin",
    source: "The Anglican Missal (London, 1921), St. Teresa",
    text: "GRACIOUSLY hear us, O God of our salvation: that, like as we do rejoice in the festival of thy blessed Virgin Saint Theresa; so we may be fed with the sustenance of her heavenly doctrine; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 17,
    theme: "virgin",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Etheldreda, Virgin",
    text: "ALMIGHTY and everlasting God, the author of virtue, and lover of virginity, grant, we beseech thee, that we may be commended by the merits of thy holy virgin Etheldreda, which were well-pleasing unto thee, and whose life of chastity deserved to win thy favour; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 24,
    theme: "angel",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Mass of the Archangel Raphael",
    text: "O GOD, who didst direct the blessed archangel to be a guide to thy servant Tobias hastening on his way, and didst give him as a guardian amidst all the changes and the chances of this mortal life; grant, we beseech thee, that we may be protected by the aid of the same angel, so that we may both avoid the dangers of this present life and may reach securely the joys of heaven; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 10,
    day: 25,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), SS. Crispin and Crispinian, Martyrs",
    text: "O GOD, who hast bestowed the crown of martyrdom upon thy holy martyrs Crispin and Crispinian; grant, we beseech thee, that through their intercession we may obtain the pardon of our sins, and the joys of eternal bliss; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 6,
    theme: "religious",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Leonard, Abbot",
    text: "FURTHER our prayers, we beseech thee, O Lord, by thy heavenly gift; that we who glory in the patronage of thy blessed confessor and abbot Leonard, may ever be found worthy to be helped by his merits and prayers; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 11,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Martin, Bishop",
    text: "O GOD, who seest that we have no power of ourselves to help ourselves; mercifully grant that, through the intercession of thy blessed confessor and bishop Martin, we may be defended against all adversities; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 13,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Brice, Bishop",
    text: "KEEP, we beseech thee, O Lord, thy people in thy trust and love, through the intercession of thy blessed confessor and bishop Brice; that by his prayers we may be found worthy to be made partakers of heavenly joy; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 15,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Machutus, Bishop",
    text: "ALMIGHTY and everlasting God, hear the prayers of thy people; who didst adorn thy blessed confessor and bishop Machutus with the grace of fortitude, and didst receive him to-day into heavenly glory; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 17,
    theme: "pastor",
    others: { memorial: "Saint Hilda" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Hugh, Bishop",
    text: "O GOD, who didst excellently adorn thy blessed confessor and bishop Hugh with eminent merits and conspicuous miracles; grant, we beseech thee, that we may be provoked by his example, and illuminated by his virtue; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 20,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Edmund, King and Martyr",
    text: "O GOD of ineffable mercy, who didst grant unto the most blessed king Edmund to conquer his enemy by dying for thy name; mercifully grant unto thy family, that through his intervention they may be able to extinguish and overcome within themselves the enticements of their ancient foe; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 21,
    theme: "marian",
    source: "The Anglican Missal (London, 1921), The Presentation of the Blessed Virgin Mary",
    text: "O GOD, who on this day didst vouchsafe that blessed Mary Ever-Virgin, the dwelling-place of the Holy Ghost, should be presented in the Temple: grant, we beseech thee, that by her intercession we may be found worthy to be presented unto thee in the temple of thy glory; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 22,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Cecilia, Virgin and Martyr",
    text: "O GOD, who makest us glad with the annual festival of thy blessed virgin and martyr Cecilia; grant unto us to follow in the pious conversation of her whom we venerate in this office; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 23,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Clement, Bishop and Martyr",
    text: "O GOD, who dost make us glad on the yearly feast of thy blessed martyr and bishop Clement; mercifully grant that we may imitate the valour exhibited in the passion of him whose feast we keep; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 11,
    day: 25,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Katherine, Virgin and Martyr",
    text: "ALMIGHTY everlasting God, who didst command that the body of thy glorious virgin Katherine should be borne by angels to mount Sinai; grant, we beseech thee, that by her aid we may be conveyed to the citadel of powers, where we may be found worthy to gaze on the brilliant vision of thee; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 3,
    theme: "missionary",
    source: "The Anglican Missal (London, 1921), St. Francis Xavier",
    text: "O GOD, who by the preaching and wondrous works of blessed Francis didst unite unto thy Church the peoples of India: mercifully grant that we who venerate his glorious merits, may likewise follow him in all virtuous and godly living; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 4,
    theme: "martyr",
    others: { memorial: "Saint Clement of Alexandria" },
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), the Mass of St. Barbara",
    text: "O GOD, whose favour the blessed Barbara preferred to all earthly love; grant, we beseech thee, that through the prayers of her whose triumphant martyrdom we celebrate to-day, we may be enabled to reach the kingdom of heaven; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 6,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Nicolas, Bishop",
    text: "O GOD, who didst adorn thy blessed bishop Nicolas with many miracles, grant, we beseech thee, that through his merits and prayers we may be saved from the fires of hell; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 8,
    theme: "marian",
    source: "The Scottish Book of Common Prayer (Cambridge, 1929), The Nativity of the Blessed Virgin Mary, also for use on August 15 and December 8",
    text: "O ALMIGHTY God, who didst endue with singular grace the Blessed Virgin Mary, the Mother of our Lord: Vouchsafe, we beseech thee, to hallow our bodies in purity, and our souls in humility and love; through the same our Lord and Saviour Jesus Christ. Amen.",
  },
  {
    month: 12,
    day: 13,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part II (London, 1911), St. Lucy, Virgin and Martyr",
    text: "HEAR us, O God of our salvation, that as we rejoice in the festival of thy blessed virgin and martyr Lucy, so we may be perfectly taught in piety, love, and devotion; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 14,
    theme: "religious",
    source: "The Anglican Missal (London, 1921), St. John of the Cross",
    text: "O GOD, who didst give to thy blessed Confessor Saint John, grace to shew forth a singular love of perfect self-denial and of carrying thy Cross: grant, we beseech thee; that we, cleaving steadfastly to his pattern, may attain to everlasting glory; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 29,
    theme: "martyr",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part I (London, 1911), St. Thomas, Archbishop and Martyr",
    text: "O GOD, in behalf of whose Church thy glorious bishop Thomas fell by the swords of wicked men; grant, we beseech thee, that all who implore his help may effectually obtain their petitions; through Jesus Christ our Lord. Amen.",
  },
  {
    month: 12,
    day: 31,
    theme: "pastor",
    source: "The Sarum Missal in English, tr. F. E. Warren, Part I (London, 1911), St. Silvester, Bishop",
    text: "GRANT, we beseech thee, Almighty God, that the revered feast of the blessed Silvester, thy confessor and bishop, may both increase our devotion, and further our salvation; through Jesus Christ our Lord. Amen.",
  },
];

const BY_DAY = new Map(PROPER_COLLECTS.map((c) => [c.month * 100 + c.day, c]));

/** The proper collect for a day of the devotional kalendar, or null where it keeps the common collect. */
export function properCollectOn(month: number, day: number): ProperCollect | null {
  return BY_DAY.get(month * 100 + day) ?? null;
}
