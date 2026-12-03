/** 1928 BCP, The Litany or General Supplication, and A Penitential Office. */

export type Petition = { v: string; r?: string };

export const LITANY_RUBRIC =
  "To be used after the Third Collect at Morning or Evening Prayer; or before the Holy Communion; or separately.";

export const LITANY_LORDS_PRAYER_RUBRIC =
  "Then shall the Minister, and the People with him, say the Lord’s Prayer.";

export const LITANY_OMIT_RUBRIC =
  "The Minister may, at his discretion, omit all that followeth, to the Prayer, We humbly beseech thee, O Father.";

export const LITANY_END_RUBRIC = "The Minister may end the Litany here, or add other prayers from this Book.";

export const LITANY_INVOCATIONS: Petition[] = [
  { v: "O GOD the Father, Creator of heaven and earth;", r: "Have mercy upon us." },
  { v: "O God the Son, Redeemer of the world;", r: "Have mercy upon us." },
  { v: "O God the Holy Ghost, Sanctifier of the faithful;", r: "Have mercy upon us." },
  { v: "O holy, blessed, and glorious Trinity, one God;", r: "Have mercy upon us." },
];

export const LITANY_SPARE: Petition = {
  v: "REMEMBER not, Lord, our offences, nor the offences of our forefathers; neither take thou vengeance of our sins: Spare us, good Lord, spare thy people, whom thou hast redeemed with thy most precious blood, and be not angry with us for ever.",
  r: "Spare us, good Lord.",
};

export const LITANY_DELIVER: Petition[] = [
  {
    v: "FROM all evil and mischief; from sin; from the crafts and assaults of the devil; from thy wrath, and from everlasting damnation,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From all blindness of heart; from pride, vainglory, and hypocrisy; from envy, hatred, and malice, and all uncharitableness,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From all inordinate and sinful affections; and from all the deceits of the world, the flesh, and the devil,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "From lightning and tempest; from earthquake, fire, and flood; from plague, pestilence, and famine; from battle and murder, and from sudden death,",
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
    v: "By thine Agony and Bloody Sweat; by thy Cross and Passion; by thy precious Death and Burial; by thy glorious Resurrection and Ascension; and by the Coming of the Holy Ghost,",
    r: "Good Lord, deliver us.",
  },
  {
    v: "In all time of our tribulation; in all time of our prosperity; in the hour of death, and in the day of judgment,",
    r: "Good Lord, deliver us.",
  },
];

export const LITANY_INTERCESSIONS: Petition[] = [
  {
    v: "WE sinners do beseech thee to hear us, O Lord God; and that it may please thee to rule and govern thy holy Church universal in the right way;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee so to rule the heart of thy servant, The President of the United States, that he may above all things seek thy honour and glory;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to bless and preserve all Christian Rulers and Magistrates, giving them grace to execute justice, and to maintain truth;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to illuminate all Bishops, Priests, and Deacons, with true knowledge and understanding of thy Word; and that both by their preaching and living they may set it forth, and show it accordingly;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to send forth labourers into thy harvest;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to bless and keep all thy people;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to give to all nations unity, peace, and concord;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to give us an heart to love and fear thee, and diligently to live after thy commandments;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to give to all thy people increase of grace to hear meekly thy Word, and to receive it with pure affection, and to bring forth the fruits of the Spirit;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to bring into the way of truth all such as have erred, and are deceived;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to strengthen such as do stand; and to comfort and help the weak-hearted; and to raise up those who fall; and finally to beat down Satan under our feet;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to succour, help, and comfort, all who are in danger, necessity, and tribulation;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to preserve all who travel by land, by water, or by air, all women in child-birth, all sick persons, and young children; and to show thy pity upon all prisoners and captives;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to defend, and provide for, the fatherless children, and widows, and all who are desolate and oppressed;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to have mercy upon all men;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to forgive our enemies, persecutors, and slanderers, and to turn their hearts;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to give and preserve to our use the kindly fruits of the earth, so that in due time we may enjoy them;",
    r: "We beseech thee to hear us, good Lord.",
  },
  {
    v: "That it may please thee to give us true repentance; to forgive us all our sins, negligences, and ignorances; and to endue us with the grace of thy Holy Spirit to amend our lives according to thy holy Word;",
    r: "We beseech thee to hear us, good Lord.",
  },
];

export const LITANY_AGNUS: Petition[] = [
  { v: "Son of God, we beseech thee to hear us.", r: "Son of God, we beseech thee to hear us." },
  { v: "O Lamb of God, who takest away the sins of the world;", r: "Grant us thy peace." },
  { v: "O Lamb of God, who takest away the sins of the world;", r: "Have mercy upon us." },
  { v: "O Christ, hear us.", r: "O Christ, hear us." },
];

export const LITANY_KYRIE: Petition[] = [
  { v: "Lord, have mercy upon us.", r: "Lord, have mercy upon us." },
  { v: "Christ, have mercy upon us.", r: "Christ, have mercy upon us." },
  { v: "Lord, have mercy upon us.", r: "Lord, have mercy upon us." },
];

export const LITANY_LORDS_PRAYER =
  "OUR Father, who art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done, On earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive those who trespass against us. And lead us not into temptation, But deliver us from evil. Amen.";

export const LITANY_DEAL: Petition = {
  v: "O LORD, deal not with us according to our sins.",
  r: "Neither reward us according to our iniquities.",
};

export const LITANY_MERCIFUL_FATHER =
  "O GOD, merciful Father, who despisest not the sighing of a contrite heart, nor the desire of such as are sorrowful; Mercifully assist our prayers which we make before thee in all our troubles and adversities, whensoever they oppress us; and graciously hear us, that those evils which the craft and subtilty of the devil or man worketh against us, may, by thy good providence, be brought to nought; that we thy servants, being hurt by no persecutions, may evermore give thanks unto thee in thy holy Church; through Jesus Christ our Lord. Amen.";

export const LITANY_ARISE: Petition[] = [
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
  { v: "With pity behold the sorrows of our hearts.", r: "Mercifully forgive the sins of thy people." },
  { v: "Favourably with mercy hear our prayers.", r: "O Son of David, have mercy upon us." },
  {
    v: "Both now and ever vouchsafe to hear us, O Christ.",
    r: "Graciously hear us, O Christ; graciously hear us, O Lord Christ.",
  },
  { v: "O Lord, let thy mercy be showed upon us;", r: "As we do put our trust in thee." },
];

export const LITANY_HUMBLY =
  "WE humbly beseech thee, O Father, mercifully to look upon our infirmities; and, for the glory of thy Name, turn from us all those evils that we most justly have deserved; and grant, that in all our troubles we may put our whole trust and confidence in thy mercy, and evermore serve thee in holiness and pureness of living, to thy honour and glory; through our only Mediator and Advocate, Jesus Christ our Lord. Amen.";

export const PENITENTIAL_RUBRIC =
  "On the First Day of Lent, the Office ensuing may be read immediately after the Prayer, We humbly beseech thee, O Father, in the Litany; or it may be used with Morning Prayer, or Evening Prayer, or as a separate Office. The same Office may be read at other times, at the discretion of the Minister.";

export const PENITENTIAL_PSALM_RUBRIC =
  "The Minister and the People kneeling, then shall be said by them this Psalm following.";

export const PENITENTIAL_PSALM_TITLE = "Miserere mei, Deus. Psalm 51.";

/** Coverdale Psalter, as printed in the 1928 Penitential Office (vv. 1–17). */
export const PENITENTIAL_PSALM = [
  "HAVE mercy upon me, O God, after thy great goodness; * according to the multitude of thy mercies do away mine offences.",
  "Wash me throughly from my wickedness, * and cleanse me from my sin.",
  "For I acknowledge my faults, * and my sin is ever before me.",
  "Against thee only have I sinned, and done this evil in thy sight; * that thou mightest be justified in thy saying, and clear when thou art judged.",
  "Behold, I was shapen in wickedness, * and in sin hath my mother conceived me.",
  "But lo, thou requirest truth in the inward parts, * and shalt make me to understand wisdom secretly.",
  "Thou shalt purge me with hyssop, and I shall be clean; * thou shalt wash me, and I shall be whiter than snow.",
  "Thou shalt make me hear of joy and gladness, * that the bones which thou hast broken may rejoice.",
  "Turn thy face from my sins, * and put out all my misdeeds.",
  "Make me a clean heart, O God, * and renew a right spirit within me.",
  "Cast me not away from thy presence, * and take not thy holy Spirit from me.",
  "O give me the comfort of thy help again, * and stablish me with thy free Spirit.",
  "Then shall I teach thy ways unto the wicked, * and sinners shall be converted unto thee.",
  "Deliver me from blood-guiltiness, O God, thou that art the God of my health; * and my tongue shall sing of thy righteousness.",
  "Thou shalt open my lips, O Lord, * and my mouth shall show thy praise.",
  "For thou desirest no sacrifice, else would I give it thee; * but thou delightest not in burnt-offerings.",
  "The sacrifice of God is a troubled spirit: * a broken and contrite heart, O God, shalt thou not despise.",
];

export const PENITENTIAL_AFTER_LITANY_RUBRIC =
  "If the Litany hath been already said, the Minister may pass at once to O Lord, save thy servants.";

/** Said by turns: the Minister, the People, the Minister. */
export const PENITENTIAL_KYRIE = [
  "Lord, have mercy upon us.",
  "Christ, have mercy upon us.",
  "Lord, have mercy upon us.",
];

export const PENITENTIAL_VERSICLES: Petition[] = [
  { v: "O Lord, save thy servants;", r: "That put their trust in thee." },
  { v: "Send unto them help from above.", r: "And evermore mightily defend them." },
  {
    v: "Help us, O God our Saviour.",
    r: "And for the glory of thy Name deliver us; be merciful to us sinners, for thy Name’s sake.",
  },
  { v: "O Lord, hear our prayer.", r: "And let our cry come unto thee." },
];

export const PENITENTIAL_SPARE =
  "O LORD, we beseech thee, mercifully hear our prayers, and spare all those who confess their sins unto thee; that they, whose consciences by sin are accused, by thy merciful pardon may be absolved; through Christ our Lord. Amen.";

export const PENITENTIAL_MIGHTY =
  "O MOST mighty God, and merciful Father, who hast compassion upon all men, and who wouldest not the death of a sinner, but rather that he should turn from his sin, and be saved; Mercifully forgive us our trespasses; receive and comfort us, who are grieved and wearied with the burden of our sins. Thy property is always to have mercy; to thee only it appertaineth to forgive sins. Spare us therefore, good Lord, spare thy people, whom thou hast redeemed; enter not into judgment with thy servants; but so turn thine anger from us, who meekly acknowledge our transgressions, and truly repent us of our faults, and so make haste to help us in this world, that we may ever live with thee in the world to come; through Jesus Christ our Lord. Amen.";

export const PENITENTIAL_TURN_RUBRIC =
  "Then shall the People say this that followeth, after the Minister.";

export const PENITENTIAL_TURN =
  "TURN thou us, O good Lord, and so shall we be turned. Be favourable, O Lord, Be favourable to thy people, Who turn to thee in weeping, fasting, and praying. For thou art a merciful God, Full of compassion, Long-suffering, and of great pity. Thou sparest when we deserve punishment, And in thy wrath thinkest upon mercy. Spare thy people, good Lord, spare them, And let not thine heritage be brought to confusion. Hear us, O Lord, for thy mercy is great, And after the multitude of thy mercies look upon us; Through the merits and mediation of thy blessed Son, Jesus Christ our Lord. Amen.";

export const PENITENTIAL_NATURE =
  "O GOD, whose nature and property is ever to have mercy and to forgive; Receive our humble petitions; and though we be tied and bound with the chain of our sins, yet let the pitifulness of thy great mercy loose us; for the honour of Jesus Christ, our Mediator and Advocate. Amen.";

export const PENITENTIAL_BLESSING =
  "THE Lord bless us, and keep us. The Lord make his face to shine upon us, and be gracious unto us. The Lord lift up his countenance upon us, and give us peace, both now and evermore. Amen.";
