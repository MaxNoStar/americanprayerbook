/**
 * Authentic historic 1662 Book of Common Prayer (Sealed Book) Litany.
 * State petitions switch between Restoration Royal wording and the public-domain
 * 1789/1928 American BCP petitions for the President and Christian Rulers & Magistrates.
 */

import type { StatePrayersId } from "../lib/office/types";
import type { Petition } from "./litany";

export const LITANY_1662_RUBRIC =
  "Here followeth the Litany, or General Supplication, to be sung or said after Morning Prayer upon Sundays, Wednesdays, and Fridays, and at other times when it shall be commanded by the Ordinary.";

export const LITANY_1662_LORDS_PRAYER_RUBRIC =
  "Then shall the Priest, and the people with him, say the Lord’s Prayer.";

export const LITANY_1662_END_RUBRIC = "Here endeth the Litany.";

export const LITANY_1662_INVOCATIONS: readonly Petition[] = [
  {
    v: "O GOD the Father, of heaven: have mercy upon us miserable sinners.",
    r: "O God the Father, of heaven: have mercy upon us miserable sinners.",
  },
  {
    v: "O God the Son, Redeemer of the world: have mercy upon us miserable sinners.",
    r: "O God the Son, Redeemer of the world: have mercy upon us miserable sinners.",
  },
  {
    v: "O God the Holy Ghost, proceeding from the Father and the Son: have mercy upon us miserable sinners.",
    r: "O God the Holy Ghost, proceeding from the Father and the Son: have mercy upon us miserable sinners.",
  },
  {
    v: "O holy, blessed, and glorious Trinity, three Persons and one God: have mercy upon us miserable sinners.",
    r: "O holy, blessed, and glorious Trinity, three Persons and one God: have mercy upon us miserable sinners.",
  },
];

export const LITANY_1662_SPARE: Petition = {
  v: "REMEMBER not, Lord, our offences, nor the offences of our forefathers; neither take thou vengeance of our sins: spare us, good Lord, spare thy people, whom thou hast redeemed with thy most precious blood, and be not angry with us for ever.",
  r: "Spare us, good Lord.",
};

export const LITANY_1662_DELIVER: readonly Petition[] = [
  {
    v: "FROM all evil and mischief; from sin, from the crafts and assaults of the devil; from thy wrath, and from everlasting damnation,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From all blindness of heart; from pride, vain-glory, and hypocrisy; from envy, hatred, and malice, and all uncharitableness,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From fornication, and all other deadly sin; and from all the deceits of the world, the flesh, and the devil,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From lightning and tempest; from plague, pestilence, and famine; from battle and murder, and from sudden death,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From all sedition, privy conspiracy, and rebellion; from all false doctrine, heresy, and schism; from hardness of heart, and contempt of thy Word and Commandment,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "By the mystery of thy holy Incarnation; by thy holy Nativity and Circumcision; by thy Baptism, Fasting, and Temptation,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "By thine Agony and bloody Sweat; by thy Cross and Passion; by thy precious Death and Burial; by thy glorious Resurrection and Ascension; and by the coming of the Holy Ghost,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "In all time of our tribulation; in all time of our wealth; in the hour of death, and in the day of judgement,",
    r: "Good Lord, deliver us.",
  },
];

const HEAR_US = "We beseech thee to hear us, good Lord.";

const LITANY_1662_CHURCH: Petition = {
  v: "WE sinners do beseech thee to hear us, O Lord God; and that it may please thee to rule and govern thy holy Church universal in the right way;",
  r: HEAR_US,
};

const LITANY_1662_CLERGY: Petition = {
  v: "That it may please thee to illuminate all Bishops, Priests, and Deacons, with true knowledge and understanding of thy Word; and that both by their preaching and living they may set it forth, and shew it accordingly;",
  r: HEAR_US,
};

const LITANY_1662_ROYAL_STATE: readonly Petition[] = [
  {
    v: "That it may please thee to keep and strengthen in the true worshipping of thee, in righteousness and holiness of life, thy Servant CHARLES our most gracious King and Governour;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to rule his heart in thy faith, fear, and love, and that he may evermore have affiance in thee, and ever seek thy honour and glory;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to be his defender and keeper, giving him the victory over all his enemies;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to bless and preserve our gracious Queen Catherine, Mary the Queen-Mother, James Duke of York, and all the Royal Family;",
    r: HEAR_US,
  },
  LITANY_1662_CLERGY,
  {
    v: "That it may please thee to endue the Lords of the Council, and all the Nobility, with grace, wisdom, and understanding;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to bless and keep the Magistrates, giving them grace to execute justice, and to maintain truth;",
    r: HEAR_US,
  },
];

const LITANY_1662_US_STATE: readonly Petition[] = [
  {
    v: "That it may please thee so to rule the heart of thy servant, The President of the United States, that he may above all things seek thy honour and glory;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to bless and preserve all Christian Rulers and Magistrates, giving them grace to execute justice, and to maintain truth;",
    r: HEAR_US,
  },
  LITANY_1662_CLERGY,
];

const LITANY_1662_COMMON_INTERCESSIONS: readonly Petition[] = [
  {
    v: "That it may please thee to bless and keep all thy people;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to give to all nations unity, peace, and concord;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to give us an heart to love and dread thee, and diligently to live after thy commandments;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to give to all thy people increase of grace to hear meekly thy Word, and to receive it with pure affection, and to bring forth the fruits of the Spirit;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to bring into the way of truth all such as have erred, and are deceived;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to strengthen such as do stand; and to comfort and help the weak-hearted; and to raise up them that fall; and finally to beat down Satan under our feet;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to succour, help, and comfort, all that are in danger, necessity, and tribulation;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to preserve all that travel by land or by water, all women labouring of child, all sick persons, and young children; and to shew thy pity upon all prisoners and captives;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to defend, and provide for, the fatherless children, and widows, and all that are desolate and oppressed;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to have mercy upon all men;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to forgive our enemies, persecutors, and slanderers, and to turn their hearts;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to give and preserve to our use the kindly fruits of the earth, so as in due time we may enjoy them;",
    r: HEAR_US,
  },
  {
    v: "That it may please thee to give us true repentance; to forgive us all our sins, negligences, and ignorances; and to endue us with the grace of thy Holy Spirit to amend our lives according to thy holy Word;",
    r: HEAR_US,
  },
];

export function litanyIntercessions1662(statePrayers: StatePrayersId): readonly Petition[] {
  return [
    LITANY_1662_CHURCH,
    ...(statePrayers === "royal" ? LITANY_1662_ROYAL_STATE : LITANY_1662_US_STATE),
    ...LITANY_1662_COMMON_INTERCESSIONS,
  ];
}

export const LITANY_1662_AGNUS: readonly Petition[] = [
  { v: "Son of God: we beseech thee to hear us.", r: "Son of God: we beseech thee to hear us." },
  { v: "O Lamb of God: that takest away the sins of the world;", r: "Grant us thy peace." },
  { v: "O Lamb of God: that takest away the sins of the world;", r: "Have mercy upon us." },
  { v: "O Christ, hear us.", r: "O Christ, hear us." },
];

export const LITANY_1662_KYRIE: readonly Petition[] = [
  { v: "Lord, have mercy upon us.", r: "Lord, have mercy upon us." },
  { v: "Christ, have mercy upon us.", r: "Christ, have mercy upon us." },
  { v: "Lord, have mercy upon us.", r: "Lord, have mercy upon us." },
];

export const LITANY_1662_LORDS_PRAYER =
  "OUR Father, which art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done in earth, As it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive them that trespass against us. And lead us not into temptation; But deliver us from evil. Amen.";

export const LITANY_1662_DEAL: Petition = {
  v: "O LORD, deal not with us after our sins.",
  r: "Neither reward us after our iniquities.",
};

export const LITANY_1662_MERCIFUL_FATHER =
  "O GOD, merciful Father, that despisest not the sighing of a contrite heart, nor the desire of such as be sorrowful; Mercifully assist our prayers that we make before thee in all our troubles and adversities, whensoever they oppress us; and graciously hear us, that those evils, which the craft and subtilty of the devil or man worketh against us, be brought to nought; and by the providence of thy goodness they may be dispersed; that we thy servants, being hurt by no persecutions, may evermore give thanks unto thee in thy holy Church; through Jesus Christ our Lord.";

export const LITANY_1662_ARISE: readonly Petition[] = [
  {
    v: "O Lord, arise, help us, and deliver us for thy Name’s sake.",
  },
  {
    v: "O GOD, we have heard with our ears, and our fathers have declared unto us, the noble works that thou didst in their days, and in the old time before them.",
    r: "O Lord, arise, help us, and deliver us for thine honour.",
  },
  {
    v: "Glory be to the Father, and to the Son, and to the Holy Ghost;",
    r: "As it was in the beginning, is now, and ever shall be, world without end. Amen.",
  },
  { v: "From our enemies defend us, O Christ.", r: "Graciously look upon our afflictions." },
  { v: "Pitifully behold the sorrows of our hearts.", r: "Mercifully forgive the sins of thy people." },
  { v: "Favourably with mercy hear our prayers.", r: "O Son of David, have mercy upon us." },
  {
    v: "Both now and ever vouchsafe to hear us, O Christ.",
    r: "Graciously hear us, O Christ; graciously hear us, O Lord Christ.",
  },
  { v: "O Lord, let thy mercy be shewed upon us;", r: "As we do put our trust in thee." },
];

export const LITANY_1662_HUMBLY =
  "WE humbly beseech thee, O Father, mercifully to look upon our infirmities; and for the glory of thy Name turn from us all those evils that we most righteously have deserved; and grant, that in all our troubles we may put our whole trust and confidence in thy mercy, and evermore serve thee in holiness and pureness of living, to thy honour and glory; through our only Mediator and Advocate, Jesus Christ our Lord. Amen.";
