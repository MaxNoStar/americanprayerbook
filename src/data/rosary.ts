import type { RosarySet } from "@/lib/office/types";

export const SIGN_OF_THE_CROSS =
  "In the Name of the Father, and of the Son, and of the Holy Ghost. Amen.";

/** Pre-Tridentine Hail Mary: the angelic and evangelical greeting, ending at the Holy Name. */
export const HAIL_MARY =
  "Hail Mary, full of grace, the Lord is with thee; blessed art thou among women, and blessed is the fruit of thy womb, Jesus Christ. Amen.";

/** Hail Mary as fixed by the time of Trent, with the petition to Holy Mary. */
export const HAIL_MARY_TRENT =
  "Hail Mary, full of grace, the Lord is with thee; blessed art thou among women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.";

export const HAIL_HOLY_QUEEN =
  "Hail, holy Queen, Mother of mercy, our life, our sweetness, and our hope. To thee do we cry, poor banished children of Eve. To thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious advocate, thine eyes of mercy toward us, and after this our exile show unto us the blessed fruit of thy womb, Jesus. O clement, O loving, O sweet Virgin Mary.";

/** Said after the Glory be of each decade, as asked at Fatima. */
export const FATIMA_PRAYER =
  "O my Jesus, forgive us our sins, save us from the fires of hell, and lead all souls to Heaven, especially those who are most in need of thy mercy. Amen.";

export const GLORY_BE =
  "Glory be to the Father, and to the Son, and to the Holy Ghost; As it was in the beginning, is now, and ever shall be, world without end. Amen.";

export const ROSARY_COLLECT =
  "O GOD, whose only-begotten Son, by his life, death, and resurrection, hath purchased for us the rewards of eternal life; Grant, we beseech thee, that meditating upon these mysteries of the most holy Rosary of the Blessed Virgin Mary, we may imitate what they contain, and obtain what they promise; through the same Christ our Lord. Amen.";

export const TRISAGION = "Holy God, Holy and Mighty, Holy Immortal One, have mercy upon us.";

export const JESUS_PRAYER = "Lord Jesus Christ, Son of God, have mercy upon me, a sinner.";

export const INVITATORY = {
  v: "O God, make speed to save us.",
  r: "O Lord, make haste to help us.",
};

export type Mystery = {
  title: string;
  fruit: string;
  verse: string;
  ref: string;
};

export const MYSTERY_SETS: Record<RosarySet, { name: string; days: string; mysteries: Mystery[] }> = {
  joyful: {
    name: "The Joyful Mysteries",
    days: "Monday and Saturday",
    mysteries: [
      {
        title: "The Annunciation",
        fruit: "Humility",
        verse: "Hail, thou that art highly favoured, the Lord is with thee: blessed art thou among women.",
        ref: "St. Luke i. 28.",
      },
      {
        title: "The Visitation",
        fruit: "Charity",
        verse: "And it came to pass, that, when Elisabeth heard the salutation of Mary, the babe leaped in her womb.",
        ref: "St. Luke i. 41.",
      },
      {
        title: "The Nativity",
        fruit: "Poverty of spirit",
        verse: "And she brought forth her firstborn son, and wrapped him in swaddling clothes, and laid him in a manger.",
        ref: "St. Luke ii. 7.",
      },
      {
        title: "The Presentation",
        fruit: "Obedience",
        verse: "They brought him to Jerusalem, to present him to the Lord.",
        ref: "St. Luke ii. 22.",
      },
      {
        title: "The Finding in the Temple",
        fruit: "Piety",
        verse: "They found him in the temple, sitting in the midst of the doctors, both hearing them, and asking them questions.",
        ref: "St. Luke ii. 46.",
      },
    ],
  },
  sorrowful: {
    name: "The Sorrowful Mysteries",
    days: "Tuesday and Friday",
    mysteries: [
      {
        title: "The Agony in the Garden",
        fruit: "Contrition",
        verse: "Father, if thou be willing, remove this cup from me: nevertheless not my will, but thine, be done.",
        ref: "St. Luke xxii. 42.",
      },
      {
        title: "The Scourging at the Pillar",
        fruit: "Mortification",
        verse: "Then Pilate therefore took Jesus, and scourged him.",
        ref: "St. John xix. 1.",
      },
      {
        title: "The Crowning with Thorns",
        fruit: "Courage",
        verse: "And the soldiers platted a crown of thorns, and put it on his head.",
        ref: "St. John xix. 2.",
      },
      {
        title: "The Carrying of the Cross",
        fruit: "Patience",
        verse: "And he bearing his cross went forth into a place called the place of a skull.",
        ref: "St. John xix. 17.",
      },
      {
        title: "The Crucifixion",
        fruit: "Perseverance",
        verse: "When Jesus therefore had received the vinegar, he said, It is finished: and he bowed his head, and gave up the ghost.",
        ref: "St. John xix. 30.",
      },
    ],
  },
  glorious: {
    name: "The Glorious Mysteries",
    days: "Wednesday and Sunday",
    mysteries: [
      {
        title: "The Resurrection",
        fruit: "Faith",
        verse: "He is risen; he is not here: behold the place where they laid him.",
        ref: "St. Mark xvi. 6.",
      },
      {
        title: "The Ascension",
        fruit: "Hope",
        verse: "While they beheld, he was taken up; and a cloud received him out of their sight.",
        ref: "Acts i. 9.",
      },
      {
        title: "The Descent of the Holy Ghost",
        fruit: "Love",
        verse: "They were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance.",
        ref: "Acts ii. 4.",
      },
      {
        title: "The Communion of Saints",
        fruit: "Fellowship in the Body of Christ",
        verse: "Seeing we also are compassed about with so great a cloud of witnesses, let us run with patience the race that is set before us.",
        ref: "Hebrews xii. 1.",
      },
      {
        title: "The Coming of the New Heaven and the New Earth",
        fruit: "The hope of glory",
        verse: "And I saw a new heaven and a new earth: for the first heaven and the first earth were passed away. And he that sat upon the throne said, Behold, I make all things new.",
        ref: "Rev. xxi. 1, 5.",
      },
    ],
  },
  luminous: {
    name: "The Luminous Mysteries",
    days: "Thursday",
    mysteries: [
      {
        title: "The Baptism in the Jordan",
        fruit: "Openness to the Holy Ghost",
        verse: "This is my beloved Son, in whom I am well pleased.",
        ref: "St. Matthew iii. 17.",
      },
      {
        title: "The Wedding at Cana",
        fruit: "To Jesus through Mary",
        verse: "Whatsoever he saith unto you, do it.",
        ref: "St. John ii. 5.",
      },
      {
        title: "The Proclamation of the Kingdom",
        fruit: "Conversion",
        verse: "The time is fulfilled, and the kingdom of God is at hand: repent ye, and believe the gospel.",
        ref: "St. Mark i. 15.",
      },
      {
        title: "The Transfiguration",
        fruit: "Desire for holiness",
        verse: "And was transfigured before them: and his face did shine as the sun, and his raiment was white as the light.",
        ref: "St. Matthew xvii. 2.",
      },
      {
        title: "The Institution of the Holy Eucharist",
        fruit: "Love of the Blessed Sacrament",
        verse: "This is my body which is given for you: this do in remembrance of me.",
        ref: "St. Luke xxii. 19.",
      },
    ],
  },
};

export function suggestedSet(weekday: number): RosarySet {
  // 0 Sun
  if (weekday === 0 || weekday === 3) return "glorious";
  if (weekday === 2 || weekday === 5) return "sorrowful";
  if (weekday === 4) return "luminous";
  return "joyful";
}

/** Trent weekday use: Joyful Monday and Thursday, Sorrowful Tuesday and Friday, Glorious the rest. */
export function suggestedTrentSet(weekday: number): Exclude<RosarySet, "luminous"> {
  if (weekday === 2 || weekday === 5) return "sorrowful";
  if (weekday === 1 || weekday === 4) return "joyful";
  return "glorious";
}

const TRENT_GLORIOUS: Mystery[] = [
  {
    title: "The Resurrection",
    fruit: "Faith",
    verse: "He is risen; he is not here: behold the place where they laid him.",
    ref: "St. Mark xvi. 6.",
  },
  {
    title: "The Ascension",
    fruit: "Hope",
    verse: "While they beheld, he was taken up; and a cloud received him out of their sight.",
    ref: "Acts i. 9.",
  },
  {
    title: "The Descent of the Holy Ghost",
    fruit: "Love",
    verse: "They were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance.",
    ref: "Acts ii. 4.",
  },
  {
    title: "The Assumption",
    fruit: "A holy death",
    verse: "Arise, O Lord, into thy rest; thou, and the ark of thy strength.",
    ref: "Psalm cxxxii. 8.",
  },
  {
    title: "The Coronation",
    fruit: "Perseverance",
    verse: "And there appeared a great wonder in heaven; a woman clothed with the sun, and the moon under her feet, and upon her head a crown of twelve stars.",
    ref: "Rev. xii. 1.",
  },
];

export function trentMysteries(set: RosarySet): Mystery[] {
  if (set === "glorious") return TRENT_GLORIOUS;
  if (set === "luminous") return MYSTERY_SETS.luminous.mysteries;
  if (set === "sorrowful") return MYSTERY_SETS.sorrowful.mysteries;
  return MYSTERY_SETS.joyful.mysteries;
}

export type BeadKind = "cross" | "large" | "small" | "cruciform" | "week" | "invitatory";

export type RosaryStep = {
  id: string;
  label: string;
  prayer: string;
  response?: string;
  rubric?: string;
  mystery?: Mystery;
  decade?: number;
  hailIndex?: number;
  bead: BeadKind;
};

/** Five-decade form: the traditional Our Father, without the Protestant doxology. */
const OUR_FATHER =
  "OUR Father, who art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done, On earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive those who trespass against us. And lead us not into temptation, But deliver us from evil. Amen.";

const LORDS_PRAYER =
  "OUR Father, who art in heaven, Hallowed be thy Name. Thy kingdom come. Thy will be done, On earth as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, As we forgive those who trespass against us. And lead us not into temptation, But deliver us from evil. For thine is the kingdom, and the power, and the glory, for ever and ever. Amen.";

const APOSTLES_CREED =
  "I BELIEVE in God the Father Almighty, Maker of heaven and earth:\n\nAnd in Jesus Christ his only Son our Lord: Who was conceived by the Holy Ghost, Born of the Virgin Mary: Suffered under Pontius Pilate, Was crucified, dead, and buried: He descended into hell; The third day he rose again from the dead: He ascended into heaven, And sitteth on the right hand of God the Father Almighty: From thence he shall come to judge the quick and the dead.\n\nI believe in the Holy Ghost: The holy Catholic Church; The Communion of Saints: The Forgiveness of sins: The Resurrection of the body: And the Life everlasting. Amen.";

function decadeSteps(
  hail: string,
  packName: string,
  mysteries: Mystery[],
  after: RosaryStep[],
  afterGlory?: (n: number, mystery: Mystery) => RosaryStep,
): RosaryStep[] {
  const steps: RosaryStep[] = [
    {
      id: "sign-open",
      label: "The Sign of the Cross",
      prayer: SIGN_OF_THE_CROSS,
      bead: "cross",
    },
    {
      id: "creed",
      label: "The Apostles’ Creed",
      prayer: APOSTLES_CREED,
      rubric: "On the crucifix.",
      bead: "cross",
    },
    {
      id: "of-open",
      label: "The Lord’s Prayer",
      prayer: OUR_FATHER,
      bead: "large",
    },
    {
      id: "hm-faith",
      label: "Hail Mary",
      prayer: hail,
      rubric: "For Faith.",
      hailIndex: 1,
      bead: "small",
    },
    {
      id: "hm-hope",
      label: "Hail Mary",
      prayer: hail,
      rubric: "For Hope.",
      hailIndex: 2,
      bead: "small",
    },
    {
      id: "hm-charity",
      label: "Hail Mary",
      prayer: hail,
      rubric: "For Charity.",
      hailIndex: 3,
      bead: "small",
    },
    {
      id: "gb-open",
      label: "Glory be",
      prayer: GLORY_BE,
      bead: "large",
    },
  ];

  mysteries.forEach((mystery, d) => {
    const n = d + 1;
    steps.push({
      id: `d${n}-of`,
      label: "The Lord’s Prayer",
      prayer: OUR_FATHER,
      mystery,
      decade: n,
      rubric: `${packName.replace("The ", "")} · ${n} of 5`,
      bead: "large",
    });
    for (let i = 1; i <= 10; i++) {
      steps.push({
        id: `d${n}-hm${i}`,
        label: "Hail Mary",
        prayer: hail,
        mystery,
        decade: n,
        hailIndex: i,
        rubric: `${mystery.title} · ${i} of 10`,
        bead: "small",
      });
    }
    steps.push({
      id: `d${n}-gb`,
      label: "Glory be",
      prayer: GLORY_BE,
      mystery,
      decade: n,
      bead: "large",
    });
    if (afterGlory) steps.push(afterGlory(n, mystery));
  });

  steps.push(...after);
  return steps;
}

const DECADE_CLOSE: RosaryStep[] = [
  {
    id: "collect",
    label: "The Collect",
    prayer: ROSARY_COLLECT,
    bead: "large",
  },
  {
    id: "sign-close",
    label: "The Sign of the Cross",
    prayer: SIGN_OF_THE_CROSS,
    bead: "cross",
  },
];

export function fiveDecadeSteps(set: RosarySet): RosaryStep[] {
  const pack = MYSTERY_SETS[set];
  return decadeSteps(HAIL_MARY, pack.name, pack.mysteries, DECADE_CLOSE);
}

export function trentSteps(set: RosarySet): RosaryStep[] {
  const mysteries = trentMysteries(set);
  const name =
    set === "sorrowful"
      ? "The Sorrowful Mysteries"
      : set === "glorious"
        ? "The Glorious Mysteries"
        : set === "luminous"
          ? "The Luminous Mysteries"
          : "The Joyful Mysteries";
  return decadeSteps(
    HAIL_MARY_TRENT,
    name,
    mysteries,
    [
      {
        id: "hail-holy-queen",
        label: "Hail, holy Queen",
        prayer: HAIL_HOLY_QUEEN,
        response: "Pray for us, O holy Mother of God. That we may be made worthy of the promises of Christ.",
        rubric: "Then the versicle.",
        bead: "large",
      },
    {
      id: "collect",
      label: "The Collect",
      prayer: ROSARY_COLLECT,
      bead: "large",
    },
    {
      id: "st-michael",
      label: "The Prayer to St. Michael",
      prayer: ST_MICHAEL,
      bead: "large",
    },
    {
      id: "sign-close",
      label: "The Sign of the Cross",
      prayer: SIGN_OF_THE_CROSS,
      bead: "cross",
    },
  ],
    (n, mystery) => ({
      id: `d${n}-fatima`,
      label: "The Fatima Prayer",
      prayer: FATIMA_PRAYER,
      mystery,
      decade: n,
      rubric: "After the Glory be.",
      bead: "large",
    }),
  );
}

export function anglicanSteps(): RosaryStep[] {
  const steps: RosaryStep[] = [
    {
      id: "a-cross",
      label: "The Cross",
      prayer: SIGN_OF_THE_CROSS,
      bead: "cross",
    },
    {
      id: "a-inv",
      label: "The Invitatory",
      prayer: INVITATORY.v,
      response: INVITATORY.r,
      rubric: "Then the Gloria Patri.",
      bead: "invitatory",
    },
    {
      id: "a-inv-gb",
      label: "Glory be",
      prayer: GLORY_BE,
      bead: "invitatory",
    },
  ];

  for (let w = 1; w <= 4; w++) {
    steps.push({
      id: `a-cf${w}`,
      label: "The Cruciform",
      prayer: TRISAGION,
      decade: w,
      rubric: `Week ${w} of 4`,
      bead: "cruciform",
    });
    for (let i = 1; i <= 7; i++) {
      steps.push({
        id: `a-w${w}-${i}`,
        label: "The Jesus Prayer",
        prayer: JESUS_PRAYER,
        decade: w,
        hailIndex: i,
        rubric: `Week ${w} · bead ${i} of 7`,
        bead: "week",
      });
    }
  }

  steps.push({
    id: "a-close-of",
    label: "The Lord’s Prayer",
    prayer: LORDS_PRAYER,
    rubric: "Returning to the Cross.",
    bead: "cross",
  });
  steps.push({
    id: "a-grace",
    label: "The Grace",
    prayer:
      "The grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all evermore. Amen.",
    bead: "cross",
  });
  steps.push({
    id: "a-sign-close",
    label: "The Sign of the Cross",
    prayer: SIGN_OF_THE_CROSS,
    bead: "cross",
  });

  return steps;
}

const ST_MICHAEL =
  "SAINT Michael the Archangel, defend us in battle; be our defence against the wickedness and snares of the devil. May God rebuke him, we humbly pray; and do thou, O Prince of the heavenly host, by the power of God, thrust into hell Satan and all the evil spirits who wander through the world for the ruin of souls. Amen.";

const PACHOMIUS_GLORY =
  "Glory to the Father, and to the Son, and to the Holy Spirit, both now and ever, and unto the ages of ages. Amen.";

const PACHOMIUS_TRISAGION = "Holy God, Holy Mighty, Holy Immortal, have mercy on us.";

const PACHOMIUS_OUR_FATHER =
  "Our Father, Who art in the Heavens, hallowed be Thy Name. Thy Kingdom come, Thy will be done, on earth as it is in Heaven. Give us this day our daily bread, and forgive us our debts, as we forgive our debtors; and lead us not into temptation, but deliver us from the evil one.";

const PACHOMIUS_JESUS = "O Lord, Jesus Christ, Son of God, have mercy on me, a sinner.";

const HEAVENLY_KING =
  "O Heavenly King, Comforter, Spirit of Truth, Who art everywhere present and fillest all things, Treasury of good things and Giver of life: Come and dwell in us, and cleanse us of all impurity, and save our souls, O Good One.";

const MOST_HOLY_TRINITY =
  "O Most Holy Trinity, have mercy on us. O Lord, blot out our sins. O Master, pardon our iniquities. O Holy One, visit and heal our infirmities for Thy name's sake.";

const PSALM_50 =
  "Have mercy on me, O God, according to Thy great mercy; and according to the multitude of Thy compassions blot out my transgression. Wash me thoroughly from mine iniquity, and cleanse me from my sin. For I know mine iniquity, and my sin is ever before me. Against Thee only have I sinned and done this evil before Thee, that Thou mightest be justified in Thy words, and prevail when Thou art judged. For behold, I was conceived in iniquities, and in sins did my mother bear me. For behold, Thou hast loved truth; the hidden and secret things of Thy wisdom hast Thou made manifest unto me. Thou shalt sprinkle me with hyssop, and I shall be made clean; Thou shalt wash me, and I shall be made whiter than snow. Thou shalt make me to hear joy and gladness; the bones that be humbled, they shall rejoice. Turn Thy face away from my sins, and blot out all mine iniquities. Create in me a clean heart, O God, and renew a right spirit within me. Cast me not away from Thy presence, and take not Thy Holy Spirit from me. Restore unto me the joy of Thy salvation, and with Thy governing Spirit establish me. I shall teach transgressors Thy ways, and the ungodly shall turn back unto Thee. Deliver me from blood-guiltiness, O God, Thou God of my salvation; my tongue shall rejoice in Thy righteousness. O Lord, Thou shalt open my lips, and my mouth shall declare Thy praise. For if Thou hadst desired sacrifice, I had given it; with whole-burnt offerings Thou shalt not be pleased. A sacrifice unto God is a broken spirit; a heart that is broken and humbled God will not despise. Do good, O Lord, in Thy good pleasure unto Zion, and let the walls of Jerusalem be builded. Then shalt Thou be pleased with a sacrifice of righteousness, with oblation and whole-burnt offerings. Then shall they offer bullocks upon Thine altar.";

const SYMBOL_OF_FAITH =
  "I believe in one God, the Father Almighty, Maker of heaven and earth and of all things visible and invisible. And in one Lord Jesus Christ, the Son of God, the Only-begotten, begotten of the Father before all ages; Light of Light, true God of true God; begotten, not made; of one essence with the Father, by Whom all things were made; Who for us men and for our salvation came down from the heavens, and was incarnate of the Holy Spirit and the Virgin Mary, and became man; And was crucified for us under Pontius Pilate, and suffered and was buried; And arose again on the third day according to the Scriptures; And ascended into the heavens, and sitteth at the right hand of the Father; And shall come again, with glory, to judge both the living and the dead; Whose kingdom shall have no end. And in the Holy Spirit, the Lord, the Giver of life; Who proceedeth from the Father; Who with the Father and the Son together is worshipped and glorified; Who spake by the prophets. In One, Holy, Catholic, and Apostolic Church. I confess one baptism for the remission of sins. I look for the resurrection of the dead, And the life of the age to come. Amen.";

const IT_IS_TRULY_MEET =
  "It is truly meet to bless thee, the Theotokos, ever blessed and most blameless, and Mother of our God. More honorable than the Cherubim, and beyond compare more glorious than the Seraphim, who without corruption gavest birth to God the Word, the very Theotokos, thee do we magnify.";

const PACHOMIUS_DISMISSAL =
  "O Lord Jesus Christ, Son of God, for the sake of the prayers of Thy most pure Mother, of our holy and God-bearing fathers, and all the saints, have mercy on us and save us, for Thou art good and the Lover of mankind. Amen.";

const WORSHIP =
  "O come, let us worship God our King.\nO come, let us worship and fall down before Christ our King and God.\nO come, let us worship and fall down before Christ Himself, our King and God.";

function times(id: string, label: string, prayer: string, rubric: string): RosaryStep {
  return { id, label, prayer, rubric, bead: "small" };
}

/** The rule an angel gave to Saint Pachomius: Trisagion, Lord’s Prayer, Psalm 50, the Creed, and one hundred Jesus Prayers. */
export function pachomiusSteps(): RosaryStep[] {
  const steps: RosaryStep[] = [
    {
      id: "p-blessing",
      label: "The Blessing",
      prayer: "Through the prayers of our holy Fathers, O Lord Jesus Christ our God, have mercy on us. Amen.",
      bead: "large",
    },
    {
      id: "p-glory-thee",
      label: "Glory to Thee",
      prayer: "Glory to Thee, our God, glory to Thee.",
      bead: "large",
    },
    {
      id: "p-heavenly",
      label: "O Heavenly King",
      prayer: HEAVENLY_KING,
      bead: "large",
    },
    times("p-trisagion", "The Trisagion (3×)", PACHOMIUS_TRISAGION, "Thrice."),
    { id: "p-gb-1", label: "Glory be", prayer: PACHOMIUS_GLORY, bead: "large" },
    { id: "p-trinity", label: "O Most Holy Trinity", prayer: MOST_HOLY_TRINITY, bead: "large" },
    times("p-kyrie-a", "Lord, have mercy (3×)", "Lord, have mercy.", "Thrice."),
    { id: "p-gb-2", label: "Glory be", prayer: PACHOMIUS_GLORY, bead: "large" },
    {
      id: "p-of",
      label: "The Lord’s Prayer",
      prayer: PACHOMIUS_OUR_FATHER,
      bead: "large",
    },
    {
      id: "p-have-mercy-us",
      label: "Have mercy on us",
      prayer: "O Lord, Jesus Christ, Son of God, have mercy on us. Amen.",
      bead: "large",
    },
    times("p-kyrie-b", "Lord, have mercy (12×)", "Lord, have mercy.", "Twelve times."),
    { id: "p-gb-3", label: "Glory be", prayer: PACHOMIUS_GLORY, bead: "large" },
    {
      id: "p-worship",
      label: "O come, let us worship",
      prayer: WORSHIP,
      bead: "large",
    },
    {
      id: "p-psalm",
      label: "Psalm 50",
      prayer: PSALM_50,
      bead: "large",
    },
    {
      id: "p-creed",
      label: "The Creed",
      prayer: SYMBOL_OF_FAITH,
      bead: "large",
    },
  ];

  for (let i = 1; i <= 100; i++) {
    steps.push({
      id: `p-jesus-${i}`,
      label: "The Jesus Prayer",
      prayer: PACHOMIUS_JESUS,
      rubric: `${i} of 100`,
      hailIndex: i,
      bead: "week",
    });
  }

  steps.push(
    {
      id: "p-meet",
      label: "It is truly meet",
      prayer: IT_IS_TRULY_MEET,
      bead: "large",
    },
    { id: "p-gb-4", label: "Glory be", prayer: PACHOMIUS_GLORY, bead: "large" },
    times("p-kyrie-c", "Lord, have mercy (3×)", "Lord, have mercy.", "Thrice."),
    {
      id: "p-bless",
      label: "O Lord, bless",
      prayer: "O Lord, Bless.",
      bead: "large",
    },
    {
      id: "p-dismissal",
      label: "The Dismissal",
      prayer: PACHOMIUS_DISMISSAL,
      bead: "large",
    },
  );
  return steps;
}

export function pachomiusLandmarks(steps: RosaryStep[]): RosaryLandmark[] {
  const want: Array<[string, string]> = [
    ["p-trisagion", "The Trisagion"],
    ["p-of", "The Lord’s Prayer"],
    ["p-psalm", "Psalm 50"],
    ["p-creed", "The Creed"],
    ["p-jesus-1", "The Jesus Prayer"],
    ["p-jesus-25", "Jesus Prayer 25"],
    ["p-jesus-50", "Jesus Prayer 50"],
    ["p-jesus-75", "Jesus Prayer 75"],
    ["p-meet", "The Dismissal"],
  ];
  const marks: RosaryLandmark[] = [{ id: "opening", label: "The Opening", index: 0 }];
  for (const [id, label] of want) {
    const index = steps.findIndex((s) => s.id === id);
    if (index >= 0) marks.push({ id, label, index });
  }
  return marks;
}

export type RosaryLandmark = {
  id: string;
  label: string;
  roman?: string;
  index: number;
};

export function decadeLandmarks(steps: RosaryStep[]): RosaryLandmark[] {
  const romans = ["I", "II", "III", "IV", "V"];
  const marks: RosaryLandmark[] = [{ id: "opening", label: "The Opening", index: 0 }];
  for (let n = 1; n <= 5; n++) {
    const index = steps.findIndex((s) => s.id === `d${n}-of`);
    if (index < 0) continue;
    marks.push({
      id: `d${n}`,
      label: steps[index]?.mystery?.title ?? `Mystery ${n}`,
      roman: romans[n - 1],
      index,
    });
  }
  const queen = steps.findIndex((s) => s.id === "hail-holy-queen");
  if (queen >= 0) {
    marks.push({ id: "hail-holy-queen", label: "Hail, holy Queen", index: queen });
  } else {
    const collect = steps.findIndex((s) => s.id === "collect");
    if (collect >= 0) marks.push({ id: "collect", label: "The Collect", index: collect });
  }
  return marks;
}

export function fiveDecadeLandmarks(set: RosarySet): RosaryLandmark[] {
  return decadeLandmarks(fiveDecadeSteps(set));
}

export function activeLandmarkId(stepIndex: number, landmarks: RosaryLandmark[]): string {
  let id = landmarks[0]?.id ?? "opening";
  for (const mark of landmarks) {
    if (stepIndex >= mark.index) id = mark.id;
  }
  return id;
}
