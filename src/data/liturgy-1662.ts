/**
 * Authentic historic 1662 Book of Common Prayer (Sealed Book) texts for
 * Morning and Evening Prayer, plus the public-domain 1789/1928 American BCP
 * Prayer for Congress for the US civil-prayers option.
 *
 * Half-verse pointing on Venite, Easter Anthems, Canticles, and Quicunque Vult
 * uses ` * ` to match the Coverdale Psalter and 1928 canticles across the app.
 */

import type { StatePrayersId } from "../lib/office/types";
import type { BracketedPrayer, Suffrage } from "./liturgy";

export type OpeningSentence = { text: string; ref: string };

export type Canticle = {
  label: string;
  title: string;
  lines: readonly string[];
  gloria: boolean;
};

export type Canticle1662Id =
  | "te-deum"
  | "benedicite"
  | "benedictus"
  | "jubilate"
  | "magnificat"
  | "cantate"
  | "nunc"
  | "deus";

export const OFFICE_TITLES_1662 = {
  mp: "The Order for Morning Prayer",
  ep: "The Order for Evening Prayer",
} as const;

export const OFFICE_ENDS_1662 = {
  mp: "Here endeth the Order of Morning Prayer throughout the Year.",
  ep: "Here endeth the Order of Evening Prayer throughout the Year.",
} as const;

/** 1662 BCP: eleven penitential Sentences shared by Morning and Evening Prayer. */
export const SENTENCES_1662: readonly OpeningSentence[] = [
  {
    text: "When the wicked man turneth away from his wickedness that he hath committed, and doeth that which is lawful and right, he shall save his soul alive.",
    ref: "Ezek. xviii. 27.",
  },
  {
    text: "I acknowledge my transgressions, and my sin is ever before me.",
    ref: "Psalm li. 3.",
  },
  {
    text: "Hide thy face from my sins, and blot out all mine iniquities.",
    ref: "Psalm li. 9.",
  },
  {
    text: "The sacrifices of God are a broken spirit: a broken and a contrite heart, O God, thou wilt not despise.",
    ref: "Psalm li. 17.",
  },
  {
    text: "Rend your heart, and not your garments, and turn unto the Lord your God: for he is gracious and merciful, slow to anger, and of great kindness, and repenteth him of the evil.",
    ref: "Joel ii. 13.",
  },
  {
    text: "To the Lord our God belong mercies and forgivenesses, though we have rebelled against him: neither have we obeyed the voice of the Lord our God, to walk in his laws which he set before us.",
    ref: "Dan. ix. 9, 10.",
  },
  {
    text: "O Lord, correct me, but with judgement; not in thine anger, lest thou bring me to nothing.",
    ref: "Jer. x. 24; Psalm vi. 1.",
  },
  {
    text: "Repent ye; for the Kingdom of heaven is at hand.",
    ref: "St. Matth. iii. 2.",
  },
  {
    text: "I will arise, and go to my father, and will say unto him, Father, I have sinned against heaven, and before thee, and am no more worthy to be called thy son.",
    ref: "St. Luke xv. 18, 19.",
  },
  {
    text: "Enter not into judgement with thy servant, O Lord; for in thy sight shall no man living be justified.",
    ref: "Psalm cxliii. 2.",
  },
  {
    text: "If we say that we have no sin, we deceive ourselves, and the truth is not in us: but, if we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.",
    ref: "1 St. John i. 8, 9.",
  },
];

/** 1662 BCP directions for Morning and Evening Prayer. */
export const RUBRICS_1662 = {
  sentences: {
    mp: "At the beginning of Morning Prayer the Minister shall read with a loud voice some one or more of these Sentences of the Scriptures that follow. And then he shall say that which is written after the said Sentences.",
    ep: "At the beginning of Evening Prayer the Minister shall read with a loud voice some one or more of these Sentences of the Scriptures that follow. And then he shall say that which is written after the said Sentences.",
  },
  exhortation: "Then shall the Minister say,",
  ministerShallSay: "Then shall the Minister say,",
  confession:
    "A general Confession to be said of the whole Congregation after the Minister, all kneeling.",
  absolution:
    "The Absolution, or Remission of sins, to be pronounced by the Priest alone, standing; the people still kneeling.",
  postAbsolutionAmen: "The people shall answer here, and at the end of all other prayers, Amen.",
  lordsPrayer: {
    mp: "Then the Minister shall kneel, and say the Lord’s Prayer with an audible voice; the people also kneeling, and repeating it with him, both here, and wheresoever else it is used in Divine Service.",
    ep: "Then the Minister shall kneel, and say the Lord’s Prayer; the people also kneeling, and repeating it with him.",
  },
  precesKneeling: "Then likewise he shall say,",
  precesStanding: "Here all standing up, the Priest shall say,",
  venite:
    "Then shall be said or sung this Psalm following: except on Easter-Day, upon which another Anthem is appointed; and on the Nineteenth day of every month it is not to be read here, but in the ordinary course of the Psalms.",
  venite19th:
    "On the Nineteenth day of every month the Venite is not to be read here, but in the ordinary course of the Psalms.",
  easterAnthems:
    "At Morning Prayer, instead of the Psalm, O come, let us sing, &c. these Anthems shall be sung or said.",
  psalms:
    "Then shall follow the Psalms in order as they be appointed. And at the end of every Psalm throughout the year, and likewise at the end of Benedicite, Benedictus, Magnificat, and Nunc dimittis, shall be repeated, Glory be to the Father, and to the Son, and to the Holy Ghost; As it was in the beginning, is now, and ever shall be, world without end. Amen.",
  lessons:
    "Then shall be read distinctly with an audible voice the First Lesson, taken out of the Old Testament, as is appointed in the Calendar. Note, That before every Lesson the Minister shall say, Here beginneth such a Chapter, or Verse of such a Chapter, of such a Book: And after every Lesson, Here endeth the First, or the Second Lesson.",
  benedictusExcluded:
    "Benedictus is omitted when that shall happen to be read in the Chapter for the Day, or for the Gospel on Saint John Baptist’s Day; and Jubilate Deo is said in its place.",
  cantateExcluded:
    "Cantate Domino is omitted on the Nineteenth Day of the Month, when it is read in the ordinary course of the Psalms.",
  deusExcluded:
    "Deus misereatur is omitted on the Twelfth Day of the Month, when it is read in the ordinary course of the Psalms.",
  creedMp:
    "Then shall be sung or said the Apostles’ Creed by the Minister and the people, standing: except only such days as the Creed of Saint Athanasius is appointed to be read.",
  creedEp: "Then shall be said or sung the Apostles’ Creed by the Minister and the people, standing.",
  athanasianCreed:
    "Upon these Feasts; Christmas-day, the Epiphany, Saint Matthias, Easter-day, Ascension-day, Whitsunday, Saint John Baptist, Saint James, Saint Bartholomew, Saint Matthew, Saint Simon and Saint Jude, Saint Andrew, and upon Trinity-Sunday, shall be sung or said at Morning Prayer, instead of the Apostles’ Creed, this Confession of our Christian Faith, commonly called the Creed of Saint Athanasius, by the Minister and people standing.",
  salutation:
    "And after that, these Prayers following, all devoutly kneeling; the Minister first pronouncing with a loud voice,",
  lordsPrayerAfterCreed:
    "Then the Minister, Clerks, and people shall say the Lord’s Prayer with a loud voice.",
  suffrages: "Then the Priest standing up shall say,",
  collectsMp:
    "Then shall follow three Collects; the first of the Day, which shall be the same that is appointed at the Communion; the second for Peace; the third for Grace to live well. And the two last Collects shall never alter, but daily be said at Morning Prayer throughout all the year, as followeth; all kneeling.",
  collectsEp:
    "Then shall follow three Collects; The first of the Day; The second for Peace; The third for Aid against all Perils, as hereafter followeth: which two last Collects shall be daily said at Evening Prayer without alteration.",
  anthem: "In Quires and Places where they sing, here followeth the Anthem.",
  afterCollectsMp:
    "Then these five Prayers following are to be read here, except when the Litany is read; and then only the two last are to be read, as they are there placed.",
  afterCollectsEp: "Then these five Prayers following are to be read here.",
  emberWeeks:
    "In the Ember Weeks, to be said every day, for those that are to be admitted into Holy Orders.",
  ashWednesdayCommination:
    "On the First Day of Lent, commonly called Ash-Wednesday, after Morning Prayer, the Litany ended according to the accustomed manner, is appointed A Commination, or denouncing of God’s anger and judgements against sinners.",
} as const;

export const EXHORTATION_1662 =
  "DEARLY beloved brethren, the Scripture moveth us in sundry places to acknowledge and confess our manifold sins and wickedness; and that we should not dissemble nor cloke them before the face of Almighty God our heavenly Father; but confess them with an humble, lowly, penitent, and obedient heart; to the end that we may obtain forgiveness of the same, by his infinite goodness and mercy. And although we ought at all times humbly to acknowledge our sins before God; yet ought we most chiefly so to do, when we assemble and meet together to render thanks for the great benefits that we have received at his hands, to set forth his most worthy praise, to hear his most holy Word, and to ask those things which are requisite and necessary, as well for the body as the soul. Wherefore I pray and beseech you, as many as are here present, to accompany me with a pure heart, and humble voice, unto the throne of the heavenly grace, saying after me.";

export const CONFESSION_1662 =
  "ALMIGHTY and most merciful Father; We have erred, and strayed from thy ways like lost sheep. We have followed too much the devices and desires of our own hearts. We have offended against thy holy laws. We have left undone those things which we ought to have done; And we have done those things which we ought not to have done; And there is no health in us. But thou, O Lord, have mercy upon us, miserable offenders. Spare thou them, O God, which confess their faults. Restore thou them that are penitent; According to thy promises declared unto mankind in Christ Jesu our Lord. And grant, O most merciful Father, for his sake; That we may hereafter live a godly, righteous, and sober life, To the glory of thy holy Name. Amen.";

export const ABSOLUTION_1662 =
  "ALMIGHTY God, the Father of our Lord Jesus Christ, who desireth not the death of a sinner, but rather that he may turn from his wickedness, and live; and hath given power, and commandment, to his Ministers, to declare and pronounce to his people, being penitent, the Absolution and Remission of their sins: He pardoneth and absolveth all them that truly repent, and unfeignedly believe his holy Gospel.\n\nWherefore let us beseech him to grant us true repentance, and his Holy Spirit, that those things may please him, which we do at this present; and that the rest of our life hereafter may be pure, and holy; so that at the last we may come to his eternal joy; through Jesus Christ our Lord. Amen.";

/** First Lord’s Prayer in 1662 Morning and Evening Prayer (with doxology). */
export const LORDS_PRAYER_1662_DOXOLOGY =
  "OUR Father, which art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done in earth, As it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive them that trespass against us. And lead us not into temptation; But deliver us from evil: For thine is the kingdom, The power, and the glory, For ever and ever. Amen.";

/** Second Lord’s Prayer in 1662 Morning and Evening Prayer (without doxology). */
export const LORDS_PRAYER_1662 =
  "OUR Father, which art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done in earth, As it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive them that trespass against us. And lead us not into temptation; But deliver us from evil. Amen.";

export const PRECES_1662_KNEELING: readonly Suffrage[] = [
  { min: "O Lord, open thou our lips.", ans: "And our mouth shall shew forth thy praise." },
  { min: "O God, make speed to save us.", ans: "O Lord, make haste to help us." },
];

export const PRECES_1662_STANDING: readonly Suffrage[] = [
  {
    min: "Glory be to the Father, and to the Son, and to the Holy Ghost;",
    ans: "As it was in the beginning, is now, and ever shall be, world without end. Amen.",
  },
  { min: "Praise ye the Lord.", ans: "The Lord’s Name be praised." },
];

/** 1662 BCP Venite, exultemus Domino: all eleven verses of Coverdale Psalm 95. */
export const VENITE_1662: readonly string[] = [
  "O COME, let us sing unto the LORD; * let us heartily rejoice in the strength of our salvation.",
  "Let us come before his presence with thanksgiving; * and shew ourselves glad in him with psalms.",
  "For the LORD is a great God; * and a great King above all gods.",
  "In his hand are all the corners of the earth; * and the strength of the hills is his also.",
  "The sea is his, and he made it; * and his hands prepared the dry land.",
  "O come, let us worship and fall down, * and kneel before the LORD our Maker.",
  "For he is the Lord our God; * and we are the people of his pasture, and the sheep of his hand.",
  "To day if ye will hear his voice, harden not your hearts * as in the provocation, and as in the day of temptation in the wilderness;",
  "When your fathers tempted me, * proved me, and saw my works.",
  "Forty years long was I grieved with this generation, and said, * It is a people that do err in their hearts, for they have not known my ways.",
  "Unto whom I sware in my wrath, * that they should not enter into my rest.",
];

/** 1662 BCP Easter-Day Anthems (said instead of Venite at Morning Prayer). */
export const EASTER_ANTHEMS_1662: readonly string[] = [
  "CHRIST our passover is sacrificed for us: * therefore let us keep the feast;",
  "Not with the old leaven, nor with the leaven of malice and wickedness; * but with the unleavened bread of sincerity and truth.  1 Cor. v. 7.",
  "CHRIST being raised from the dead dieth no more; * death hath no more dominion over him.",
  "For in that he died, he died unto sin once; * but in that he liveth, he liveth unto God.",
  "Likewise reckon ye also yourselves to be dead indeed unto sin, * but alive unto God through Jesus Christ our Lord.  Rom. vi. 9.",
  "CHRIST is risen from the dead, * and become the first-fruits of them that slept.",
  "For since by man came death, * by man came also the resurrection of the dead.",
  "For as in Adam all die, * even so in Christ shall all be made alive.  1 Cor. xv. 20.",
];

const TE_DEUM_1662: readonly string[] = [
  "WE praise thee, O God; * we acknowledge thee to be the Lord.",
  "All the earth doth worship thee, * the Father everlasting.",
  "To thee all Angels cry aloud, * the Heavens, and all the Powers therein.",
  "To thee Cherubin and Seraphin * continually do cry,",
  "Holy, Holy, Holy, * Lord God of Sabaoth;",
  "Heaven and earth are full of the Majesty * of thy glory.",
  "The glorious company of the Apostles * praise thee.",
  "The goodly fellowship of the Prophets * praise thee.",
  "The noble army of Martyrs * praise thee.",
  "The holy Church throughout all the world * doth acknowledge thee;",
  "The Father, * of an infinite Majesty;",
  "Thine honourable, true, * and only Son;",
  "Also the Holy Ghost, * the Comforter.",
  "THOU art the King of Glory, * O Christ.",
  "Thou art the everlasting Son * of the Father.",
  "When thou tookest upon thee to deliver man, * thou didst not abhor the Virgin’s womb.",
  "When thou hadst overcome the sharpness of death, * thou didst open the Kingdom of Heaven to all believers.",
  "Thou sittest at the right hand of God, * in the glory of the Father.",
  "We believe that thou shalt come * to be our Judge.",
  "We therefore pray thee, help thy servants, * whom thou hast redeemed with thy precious blood.",
  "Make them to be numbered with thy Saints, * in glory everlasting.",
  "O LORD, save thy people, * and bless thine heritage.",
  "Govern them, * and lift them up for ever.",
  "Day by day * we magnify thee;",
  "And we worship thy Name * ever world without end.",
  "Vouchsafe, O Lord, * to keep us this day without sin.",
  "O Lord, have mercy upon us, * have mercy upon us.",
  "O Lord, let thy mercy lighten upon us, * as our trust is in thee.",
  "O Lord, in thee have I trusted; * let me never be confounded.",
];

const BENEDICITE_1662: readonly string[] = [
  "O ALL ye Works of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Angels of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Heavens, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Waters that be above the Firmament, bless ye the Lord: * praise him, and magnify him for ever.",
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
  "O all ye Green Things upon the Earth, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Wells, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Seas and Floods, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Whales, and all that move in the Waters, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Fowls of the Air, bless ye the Lord: * praise him, and magnify him for ever.",
  "O all ye Beasts and Cattle, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Children of Men, bless ye the Lord: * praise him, and magnify him for ever.",
  "O let Israel bless the Lord: * praise him, and magnify him for ever.",
  "O ye Priests of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Servants of the Lord, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye Spirits and Souls of the Righteous, bless ye the Lord: * praise him, and magnify him for ever.",
  "O ye holy and humble Men of heart, bless ye the Lord: * praise him, and magnify him for ever.",
  "O Ananias, Azarias, and Misael, bless ye the Lord: * praise him, and magnify him for ever.",
];

const BENEDICTUS_1662: readonly string[] = [
  "BLESSED be the Lord God of Israel; * for he hath visited, and redeemed his people;",
  "And hath raised up a mighty salvation for us, * in the house of his servant David;",
  "As he spake by the mouth of his holy Prophets, * which have been since the world began;",
  "That we should be saved from our enemies, * and from the hands of all that hate us;",
  "To perform the mercy promised to our forefathers, * and to remember his holy Covenant;",
  "To perform the oath which he sware to our forefather Abraham, * that he would give us;",
  "That we being delivered out of the hand of our enemies * might serve him without fear;",
  "In holiness and righteousness before him, * all the days of our life.",
  "And thou, Child, shalt be called the Prophet of the Highest: * for thou shalt go before the face of the Lord to prepare his ways;",
  "To give knowledge of salvation unto his people * for the remission of their sins,",
  "Through the tender mercy of our God; * whereby the day-spring from on high hath visited us;",
  "To give light to them that sit in darkness, and in the shadow of death, * and to guide our feet into the way of peace.",
];

const JUBILATE_1662: readonly string[] = [
  "O BE joyful in the LORD, all ye lands: * serve the LORD with gladness, and come before his presence with a song.",
  "Be ye sure that the LORD he is God; it is he that hath made us, and not we ourselves; * we are his people, and the sheep of his pasture.",
  "O go your way into his gates with thanksgiving, and into his courts with praise; * be thankful unto him, and speak good of his Name.",
  "For the LORD is gracious, his mercy is everlasting; * and his truth endureth from generation to generation.",
];

const MAGNIFICAT_1662: readonly string[] = [
  "MY soul doth magnify the Lord, * and my spirit hath rejoiced in God my Saviour.",
  "For he hath regarded * the lowliness of his handmaiden.",
  "For behold, from henceforth * all generations shall call me blessed.",
  "For he that is mighty hath magnified me; * and holy is his Name.",
  "And his mercy is on them that fear him * throughout all generations.",
  "He hath shewed strength with his arm; * he hath scattered the proud in the imagination of their hearts.",
  "He hath put down the mighty from their seat, * and hath exalted the humble and meek.",
  "He hath filled the hungry with good things; * and the rich he hath sent empty away.",
  "He remembering his mercy hath holpen his servant Israel; * as he promised to our forefathers, Abraham and his seed, for ever.",
];

const CANTATE_1662: readonly string[] = [
  "O SING unto the LORD a new song; * for he hath done marvellous things.",
  "With his own right hand, and with his holy arm, * hath he gotten himself the victory.",
  "The LORD declared his salvation; * his righteousness hath he openly shewed in the sight of the heathen.",
  "He hath remembered his mercy and truth toward the house of Israel; * and all the ends of the world have seen the salvation of our God.",
  "Shew yourselves joyful unto the LORD, all ye lands; * sing, rejoice, and give thanks.",
  "Praise the LORD upon the harp; * sing to the harp with a psalm of thanksgiving.",
  "With trumpets also and shawms, * O shew yourselves joyful before the LORD the King.",
  "Let the sea make a noise, and all that therein is; * the round world, and they that dwell therein.",
  "Let the floods clap their hands, and let the hills be joyful together before the LORD; * for he cometh to judge the earth.",
  "With righteousness shall he judge the world, * and the people with equity.",
];

const NUNC_DIMITTIS_1662: readonly string[] = [
  "LORD, now lettest thou thy servant depart in peace, * according to thy word.",
  "For mine eyes have seen * thy salvation,",
  "Which thou hast prepared * before the face of all people;",
  "To be a light to lighten the Gentiles, * and to be the glory of thy people Israel.",
];

const DEUS_MISEREATUR_1662: readonly string[] = [
  "GOD be merciful unto us, and bless us, * and shew us the light of his countenance, and be merciful unto us;",
  "That thy way may be known upon earth, * thy saving health among all nations.",
  "Let the people praise thee, O God; * yea, let all the people praise thee.",
  "O let the nations rejoice and be glad; * for thou shalt judge the folk righteously, and govern the nations upon earth.",
  "Let the people praise thee, O God; * yea, let all the people praise thee.",
  "Then shall the earth bring forth her increase; * and God, even our own God, shall give us his blessing.",
  "God shall bless us; * and all the ends of the world shall fear him.",
];

export const CANTICLES_1662: Record<Canticle1662Id, Canticle> = {
  "te-deum": { label: "Te Deum", title: "Te Deum laudamus", lines: TE_DEUM_1662, gloria: false },
  benedicite: {
    label: "Benedicite",
    title: "Benedicite, omnia opera",
    lines: BENEDICITE_1662,
    gloria: true,
  },
  benedictus: {
    label: "Benedictus",
    title: "Benedictus",
    lines: BENEDICTUS_1662,
    gloria: true,
  },
  jubilate: { label: "Jubilate Deo", title: "Jubilate Deo", lines: JUBILATE_1662, gloria: true },
  magnificat: {
    label: "Magnificat",
    title: "Magnificat",
    lines: MAGNIFICAT_1662,
    gloria: true,
  },
  cantate: {
    label: "Cantate Domino",
    title: "Cantate Domino",
    lines: CANTATE_1662,
    gloria: true,
  },
  nunc: { label: "Nunc dimittis", title: "Nunc dimittis", lines: NUNC_DIMITTIS_1662, gloria: true },
  deus: {
    label: "Deus misereatur",
    title: "Deus misereatur",
    lines: DEUS_MISEREATUR_1662,
    gloria: true,
  },
};

export const APOSTLES_CREED_1662 =
  "I BELIEVE in God the Father Almighty, Maker of heaven and earth:\n\nAnd in Jesus Christ his only Son our Lord, Who was conceived by the Holy Ghost, Born of the Virgin Mary, Suffered under Pontius Pilate, Was crucified, dead, and buried, He descended into hell; The third day he rose again from the dead, He ascended into heaven, And sitteth on the right hand of God the Father Almighty; From thence he shall come to judge the quick and the dead.\n\nI believe in the Holy Ghost; The holy Catholick Church; The Communion of Saints; The Forgiveness of sins; The Resurrection of the body, And the life everlasting. Amen.";

/** 1662 BCP Quicunque Vult (The Creed of Saint Athanasius): all 42 verses, followed by Gloria Patri. */
export const ATHANASIAN_CREED: readonly string[] = [
  "WHOSOEVER will be saved: * before all things it is necessary that he hold the Catholick Faith.",
  "Which Faith except every one do keep whole and undefiled: * without doubt he shall perish everlastingly.",
  "And the Catholick Faith is this: * That we worship one God in Trinity, and Trinity in Unity;",
  "Neither confounding the Persons: * nor dividing the Substance.",
  "For there is one Person of the Father, another of the Son: * and another of the Holy Ghost.",
  "But the Godhead of the Father, of the Son, and of the Holy Ghost, is all one: * the Glory equal, the Majesty co-eternal.",
  "Such as the Father is, such is the Son: * and such is the Holy Ghost.",
  "The Father uncreate, the Son uncreate: * and the Holy Ghost uncreate.",
  "The Father incomprehensible, the Son incomprehensible: * and the Holy Ghost incomprehensible.",
  "The Father eternal, the Son eternal: * and the Holy Ghost eternal.",
  "And yet they are not three eternals: * but one eternal.",
  "As also there are not three incomprehensibles, nor three uncreated: * but one uncreated, and one incomprehensible.",
  "So likewise the Father is Almighty, the Son Almighty: * and the Holy Ghost Almighty.",
  "And yet they are not three Almighties: * but one Almighty.",
  "So the Father is God, the Son is God: * and the Holy Ghost is God.",
  "And yet they are not three Gods: * but one God.",
  "So likewise the Father is Lord, the Son Lord: * and the Holy Ghost Lord.",
  "And yet not three Lords: * but one Lord.",
  "For like as we are compelled by the Christian verity: * to acknowledge every Person by himself to be God and Lord;",
  "So are we forbidden by the Catholick Religion: * to say, There be three Gods, or three Lords.",
  "The Father is made of none: * neither created, nor begotten.",
  "The Son is of the Father alone: * not made, nor created, but begotten.",
  "The Holy Ghost is of the Father and of the Son: * neither made, nor created, nor begotten, but proceeding.",
  "So there is one Father, not three Fathers; one Son, not three Sons: * one Holy Ghost, not three Holy Ghosts.",
  "And in this Trinity none is afore, or after other: * none is greater, or less than another;",
  "But the whole three Persons are co-eternal together: * and co-equal.",
  "So that in all things, as is aforesaid: * the Unity in Trinity, and the Trinity in Unity is to be worshipped.",
  "He therefore that will be saved: * must thus think of the Trinity.",
  "Furthermore, it is necessary to everlasting salvation: * that he also believe rightly the Incarnation of our Lord Jesus Christ.",
  "For the right Faith is, that we believe and confess: * that our Lord Jesus Christ, the Son of God, is God and Man;",
  "God, of the Substance of the Father, begotten before the worlds: * and Man, of the Substance of his Mother, born in the world;",
  "Perfect God, and perfect Man: * of a reasonable soul and human flesh subsisting;",
  "Equal to the Father, as touching his Godhead: * and inferior to the Father, as touching his Manhood.",
  "Who although he be God and Man: * yet he is not two, but one Christ;",
  "One; not by conversion of the Godhead into flesh: * but by taking of the Manhood into God;",
  "One altogether; not by confusion of Substance: * but by unity of Person.",
  "For as the reasonable soul and flesh is one man: * so God and Man is one Christ;",
  "Who suffered for our salvation: * descended into hell, rose again the third day from the dead.",
  "He ascended into heaven, he sitteth on the right hand of the Father, God Almighty: * from whence he shall come to judge the quick and the dead.",
  "At whose coming all men shall rise again with their bodies: * and shall give account for their own works.",
  "And they that have done good shall go into life everlasting: * and they that have done evil into everlasting fire.",
  "This is the Catholick Faith: * which except a man believe faithfully, he cannot be saved.",
];

export const LESSER_LITANY_1662: readonly string[] = [
  "Lord, have mercy upon us.",
  "Christ, have mercy upon us.",
  "Lord, have mercy upon us.",
];

/** 1662 BCP Suffrages (all six pairs at both Morning and Evening Prayer). */
export function suffrages1662(statePrayers: StatePrayersId): readonly Suffrage[] {
  return [
    { min: "O Lord, shew thy mercy upon us.", ans: "And grant us thy salvation." },
    {
      min: statePrayers === "royal" ? "O Lord, save the King." : "O Lord, save the State.",
      ans: "And mercifully hear us when we call upon thee.",
    },
    { min: "Endue thy Ministers with righteousness.", ans: "And make thy chosen people joyful." },
    { min: "O Lord, save thy people.", ans: "And bless thine inheritance." },
    {
      min: "Give peace in our time, O Lord.",
      ans: "Because there is none other that fighteth for us, but only thou, O God.",
    },
    { min: "O God, make clean our hearts within us.", ans: "And take not thy Holy Spirit from us." },
  ];
}

export const COLLECT_PEACE_MP_1662 =
  "O GOD, who art the author of peace and lover of concord, in knowledge of whom standeth our eternal life, whose service is perfect freedom; Defend us thy humble servants in all assaults of our enemies; that we, surely trusting in thy defence, may not fear the power of any adversaries, through the might of Jesus Christ our Lord. Amen.";

export const COLLECT_GRACE_1662 =
  "O LORD, our heavenly Father, Almighty and everlasting God, who hast safely brought us to the beginning of this day; Defend us in the same with thy mighty power; and grant that this day we fall into no sin, neither run into any kind of danger; but that all our doings may be ordered by thy governance, to do always that is righteous in thy sight; through Jesus Christ our Lord. Amen.";

export const COLLECT_PEACE_EP_1662 =
  "O GOD, from whom all holy desires, all good counsels, and all just works do proceed; Give unto thy servants that peace which the world cannot give; that both our hearts may be set to obey thy commandments, and also that by thee we being defended from the fear of our enemies may pass our time in rest and quietness; through the merits of Jesus Christ our Saviour. Amen.";

export const COLLECT_AID_1662 =
  "LIGHTEN our darkness, we beseech thee, O Lord; and by thy great mercy defend us from all perils and dangers of this night; for the love of thy only Son, our Saviour, Jesus Christ. Amen.";

/** 1662 Sealed Book: A Prayer for the King’s Majesty (Restoration names). */
export const PRAYER_KING_1662 =
  "O LORD our heavenly Father, high and mighty, King of kings, Lord of lords, the only Ruler of princes, who dost from thy throne behold all the dwellers upon earth; Most heartily we beseech thee with thy favour to behold our most gracious Sovereign Lord, King CHARLES; and so replenish him with the grace of thy Holy Spirit, that he may alway incline to thy will, and walk in thy way: Endue him plenteously with heavenly gifts; grant him in health and wealth long to live; strengthen him that he may vanquish and overcome all his enemies; and finally, after this life, he may attain everlasting joy and felicity; through Jesus Christ our Lord. Amen.";

/** 1662 Sealed Book: A Prayer for the Royal Family (Restoration names). */
export const PRAYER_ROYAL_FAMILY_1662 =
  "ALMIGHTY God, the fountain of all goodness, we humbly beseech thee to bless our gracious Queen Catherine, Mary the Queen-Mother, James Duke of York, and all the Royal Family: Endue them with thy Holy Spirit; enrich them with thy heavenly grace; prosper them with all happiness; and bring them to thine everlasting kingdom; through Jesus Christ our Lord. Amen.";

/** 1789/1928 American BCP: A Prayer for Congress (public domain). */
export const PRAYER_CONGRESS =
  "MOST gracious God, we humbly beseech thee, as for the people of these United States in general, so especially for their Senate and Representatives in Congress assembled; that thou wouldest be pleased to direct and prosper all their consultations, to the advancement of thy glory, the good of thy Church, the safety, honour, and welfare of thy people; that all things may be so ordered and settled by their endeavours, upon the best and surest foundations, that peace and happiness, truth and justice, religion and piety, may be established among us for all generations. These and all other necessaries, for them, for us, and thy whole Church, we humbly beg in the Name and mediation of Jesus Christ, our most blessed Lord and Saviour. Amen.";

export const PRAYER_CLERGY_1662 =
  "ALMIGHTY and everlasting God, who alone workest great marvels; Send down upon our Bishops, and Curates, and all Congregations committed to their charge, the healthful Spirit of thy grace; and that they may truly please thee, pour upon them the continual dew of thy blessing. Grant this, O Lord, for the honour of our Advocate and Mediator, Jesus Christ. Amen.";

/** 1662 BCP Prayers and Thanksgivings upon several occasions: In the Ember Weeks. */
export const EMBER_PRAYERS_1662: readonly { title: string; text: string }[] = [
  {
    title: "In the Ember Weeks",
    text: "ALMIGHTY God, our heavenly Father, who hast purchased to thyself an universal Church by the precious blood of thy dear Son; Mercifully look upon the same, and at this time so guide and govern the minds of thy servants the Bishops and Pastors of thy flock, that they may lay hands suddenly on no man, but faithfully and wisely make choice of fit persons to serve in the sacred Ministry of thy Church. And to those which shall be ordained to any holy function give thy grace and heavenly benediction; that both by their life and doctrine they may set forth thy glory, and set forward the salvation of all men; through Jesus Christ our Lord. Amen.",
  },
  {
    title: "Or this",
    text: "ALMIGHTY God, the giver of all good gifts, who of thy divine providence hast appointed divers Orders in thy Church; Give thy grace, we humbly beseech thee, to all those who are to be called to any office and administration in the same; and so replenish them with the truth of thy doctrine, and endue them with innocency of life, that they may faithfully serve before thee, to the glory of thy great Name, and the benefit of thy holy Church; through Jesus Christ our Lord. Amen.",
  },
];

export const PRAYER_ALL_CONDITIONS_1662: BracketedPrayer = {
  before:
    "O GOD, the Creator and Preserver of all mankind, we humbly beseech thee for all sorts and conditions of men; that thou wouldest be pleased to make thy ways known unto them, thy saving health unto all nations. More especially, we pray for the good estate of the Catholick Church; that it may be so guided and governed by thy good Spirit, that all who profess and call themselves Christians may be led into the way of truth, and hold the faith in unity of spirit, in the bond of peace, and in righteousness of life. Finally, we commend to thy fatherly goodness all those, who are any ways afflicted, or distressed, in mind, body, or estate;",
  clause: "especially those for whom our prayers are desired,",
  lead: "especially",
  after:
    "that it may please thee to comfort and relieve them, according to their several necessities, giving them patience under their sufferings, and a happy issue out of all their afflictions. And this we beg for Jesus Christ his sake. Amen.",
  note: "This to be said when any desire the Prayers of the Congregation.",
};

export const GENERAL_THANKSGIVING_1662: BracketedPrayer = {
  before:
    "ALMIGHTY God, Father of all mercies, we thine unworthy servants do give thee most humble and hearty thanks for all thy goodness and loving-kindness to us, and to all men;",
  clause:
    "particularly to those who desire now to offer up their praises and thanksgivings for thy late mercies vouchsafed unto them.",
  lead: "particularly for",
  after:
    "We bless thee for our creation, preservation, and all the blessings of this life; but above all, for thine inestimable love in the redemption of the world by our Lord Jesus Christ; for the means of grace, and for the hope of glory. And, we beseech thee, give us that due sense of all thy mercies, that our hearts may be unfeignedly thankful, and that we shew forth thy praise, not only with our lips, but in our lives; by giving up ourselves to thy service, and by walking before thee in holiness and righteousness all our days; through Jesus Christ our Lord, to whom with thee and the Holy Ghost be all honour and glory, world without end. Amen.",
  note: "This to be said when any that have been prayed for desire to return praise.",
};

export const CHRYSOSTOM_1662 =
  "ALMIGHTY God, who hast given us grace at this time with one accord to make our common supplications unto thee; and dost promise, that when two or three are gathered together in thy Name thou wilt grant their requests: Fulfil now, O Lord, the desires and petitions of thy servants, as may be most expedient for them; granting us in this world knowledge of thy truth, and in the world to come life everlasting. Amen.";

export const GRACE_1662 =
  "THE grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen.";
