export type SentenceOccasion =
  | "any"
  | "advent"
  | "christmas"
  | "epiphany"
  | "lent"
  | "good-friday"
  | "easter"
  | "ascension"
  | "whitsun"
  | "trinity"
  | "thanksgiving";

export type Sentence = { season: SentenceOccasion; text: string; ref: string };

export const SENTENCE_LABELS: Record<SentenceOccasion, string> = {
  any: "",
  advent: "Advent.",
  christmas: "Christmas.",
  epiphany: "Epiphany.",
  lent: "Lent.",
  "good-friday": "Good Friday.",
  easter: "Easter.",
  ascension: "Ascension.",
  whitsun: "Whitsunday.",
  trinity: "Trinity Sunday.",
  thanksgiving: "Thanksgiving Day.",
};

/** 1928 BCP Morning Prayer, pp. 3–5. */
export const SENTENCES_MP: Sentence[] = [
  { season: "any", text: "THE LORD is in his holy temple: let all the earth keep silence before him.", ref: "Hab. ii. 20." },
  { season: "any", text: "I was glad when they said unto me, We will go into the house of the LORD.", ref: "Psalm cxxii. 1." },
  { season: "any", text: "Let the words of my mouth, and the meditation of my heart, be alway acceptable in thy sight, O LORD, my strength and my redeemer.", ref: "Psalm xix. 14." },
  { season: "any", text: "O send out thy light and thy truth, that they may lead me, and bring me unto thy holy hill, and to thy dwelling.", ref: "Psalm xliii. 3." },
  { season: "any", text: "Thus saith the high and lofty One that inhabiteth eternity, whose name is Holy; I dwell in the high and holy place, with him also that is of a contrite and humble spirit, to revive the spirit of the humble, and to revive the heart of the contrite ones.", ref: "Isaiah lvii. 15." },
  { season: "any", text: "The hour cometh, and now is, when the true worshippers shall worship the Father in spirit and in truth: for the Father seeketh such to worship him.", ref: "St. John iv. 23." },
  { season: "any", text: "Grace be unto you, and peace, from God our Father, and from the Lord Jesus Christ.", ref: "Phil. i. 2." },
  { season: "advent", text: "Repent ye, for the Kingdom of heaven is at hand.", ref: "St. Matt. iii. 2." },
  { season: "advent", text: "Prepare ye the way of the LORD, make straight in the desert a highway for our God.", ref: "Isaiah xl. 3." },
  { season: "christmas", text: "Behold, I bring you good tidings of great joy, which shall be to all people. For unto you is born this day in the city of David a Saviour, which is Christ the Lord.", ref: "St. Luke ii. 10, 11." },
  { season: "epiphany", text: "From the rising of the sun even unto the going down of the same my Name shall be great among the Gentiles; and in every place incense shall be offered unto my Name, and a pure offering: for my Name shall be great among the heathen, saith the LORD of hosts.", ref: "Mal. i. 11." },
  { season: "epiphany", text: "Awake, awake; put on thy strength, O Zion; put on thy beautiful garments, O Jerusalem.", ref: "Isaiah lii. 1." },
  { season: "lent", text: "Rend your heart, and not your garments, and turn unto the LORD your God: for he is gracious and merciful, slow to anger, and of great kindness, and repenteth him of the evil.", ref: "Joel ii. 13." },
  { season: "lent", text: "The sacrifices of God are a broken spirit: a broken and a contrite heart, O God, thou wilt not despise.", ref: "Psalm li. 17." },
  { season: "lent", text: "I will arise and go to my father, and will say unto him, Father, I have sinned against heaven, and before thee, and am no more worthy to be called thy son.", ref: "St. Luke xv. 18, 19." },
  { season: "good-friday", text: "Is it nothing to you, all ye that pass by? behold, and see if there be any sorrow like unto my sorrow which is done unto me, wherewith the LORD hath afflicted me.", ref: "Lam. i. 12." },
  { season: "good-friday", text: "In whom we have redemption through his blood, the forgiveness of sins, according to the riches of his grace.", ref: "Eph. i. 7." },
  { season: "easter", text: "He is risen. The Lord is risen indeed.", ref: "St. Mark xvi. 6; St. Luke xxiv. 34." },
  { season: "easter", text: "This is the day which the LORD hath made; we will rejoice and be glad in it.", ref: "Psalm cxviii. 24." },
  { season: "ascension", text: "Seeing that we have a great High Priest, that is passed into the heavens, Jesus the Son of God, let us come boldly unto the throne of grace, that we may obtain mercy, and find grace to help in time of need.", ref: "Heb. iv. 14, 16." },
  { season: "whitsun", text: "Ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judæa, and in Samaria, and unto the uttermost part of the earth.", ref: "Acts i. 8." },
  { season: "whitsun", text: "Because ye are sons, God hath sent forth the Spirit of his Son into your hearts, crying, Abba, Father.", ref: "Gal. iv. 6." },
  { season: "trinity", text: "Holy, holy, holy, Lord God Almighty, which was, and is, and is to come.", ref: "Rev. iv. 8." },
  { season: "thanksgiving", text: "Honour the LORD with thy substance, and with the first-fruits of all thine increase: so shall thy barns be filled with plenty, and thy presses shall burst out with new wine.", ref: "Prov. iii. 9, 10." },
  { season: "thanksgiving", text: "The LORD by wisdom hath founded the earth; by understanding hath he established the heavens. By his knowledge the depths are broken up, and the clouds drop down the dew.", ref: "Prov. iii. 19, 20." },
];

/** 1928 BCP Evening Prayer, pp. 21–23. */
export const SENTENCES_EP: Sentence[] = [
  { season: "any", text: "THE LORD is in his holy temple: let all the earth keep silence before him.", ref: "Hab. ii. 20." },
  { season: "any", text: "LORD, I have loved the habitation of thy house, and the place where thine honour dwelleth.", ref: "Psalm xxvi. 8." },
  { season: "any", text: "Let my prayer be set forth in thy sight as the incense; and let the lifting up of my hands be an evening sacrifice.", ref: "Psalm cxli. 2." },
  { season: "any", text: "O worship the LORD in the beauty of holiness; let the whole earth stand in awe of him.", ref: "Psalm xcvi. 9." },
  { season: "any", text: "Let the words of my mouth, and the meditation of my heart, be alway acceptable in thy sight, O LORD, my strength and my redeemer.", ref: "Psalm xix. 14, 15." },
  { season: "advent", text: "Watch ye, for ye know not when the master of the house cometh, at even, or at midnight, or at the cock-crowing, or in the morning: lest coming suddenly he find you sleeping.", ref: "St. Mark xiii. 35, 36." },
  { season: "christmas", text: "Behold, the tabernacle of God is with men, and he will dwell with them, and they shall be his people, and God himself shall be with them, and be their God.", ref: "Rev. xxi. 3." },
  { season: "epiphany", text: "And the Gentiles shall come to thy light, and kings to the brightness of thy rising.", ref: "Isaiah lx. 3." },
  { season: "lent", text: "I acknowledge my transgressions: and my sin is ever before me.", ref: "Psalm li. 3." },
  { season: "lent", text: "To the Lord our God belong mercies and forgivenesses, though we have rebelled against him; neither have we obeyed the voice of the LORD our God, to walk in his laws which he set before us.", ref: "Dan. ix. 9, 10." },
  { season: "lent", text: "If we say that we have no sin, we deceive ourselves, and the truth is not in us; but if we confess our sins, God is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.", ref: "1 St. John i. 8, 9." },
  { season: "good-friday", text: "All we like sheep have gone astray; we have turned every one to his own way; and the LORD hath laid on him the iniquity of us all.", ref: "Isaiah liii. 6." },
  { season: "easter", text: "Thanks be to God, which giveth us the victory through our Lord Jesus Christ.", ref: "1 Cor. xv. 57." },
  { season: "easter", text: "If ye then be risen with Christ, seek those things which are above, where Christ sitteth on the right hand of God.", ref: "Col. iii. 1." },
  { season: "ascension", text: "Christ is not entered into the holy places made with hands, which are the figures of the true; but into heaven itself, now to appear in the presence of God for us.", ref: "Heb. ix. 24." },
  { season: "whitsun", text: "There is a river, the streams whereof shall make glad the city of God, the holy place of the tabernacles of the Most High.", ref: "Psalm xlvi. 4." },
  { season: "whitsun", text: "The Spirit and the bride say, Come. And let him that heareth say, Come. And let him that is athirst come. And whosoever will, let him take the water of life freely.", ref: "Rev. xxii. 17." },
  { season: "trinity", text: "Holy, holy, holy, is the LORD of hosts: the whole earth is full of his glory.", ref: "Isaiah vi. 3." },
];

export const SENTENCES = SENTENCES_MP;

export function sentencesFor(office: "mp" | "ep", occasion: SentenceOccasion): Sentence[] {
  const all = office === "ep" ? SENTENCES_EP : SENTENCES_MP;
  if (occasion !== "any") {
    const seasonal = all.filter((s) => s.season === occasion);
    if (seasonal.length) return seasonal;
  }
  return all.filter((s) => s.season === "any");
}

export function rotateIndex(key: string, n: number): number {
  if (n <= 0) return 0;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % n;
}

/**
 * The directions printed in the order of service, with each office's own wording
 * where they differ. They direct and are not said, so the settings may hide them.
 */
export const RUBRICS = {
  sentences: {
    mp: "The Minister shall begin the Morning Prayer by reading one or more of the following Sentences of Scripture.",
    ep: "The Minister shall begin the Evening Prayer by reading one or more of the following Sentences of Scripture.",
  },
  ministerShallSay: "Then the Minister shall say,",
  confession: "A General Confession. To be said by the whole Congregation, after the Minister, all kneeling.",
  absolution:
    "The Declaration of Absolution, or Remission of Sins. To be made by the Priest alone, standing; the People still kneeling.",
  lordsPrayer: {
    mp: "Then the Minister shall kneel, and say the Lord’s Prayer; the People still kneeling, and repeating it with him, both here, and wheresoever else it is used in Divine Service.",
    ep: "Then the Minister shall kneel, and say the Lord’s Prayer; the People still kneeling, and repeating it with him.",
  },
  veniteOmitted: "On Ash Wednesday and Good Friday the Venite may be omitted.",
  thanksgivingCanticle: "Instead of the Venite, the following shall be said or sung.",
  paschaNostrum:
    "At Morning Prayer, instead of the Venite, the following shall be said, and may be said throughout the Octave.",
  venite: "Then shall be said or sung the following Canticle.",
  gloriaInExcelsis:
    "At the end of the whole portion or Selection of Psalms for the day, shall be sung or said the Gloria Patri, or else the Gloria in excelsis.",
  creed:
    "Then shall be said the Apostles’ Creed by the Minister and the People, standing. Or the Creed commonly called the Nicene.",
  prayers:
    "And after that, these Prayers following, the People devoutly kneeling; the Minister first pronouncing,",
  lordsPrayerAgain: "Here, if it hath not already been said, shall follow the Lord’s Prayer.",
  collectOfTheEve:
    "The Collect appointed for any Sunday or other Feast may be used at the Evening Service of the day before.",
  afterCollects:
    "After the third Collect, the following Prayers shall be omitted here when the Litany is said. The Litany, or the Penitential Office, or both, may be used at this place.",
} as const;

/** Where the hymn from the Hymnal is sung. */
export const HYMN_RUBRIC = {
  mp: "Here may be sung a Hymn, before Benedictus.",
  ep: "Here may be sung a Hymn, before Magnificat.",
} as const;

/** Printed at the end of the office, whether or not the directions are shown. */
export const OFFICE_ENDS = {
  mp: "Here endeth the Order of Morning Prayer.",
  ep: "Here endeth the Order of Evening Prayer.",
} as const;

export const EXHORTATION =
  "DEARLY beloved brethren, the Scripture moveth us, in sundry places, to acknowledge and confess our manifold sins and wickedness; and that we should not dissemble nor cloak them before the face of Almighty God our heavenly Father; but confess them with an humble, lowly, penitent, and obedient heart; to the end that we may obtain forgiveness of the same, by his infinite goodness and mercy. And although we ought, at all times, humbly to acknowledge our sins before God; yet ought we chiefly so to do, when we assemble and meet together to render thanks for the great benefits that we have received at his hands, to set forth his most worthy praise, to hear his most holy Word, and to ask those things which are requisite and necessary, as well for the body as the soul. Wherefore I pray and beseech you, as many as are here present, to accompany me with a pure heart, and humble voice, unto the throne of the heavenly grace, saying—";

export const SHORT_EXHORTATION = "LET us humbly confess our sins unto Almighty God.";

/**
 * 1928, the leave to pass from the Sentences directly to the Versicles when
 * the Confession and Absolution are omitted, deferring the Lord's Prayer to
 * the Prayers after the Creed. Morning Prayer p. 5; Evening Prayer p. 21.
 */
export const PASS_TO_VERSICLES_RUBRIC = {
  mp: "And Note, that when the Confession and Absolution are omitted, the Minister may, after the Sentences, pass to the Versicles, O Lord, open thou our lips, etc., in which case the Lord’s Prayer shall be said with the other prayers, immediately after The Lord be with you, etc., and before the Versicles and Responses which follow, or, in the Litany, as there appointed.",
  ep: "And NOTE, that when the Confession and Absolution are omitted, the Minister may, after the Sentences, pass to the Versicles, O Lord, open thou our lips, etc., in which case the Lord’s Prayer shall be said with the other prayers, immediately after The Lord be with you, etc., and before the Versicles and Responses which follow.",
} as const;

/** 1928, Evening Prayer, p. 26: the leave to omit one of the Lessons. */
export const OMIT_LESSON_RUBRIC_EP =
  "But, NOTE, That the Minister, at his discretion, may omit one of the Lessons in Evening Prayer, the Lesson read being followed by one of the Evening Canticles.";

/** 1928, after the Collects: the leave to end the office here. */
export const END_OFFICE_RUBRIC = {
  mp: "The Minister may here end the Morning Prayer with such general intercessions taken out of this Book, as he shall think fit, or with the Grace.",
  ep: "The Minister may here end the Evening Prayer with such Prayer, or Prayers, taken out of this Book, as he shall think fit.",
} as const;

/** The shorter office's pause before the Grace. A direction, not a prayer. */
export const REFLECTION = "Here may be kept a time of silence for reflection.";

export const CONFESSION =
  "ALMIGHTY and most merciful Father; We have erred, and strayed from thy ways like lost sheep. We have followed too much the devices and desires of our own hearts. We have offended against thy holy laws. We have left undone those things which we ought to have done; And we have done those things which we ought not to have done; And there is no health in us. But thou, O Lord, have mercy upon us, miserable offenders. Spare thou those, O God, who confess their faults. Restore thou those who are penitent; According to thy promises declared unto mankind in Christ Jesus our Lord. And grant, O most merciful Father, for his sake; That we may hereafter live a godly, righteous, and sober life, To the glory of thy holy Name. Amen.";

export const ABSOLUTION =
  "ALMIGHTY God, the Father of our Lord Jesus Christ, who desireth not the death of a sinner, but rather that he may turn from his wickedness and live, hath given power, and commandment, to his Ministers, to declare and pronounce to his people, being penitent, the Absolution and Remission of their sins. He pardoneth and absolveth all those who truly repent, and unfeignedly believe his holy Gospel.\n\nWherefore let us beseech him to grant us true repentance, and his Holy Spirit, that those things may please him which we do at this present; and that the rest of our life hereafter may be pure and holy; so that at the last we may come to his eternal joy; through Jesus Christ our Lord. Amen.";

/**
 * When there is no Priest. The Absolution is "to be made by the Priest alone", so a lay
 * reader says instead the Collect for the Twenty-first Sunday after Trinity, a prayer for
 * pardon that pronounces none. The 1928 book prints no rubric for it; this is the custom.
 */
export const LAY_COLLECT =
  "GRANT, we beseech thee, merciful Lord, to thy faithful people pardon and peace, that they may be cleansed from all their sins, and serve thee with a quiet mind; through Jesus Christ our Lord. Amen.";

export const LAY_COLLECT_RUBRIC =
  "When no Priest is present, this Collect is said in place of the Absolution, all kneeling.";

/**
 * The salutation before the Prayers. "The Lord be with you" is a Priest's greeting, and a
 * lay reader says instead the versicle that has long stood in its place in the offices.
 */
export const SALUTATION = { min: "The Lord be with you.", ans: "And with thy spirit." };
export const LAY_SALUTATION = { min: "O Lord, hear our prayer.", ans: "And let our cry come unto thee." };

export const LET_US_PRAY = "Let us pray.";

export const LORDS_PRAYER =
  "OUR Father, who art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done, On earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive those who trespass against us. And lead us not into temptation, But deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.";

export const APOSTLES_CREED =
  "I BELIEVE in God the Father Almighty, Maker of heaven and earth:\n\nAnd in Jesus Christ his only Son our Lord: Who was conceived by the Holy Ghost, Born of the Virgin Mary: Suffered under Pontius Pilate, Was crucified, dead, and buried: He descended into hell; The third day he rose again from the dead: He ascended into heaven, And sitteth on the right hand of God the Father Almighty: From thence he shall come to judge the quick and the dead.\n\nI believe in the Holy Ghost: The holy Catholic Church; The Communion of Saints: The Forgiveness of sins: The Resurrection of the body: And the Life everlasting. Amen.";

export const NICENE_CREED =
  "I BELIEVE in one God the Father Almighty, Maker of heaven and earth, And of all things visible and invisible:\n\nAnd in one Lord Jesus Christ, the only-begotten Son of God; Begotten of his Father before all worlds, God of God, Light of Light, Very God of very God; Begotten, not made; Being of one substance with the Father; By whom all things were made: Who for us men and for our salvation came down from heaven, And was incarnate by the Holy Ghost of the Virgin Mary, And was made man: And was crucified also for us under Pontius Pilate; He suffered and was buried: And the third day he rose again according to the Scriptures: And ascended into heaven, And sitteth on the right hand of the Father: And he shall come again, with glory, to judge both the quick and the dead; Whose kingdom shall have no end.\n\nAnd I believe in the Holy Ghost, The Lord, and Giver of Life, Who proceedeth from the Father and the Son; Who with the Father and the Son together is worshipped and glorified; Who spake by the Prophets: And I believe one Catholic and Apostolic Church: I acknowledge one Baptism for the remission of sins: And I look for the Resurrection of the dead: And the Life of the world to come. Amen.";

export const GLORIA_PATRI = "Glory be to the Father, and to the Son, and to the Holy Ghost; As it was in the beginning, is now, and ever shall be, world without end. Amen.";

/** 1928 BCP Evening Prayer: may be said at the end of the whole portion of the Psalms. */
export const GLORIA_IN_EXCELSIS = [
  "GLORY be to God on high, and on earth peace, good will towards men. We praise thee, we bless thee, we worship thee, we glorify thee, we give thanks to thee for thy great glory, O Lord God, heavenly King, God the Father Almighty.",
  "O Lord, the only-begotten Son, Jesus Christ; O Lord God, Lamb of God, Son of the Father, that takest away the sins of the world, have mercy upon us. Thou that takest away the sins of the world, receive our prayer. Thou that sittest at the right hand of God the Father, have mercy upon us.",
  "For thou only art holy; thou only art the Lord; thou only, O Christ, with the Holy Ghost, art most high in the glory of God the Father. Amen.",
];

export type Suffrage = { min: string; ans: string };

/** 1928, both offices: the versicles after the Lord's Prayer. */
export const OPENING_VERSICLES: Suffrage[] = [
  { min: "O Lord, open thou our lips.", ans: "And our mouth shall show forth thy praise." },
  {
    min: "Glory be to the Father, and to the Son, and to the Holy Ghost;",
    ans: "As it was in the beginning, is now, and ever shall be, world without end. Amen.",
  },
  { min: "Praise ye the Lord.", ans: "The Lord’s Name be praised." },
];

/** 1928 Morning Prayer: the two versicles after the Creed. */
export const SUFFRAGES_MP: Suffrage[] = [
  { min: "O Lord, show thy mercy upon us.", ans: "And grant us thy salvation." },
  { min: "O God, make clean our hearts within us.", ans: "And take not thy Holy Spirit from us." },
];

/** 1928 Evening Prayer: the full suffrages. */
export const SUFFRAGES_EP: Suffrage[] = [
  { min: "O Lord, show thy mercy upon us.", ans: "And grant us thy salvation." },
  { min: "O Lord, save the State.", ans: "And mercifully hear us when we call upon thee." },
  { min: "Endue thy Ministers with righteousness.", ans: "And make thy chosen people joyful." },
  { min: "O Lord, save thy people.", ans: "And bless thine inheritance." },
  { min: "Give peace in our time, O Lord.", ans: "For it is thou, Lord, only, that makest us dwell in safety." },
  { min: "O God, make clean our hearts within us.", ans: "And take not thy Holy Spirit from us." },
];

export const VENITE = [
  "O COME, let us sing unto the LORD; * let us heartily rejoice in the strength of our salvation.",
  "Let us come before his presence with thanksgiving; * and show ourselves glad in him with psalms.",
  "For the LORD is a great God; * and a great King above all gods.",
  "In his hand are all the corners of the earth; * and the strength of the hills is his also.",
  "The sea is his, and he made it; * and his hands prepared the dry land.",
  "O come, let us worship and fall down, * and kneel before the LORD our Maker.",
  "For he is the Lord our God; * and we are the people of his pasture, and the sheep of his hand.",
  "O worship the LORD in the beauty of holiness; * let the whole earth stand in awe of him.",
  "For he cometh, for he cometh to judge the earth; * and with righteousness to judge the world, and the peoples with his truth.",
];

export type VeniteAntiphon = { id: string; occasion: string; text: string };

/** 1928 BCP: immediately before the Venite. Said again after its Gloria Patri. */
export const VENITE_ANTIPHONS: Record<string, VeniteAntiphon> = {
  advent: {
    id: "advent",
    occasion: "On the Sundays in Advent.",
    text: "Our King and Saviour draweth nigh; * O come, let us adore him.",
  },
  christmas: {
    id: "christmas",
    occasion: "On Christmas Day and until the Epiphany.",
    text: "Alleluia. Unto us a child is born; * O come, let us adore him. Alleluia.",
  },
  epiphany: {
    id: "epiphany",
    occasion: "On the Epiphany and seven days after, and on the Feast of the Transfiguration.",
    text: "The Lord hath manifested forth his glory; * O come, let us adore him.",
  },
  easter: {
    id: "easter",
    occasion: "On Monday in Easter Week, and until Ascension Day.",
    text: "Alleluia. The Lord is risen indeed; * O come, let us adore him. Alleluia.",
  },
  ascension: {
    id: "ascension",
    occasion: "On Ascension Day and until Whitsunday.",
    text: "Alleluia. Christ the Lord ascendeth into heaven; * O come, let us adore him. Alleluia.",
  },
  whitsun: {
    id: "whitsun",
    occasion: "On Whitsunday and six days after.",
    text: "Alleluia. The Spirit of the Lord filleth the world; * O come, let us adore him. Alleluia.",
  },
  trinity: {
    id: "trinity",
    occasion: "On Trinity Sunday.",
    text: "Father, Son, and Holy Ghost, one God; * O come, let us adore him.",
  },
  incarnation: {
    id: "incarnation",
    occasion: "On the Purification, and the Annunciation.",
    text: "The Word was made flesh, and dwelt among us; * O come, let us adore him.",
  },
  saints: {
    id: "saints",
    occasion: "On other Festivals for which a proper Epistle and Gospel are ordered.",
    text: "The Lord is glorious in his saints; * O come, let us adore him.",
  },
};

export const PASCHA_NOSTRUM = [
  "CHRIST our Passover is sacrificed for us: * therefore let us keep the feast,",
  "Not with old leaven, neither with the leaven of malice and wickedness; * but with the unleavened bread of sincerity and truth.  1 Cor. v. 7.",
  "CHRIST being raised from the dead dieth no more; * death hath no more dominion over him.",
  "For in that he died, he died unto sin once: * but in that he liveth, he liveth unto God.",
  "Likewise reckon ye also yourselves to be dead indeed unto sin, * but alive unto God through Jesus Christ our Lord.  Rom. vi. 9.",
  "CHRIST is risen from the dead, * and become the first-fruits of them that slept.",
  "For since by man came death, * by man came also the resurrection of the dead.",
  "For as in Adam all die, * even so in Christ shall all be made alive.  1 Cor. xv. 20.",
];

/** 1928 BCP, Thanksgiving Day: "Instead of the Venite, the following shall be said or sung." */
export const THANKSGIVING_CANTICLE = [
  "O PRAISE the LORD, for it is a good thing to sing praises unto our God; * yea, a joyful and pleasant thing it is to be thankful.",
  "The LORD doth build up Jerusalem, * and gather together the outcasts of Israel.",
  "He healeth those that are broken in heart, * and giveth medicine to heal their sickness.",
  "O sing unto the LORD with thanksgiving; * sing praises upon the harp unto our God:",
  "Who covereth the heaven with clouds, and prepareth rain for the earth; * and maketh the grass to grow upon the mountains, and herb for the use of men;",
  "Who giveth fodder unto the cattle, * and feedeth the young ravens that call upon him.",
  "Praise the LORD, O Jerusalem; * praise thy God, O Sion.",
  "For he hath made fast the bars of thy gates, * and hath blessed thy children within thee.",
  "He maketh peace in thy borders, * and filleth thee with the flour of wheat.",
];

export const TE_DEUM = [
  "WE praise thee, O God; we acknowledge thee to be the Lord.",
  "All the earth doth worship thee, the Father everlasting.",
  "To thee all Angels cry aloud; the Heavens, and all the Powers therein;",
  "To thee Cherubim and Seraphim continually do cry,",
  "Holy, Holy, Holy, Lord God of Sabaoth;",
  "Heaven and earth are full of the Majesty of thy glory.",
  "The glorious company of the Apostles praise thee.",
  "The goodly fellowship of the Prophets praise thee.",
  "The noble army of Martyrs praise thee.",
  "The holy Church throughout all the world doth acknowledge thee;",
  "The Father, of an infinite Majesty; Thine adorable, true, and only Son;",
  "Also the Holy Ghost, the Comforter.",
  "THOU art the King of Glory, O Christ.",
  "Thou art the everlasting Son of the Father.",
  "When thou tookest upon thee to deliver man, thou didst humble thyself to be born of a Virgin.",
  "When thou hadst overcome the sharpness of death, thou didst open the Kingdom of Heaven to all believers.",
  "Thou sittest at the right hand of God, in the glory of the Father.",
  "We believe that thou shalt come to be our Judge.",
  "We therefore pray thee, help thy servants, whom thou hast redeemed with thy precious blood.",
  "Make them to be numbered with thy Saints, in glory everlasting.",
  "O LORD, save thy people, and bless thine heritage.",
  "Govern them, and lift them up for ever.",
  "Day by day we magnify thee;",
  "And we worship thy Name ever, world without end.",
  "Vouchsafe, O Lord, to keep us this day without sin.",
  "O Lord, have mercy upon us, have mercy upon us.",
  "O Lord, let thy mercy be upon us, as our trust is in thee.",
  "O Lord, in thee have I trusted; let me never be confounded.",
];

export const BENEDICTUS_ES = [
  "BLESSED art thou, O Lord God of our fathers; * praised and exalted above all for ever.",
  "Blessed art thou for the Name of thy Majesty; * praised and exalted above all for ever.",
  "Blessed art thou in the temple of thy holiness; * praised and exalted above all for ever.",
  "Blessed art thou that beholdest the depths, and dwellest between the Cherubim: * praised and exalted above all for ever.",
  "Blessed art thou on the glorious throne of thy Kingdom: * praised and exalted above all for ever.",
  "Blessed art thou in the firmament of heaven: * praised and exalted above all for ever.",
];

export const BENEDICITE = [
  "O ALL ye Works of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Angels of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Heavens, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Waters that be above the firmament, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Powers of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Sun and Moon, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Stars of Heaven, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Showers and Dew, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Winds of God, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Fire and Heat, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Winter and Summer, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Dews and Frosts, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Frost and Cold, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Ice and Snow, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Nights and Days, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Light and Darkness, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Lightnings and Clouds, bless ye the Lord: * praise him, and magnify him for ever.",
  "O let the Earth bless the Lord: * yea, let it praise him, and magnify him for ever.",
  "O ye Mountains and Hills, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Green Things upon the earth, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Wells, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Seas and Floods, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Whales, and all that move in the waters, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Fowls of the air, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Beasts and Cattle, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Children of Men, bless ye the Lord: * praise him, and magnify him for ever.",
  "O let Israel bless the Lord: * praise him, and magnify him for ever.",
  "O ye Priests of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Servants of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Spirits and Souls of the Righteous, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye holy and humble Men of heart, bless ye the Lord: * praise him, and magnify him for ever.",
  "LET us bless the Father, and the Son, and the Holy Ghost: * praise him, and magnify him for ever.",
];

export const BENEDICTUS = [
  "BLESSED be the Lord God of Israel; * for he hath visited and redeemed his people;",
  "And hath raised up a mighty salvation for us, * in the house of his servant David;",
  "As he spake by the mouth of his holy Prophets, * which have been since the world began;",
  "That we should be saved from our enemies, * and from the hand of all that hate us.",
  "To perform the mercy promised to our forefathers, * and to remember his holy covenant;",
  "To perform the oath which he sware to our forefather Abraham, * that he would give us;",
  "That we being delivered out of the hand of our enemies * might serve him without fear;",
  "In holiness and righteousness before him, * all the days of our life.",
  "And thou, child, shalt be called the prophet of the Highest: * for thou shalt go before the face of the Lord to prepare his ways;",
  "To give knowledge of salvation unto his people * for the remission of their sins,",
  "Through the tender mercy of our God; * whereby the day-spring from on high hath visited us;",
  "To give light to them that sit in darkness, and in the shadow of death, * and to guide our feet into the way of peace.",
];

export const JUBILATE = [
  "O BE joyful in the LORD, all ye lands: * serve the LORD with gladness, and come before his presence with a song.",
  "Be ye sure that the LORD he is God; it is he that hath made us, and not we ourselves; * we are his people, and the sheep of his pasture.",
  "O go your way into his gates with thanksgiving, and into his courts with praise; * be thankful unto him, and speak good of his Name.",
  "For the LORD is gracious, his mercy is everlasting; * and his truth endureth from generation to generation.",
];

export const MAGNIFICAT = [
  "MY soul doth magnify the Lord, * and my spirit hath rejoiced in God my Saviour.",
  "For he hath regarded * the lowliness of his handmaiden.",
  "For behold, from henceforth * all generations shall call me blessed.",
  "For he that is mighty hath magnified me; * and holy is his Name.",
  "And his mercy is on them that fear him * throughout all generations.",
  "He hath showed strength with his arm; * he hath scattered the proud in the imagination of their hearts.",
  "He hath put down the mighty from their seat, * and hath exalted the humble and meek.",
  "He hath filled the hungry with good things; * and the rich he hath sent empty away.",
  "He remembering his mercy hath holpen his servant Israel; * as he promised to our forefathers, Abraham and his seed, for ever.",
];

export const CANTATE = [
  "O SING unto the LORD a new song; * for he hath done marvellous things.",
  "With his own right hand, and with his holy arm, * hath he gotten himself the victory.",
  "The LORD declared his salvation; * his righteousness hath he openly showed in the sight of the heathen.",
  "He hath remembered his mercy and truth toward the house of Israel; * and all the ends of the world have seen the salvation of our God.",
  "Show yourselves joyful unto the LORD, all ye lands; * sing, rejoice, and give thanks.",
  "Praise the LORD upon the harp; * sing to the harp with a psalm of thanksgiving.",
  "With trumpets also and shawms, * O show yourselves joyful before the LORD, the King.",
  "Let the sea make a noise, and all that therein is; * the round world, and they that dwell therein.",
  "Let the floods clap their hands, and let the hills be joyful together before the LORD; * for he cometh to judge the earth.",
  "With righteousness shall he judge the world, * and the peoples with equity.",
];

export const BONUM_EST = [
  "IT is a good thing to give thanks unto the LORD, * and to sing praises unto thy Name, O Most Highest;",
  "To tell of thy loving-kindness early in the morning, * and of thy truth in the night season;",
  "Upon an instrument of ten strings, and upon the lute; * upon a loud instrument, and upon the harp.",
  "For thou, LORD, hast made me glad through thy works; * and I will rejoice in giving praise for the operations of thy hands.",
];

export const NUNC_DIMITTIS = [
  "LORD, now lettest thou thy servant depart in peace, * according to thy word.",
  "For mine eyes have seen * thy salvation,",
  "Which thou hast prepared * before the face of all people;",
  "To be a light to lighten the Gentiles, * and to be the glory of thy people Israel.",
];

export const DEUS_MISEREATUR = [
  "GOD be merciful unto us, and bless us, * and show us the light of his countenance, and be merciful unto us;",
  "That thy way may be known upon earth, * thy saving health among all nations.",
  "Let the peoples praise thee, O God; * yea, let all the peoples praise thee.",
  "O let the nations rejoice and be glad; * for thou shalt judge the folk righteously, and govern the nations upon earth.",
  "Let the peoples praise thee, O God; * yea, let all the peoples praise thee.",
  "Then shall the earth bring forth her increase; * and God, even our own God, shall give us his blessing.",
  "God shall bless us; * and all the ends of the world shall fear him.",
];

export const BENEDIC_ANIMA_MEA = [
  "PRAISE the LORD, O my soul; * and all that is within me, praise his holy Name.",
  "Praise the LORD, O my soul, * and forget not all his benefits:",
  "Who forgiveth all thy sin, * and healeth all thine infirmities;",
  "Who saveth thy life from destruction, * and crowneth thee with mercy and loving-kindness.",
  "O praise the LORD, ye angels of his, ye that excel in strength; * ye that fulfil his commandment, and hearken unto the voice of his word.",
  "O praise the LORD, all ye his hosts; * ye servants of his that do his pleasure.",
  "O speak good of the LORD, all ye works of his, in all places of his dominion: * praise thou the LORD, O my soul.",
];

/** The Canticles after the Lessons. `label` is the short name, where there is a choice. */
export const CANTICLES = {
  "te-deum": { label: "Te Deum", title: "Te Deum laudamus", lines: TE_DEUM, gloria: false },
  "benedictus-es": { label: "Benedictus es", title: "Benedictus es, Domine", lines: BENEDICTUS_ES, gloria: true },
  benedicite: { label: "Benedicite", title: "Benedicite, omnia opera Domini", lines: BENEDICITE, gloria: false },
  benedictus: { label: "Benedictus", title: "Benedictus", lines: BENEDICTUS, gloria: true },
  jubilate: { label: "Jubilate Deo", title: "Jubilate Deo", lines: JUBILATE, gloria: true },
  magnificat: { label: "Magnificat", title: "Magnificat", lines: MAGNIFICAT, gloria: true },
  cantate: { label: "Cantate Domino", title: "Cantate Domino", lines: CANTATE, gloria: true },
  bonum: { label: "Bonum est", title: "Bonum est confiteri", lines: BONUM_EST, gloria: true },
  nunc: { label: "Nunc dimittis", title: "Nunc dimittis", lines: NUNC_DIMITTIS, gloria: true },
  deus: { label: "Deus misereatur", title: "Deus misereatur", lines: DEUS_MISEREATUR, gloria: true },
  benedic: { label: "Benedic, anima mea", title: "Benedic, anima mea", lines: BENEDIC_ANIMA_MEA, gloria: true },
} as const;

export const COLLECT_PEACE_MP =
  "O GOD, who art the author of peace and lover of concord, in knowledge of whom standeth our eternal life, whose service is perfect freedom; Defend us thy humble servants in all assaults of our enemies; that we, surely trusting in thy defence, may not fear the power of any adversaries, through the might of Jesus Christ our Lord. Amen.";

export const COLLECT_GRACE =
  "O LORD, our heavenly Father, Almighty and everlasting God, who hast safely brought us to the beginning of this day; Defend us in the same with thy mighty power; and grant that this day we fall into no sin, neither run into any kind of danger; but that all our doings, being ordered by thy governance, may be righteous in thy sight; through Jesus Christ our Lord. Amen.";

export const COLLECT_PEACE_EP =
  "O GOD, from whom all holy desires, all good counsels, and all just works do proceed; Give unto thy servants that peace which the world cannot give; that our hearts may be set to obey thy commandments, and also that by thee, we, being defended from the fear of our enemies, may pass our time in rest and quietness; through the merits of Jesus Christ our Saviour. Amen.";

export const COLLECT_AID =
  "LIGHTEN our darkness, we beseech thee, O Lord; and by thy great mercy defend us from all perils and dangers of this night; for the love of thy only Son, our Saviour, Jesus Christ. Amen.";

export const PRAYER_PRESIDENT =
  "O LORD, our heavenly Father, the high and mighty Ruler of the universe, who dost from thy throne behold all the dwellers upon earth; Most heartily we beseech thee, with thy favour to behold and bless thy servant THE PRESIDENT OF THE UNITED STATES, and all others in authority; and so replenish them with the grace of thy Holy Spirit, that they may always incline to thy will, and walk in thy way. Endue them plenteously with heavenly gifts; grant them in health and prosperity long to live; and finally, after this life, to attain everlasting joy and felicity; through Jesus Christ our Lord. Amen.";

export const PRAYER_PRESIDENT_GOVERNOR =
  "O LORD our Governor, whose glory is in all the world; We commend this nation to thy merciful care, that being guided by thy Providence, we may dwell secure in thy peace. Grant to THE PRESIDENT OF THE UNITED STATES, and to all in Authority, wisdom and strength to know and to do thy will. Fill them with the love of truth and righteousness; and make them ever mindful of their calling to serve this people in thy fear; through Jesus Christ our Lord, who liveth and reigneth with thee and the Holy Ghost, one God, world without end. Amen.";

export const PRAYER_PRESIDENT_EP =
  "ALMIGHTY God, whose kingdom is everlasting and power infinite; Have mercy upon this whole land; and so rule the hearts of thy servants THE PRESIDENT OF THE UNITED STATES, The Governor of this State, and all others in authority, that they, knowing whose ministers they are, may above all things seek thy honour and glory; and that we and all the People, duly considering whose authority they bear, may faithfully and obediently honour them, according to thy blessed Word and ordinance; through Jesus Christ our Lord, who with thee and the Holy Ghost liveth and reigneth ever, one God, world without end. Amen.";

export const PRAYER_CLERGY =
  "ALMIGHTY and everlasting God, from whom cometh every good and perfect gift; Send down upon our Bishops, and other Clergy, and upon the Congregations committed to their charge, the healthful Spirit of thy grace; and, that they may truly please thee, pour upon them the continual dew of thy blessing. Grant this, O Lord, for the honour of our Advocate and Mediator, Jesus Christ. Amen.";

/**
 * A prayer printed in 1928 with a bracketed clause, said only when the occasion
 * arises. The asterisk on the clause points to the note in the margin, which
 * says when. `clause` is printed in brackets between `before` and `after`. When
 * the reader keeps a list, `lead` and the list are printed there instead.
 */
export type BracketedPrayer = {
  before: string;
  clause: string;
  lead: string;
  after: string;
  note: string;
};

/** The prayer as one line of text, the clause in its brackets, as the book prints it. */
export function prayerText(p: BracketedPrayer): string {
  return `${p.before} [${p.clause}] ${p.after}`;
}

export const PRAYER_ALL_CONDITIONS: BracketedPrayer = {
  before:
    "O GOD, the Creator and Preserver of all mankind, we humbly beseech thee for all sorts and conditions of men; that thou wouldest be pleased to make thy ways known unto them, thy saving health unto all nations. More especially we pray for thy holy Church universal; that it may be so guided and governed by thy good Spirit, that all who profess and call themselves Christians may be led into the way of truth, and hold the faith in unity of spirit, in the bond of peace, and in righteousness of life. Finally, we commend to thy fatherly goodness all those who are any ways afflicted, or distressed, in mind, body, or estate;",
  clause: "especially those for whom our prayers are desired;",
  lead: "especially",
  after:
    "that it may please thee to comfort and relieve them, according to their several necessities; giving them patience under their sufferings, and a happy issue out of all their afflictions. And this we beg for Jesus Christ’s sake. Amen.",
  note: "This may be said when any desire the prayers of the Congregation.",
};

export const GENERAL_THANKSGIVING: BracketedPrayer = {
  before:
    "ALMIGHTY God, Father of all mercies, we, thine unworthy servants, do give thee most humble and hearty thanks for all thy goodness and loving-kindness to us, and to all men;",
  clause:
    "particularly to those who desire now to offer up their praises and thanksgivings for thy late mercies vouchsafed unto them.",
  lead: "particularly for",
  after:
    "We bless thee for our creation, preservation, and all the blessings of this life; but above all, for thine inestimable love in the redemption of the world by our Lord Jesus Christ; for the means of grace, and for the hope of glory. And, we beseech thee, give us that due sense of all thy mercies, that our hearts may be unfeignedly thankful; and that we show forth thy praise, not only with our lips, but in our lives, by giving up our selves to thy service, and by walking before thee in holiness and righteousness all our days; through Jesus Christ our Lord, to whom, with thee and the Holy Ghost, be all honour and glory, world without end. Amen.",
  note: "This may be said when any desire to return thanks for mercies vouchsafed to them.",
};

export const CHRYSOSTOM =
  "ALMIGHTY God, who hast given us grace at this time with one accord to make our common supplications unto thee; and dost promise that when two or three are gathered together in thy Name thou wilt grant their requests; Fulfil now, O Lord, the desires and petitions of thy servants, as may be most expedient for them; granting us in this world knowledge of thy truth, and in the world to come life everlasting. Amen.";

export const GRACE =
  "THE grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen.";
