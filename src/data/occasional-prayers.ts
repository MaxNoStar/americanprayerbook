/**
 * Verbatim occasional Prayers and Thanksgivings from the American 1928 Book of
 * Common Prayer (pp. 35–53, omitting A Bidding Prayer and Family Prayer:
 * Additional Prayers) and the historic 1662 Book of Common Prayer (Sealed Book,
 * excluding A Collect or Prayer for all Conditions of men and A General
 * Thanksgiving, which are already part of the office).
 */

import type { PrayerBookId, StatePrayersId } from "../lib/office/types.ts";
import { EMBER_PRAYERS_1662, RUBRICS_1662 } from "./liturgy-1662.ts";

export type OccasionalKind = "prayers" | "thanksgivings";

export type OccasionalPrayer = {
  id: string;
  kind: OccasionalKind;
  title: string;
  label: string;
  hint?: string;
  rubricBefore?: string;
  rubricAfter?: string;
  text: string;
  autoTag?: "ember-1662";
};

/** Verbatim 1789/1928 American BCP Prayer for Congress, also used in 1662 US Civil mode. */
const PRAYER_CONGRESS_TEXT =
  "MOST gracious God, we humbly beseech thee, as for the people of these United States in general, so especially for their Senate and Representatives in Congress assembled; that thou wouldest be pleased to direct and prosper all their consultations, to the advancement of thy glory, the good of thy Church, the safety, honour, and welfare of thy people; that all things may be so ordered and settled by their endeavours, upon the best and surest foundations, that peace and happiness, truth and justice, religion and piety, may be established among us for all generations. These and all other necessaries, for them, for us, and thy whole Church, we humbly beg in the Name and mediation of Jesus Christ, our most blessed Lord and Saviour. Amen.";

const RUBRIC_CONGRESS = "To be used during their Session.";
const RUBRIC_HOLY_ORDERS_1928 = "To be used in the Weeks preceding the stated Times of Ordination.";
const RUBRIC_FRUITFUL_SEASONS_1928 = "To be used on Rogation-Sunday and the Rogation-days.";

/**
 * American 1928 BCP Prayers and Thanksgivings (pp. 35–53, excluding A Bidding
 * Prayer): 33 prayer headings / 36 individual prayer texts + 10 thanksgivings
 * = 46 entries, in canonical Prayer Book order.
 */
export const OCCASIONAL_1928: readonly OccasionalPrayer[] = [
  // Prayers (pp. 35–46)
  {
    id: "1928-congress",
    kind: "prayers",
    title: "A Prayer for Congress",
    label: "A Prayer for Congress",
    rubricBefore: RUBRIC_CONGRESS,
    text: PRAYER_CONGRESS_TEXT,
  },
  {
    id: "1928-state-legislature",
    kind: "prayers",
    title: "For a State Legislature",
    label: "For a State Legislature",
    text: "O GOD, the fountain of wisdom, whose statutes are good and gracious and whose law is truth; We beseech thee so to guide and bless the Legislature of this State, that it may ordain for our governance only such things as please thee, to the glory of thy Name and the welfare of the people; through Jesus Christ, thy Son, our Lord. Amen.",
  },
  {
    id: "1928-courts",
    kind: "prayers",
    title: "For Courts of Justice",
    label: "For Courts of Justice",
    text: "ALMIGHTY God, who sittest in the throne judging right; We humbly beseech thee to bless the courts of justice and the magistrates in all this land; and give unto them the spirit of wisdom and understanding, that they may discern the truth and impartially administer the law in the fear of thee alone; through him who shall come to be our judge, thy Son, our Saviour, Jesus Christ. Amen.",
  },
  {
    id: "1928-country",
    kind: "prayers",
    title: "For our Country",
    label: "For our Country",
    text: "ALMIGHTY God, who hast given us this good land for our heritage; We humbly beseech thee that we may always prove ourselves a people mindful of thy favour and glad to do thy will. Bless our land with honourable industry, sound learning, and pure manners. Save us from violence, discord, and confusion; from pride and arrogancy, and from every evil way. Defend our liberties, and fashion into one united people the multitudes brought hither out of many kindreds and tongues. Endue with the spirit of wisdom those to whom in thy Name we entrust the authority of government, that there may be justice and peace at home, and that, through obedience to thy law, we may show forth thy praise among the nations of the earth. In the time of prosperity, fill our hearts with thankfulness, and in the day of trouble, suffer not our trust in thee to fail; all which we ask through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-convention",
    kind: "prayers",
    title: "A Prayer to be used at the Meetings of Convention",
    label: "For Meetings of Convention",
    rubricAfter:
      "During, or before, the session of any General or Diocesan Convention, the above Prayer may be used by all Congregations of this Church, or of the Diocese concerned; the clause, here assembled in thy Name, being changed to now assembled [or about to assemble] in thy Name and Presence; and the clause, govern us in our work, to govern them in their work.",
    text: "ALMIGHTY and everlasting God, who by thy Holy Spirit didst preside in the Council of the blessed Apostles, and hast promised, through thy Son Jesus Christ, to be with thy Church to the end of the world; We beseech thee to be with the Council of thy Church here assembled in thy Name and Presence. Save us from all error, ignorance, pride, and prejudice; and of thy great mercy vouchsafe, we beseech thee, so to direct, sanctify, and govern us in our work, by the mighty power of the Holy Ghost, that the comfortable Gospel of Christ may be truly preached, truly received, and truly followed, in all places, to the breaking down the kingdom of sin, Satan, and death; till at length the whole of thy dispersed sheep, being gathered into one fold, shall become partakers of everlasting life; through the merits and death of Jesus Christ our Saviour. Amen.",
  },
  {
    id: "1928-church",
    kind: "prayers",
    title: "For the Church",
    label: "For the Church",
    text: "O GRACIOUS Father, we humbly beseech thee for thy holy Catholic Church; that thou wouldest be pleased to fill it with all truth, in all peace. Where it is corrupt, purify it; where it is in error, direct it; where in any thing it is amiss, reform it. Where it is right, establish it; where it is in want, provide for it; where it is divided, reunite it; for the sake of him who died and rose again, and ever liveth to make intercession for us, Jesus Christ, thy Son, our Lord. Amen.",
  },
  {
    id: "1928-unity",
    kind: "prayers",
    title: "For the Unity of God’s People",
    label: "For the Unity of God’s People",
    text: "O GOD, the Father of our Lord Jesus Christ, our only Saviour, the Prince of Peace; Give us grace seriously to lay to heart the great dangers we are in by our unhappy divisions. Take away all hatred and prejudice, and whatsoever else may hinder us from godly union and concord: that as there is but one Body and one Spirit, and one hope of our calling, one Lord, one Faith, one Baptism, one God and Father of us all, so we may be all of one heart and of one soul, united in one holy bond of truth and peace, of faith and charity, and may with one mind and one mouth glorify thee; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-missions-1",
    kind: "prayers",
    title: "For Missions",
    label: "For Missions (I)",
    hint: "O God, who hast made of one blood…",
    text: "O GOD, who hast made of one blood all nations of men for to dwell on the face of the whole earth, and didst send thy blessed Son to preach peace to them that are far off and to them that are nigh; Grant that all men everywhere may seek after thee and find thee. Bring the nations into thy fold, pour out thy Spirit upon all flesh, and hasten thy kingdom; through the same thy Son Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-missions-2",
    kind: "prayers",
    title: "For Missions",
    label: "For Missions (II)",
    hint: "Almighty God, whose compassions fail not…",
    text: "ALMIGHTY God, whose compassions fail not, and whose loving-kindness reacheth unto the world’s end; We give thee humble thanks for opening heathen lands to the light of thy truth; for making paths in the deep waters and highways in the desert; and for planting thy Church in all the earth. Grant, we beseech thee, unto us thy servants, that with lively faith we may labour abundantly to make known to all men thy blessed gift of eternal life; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-holy-orders-1",
    kind: "prayers",
    title: "For those who are to be admitted into Holy Orders",
    label: "For Holy Orders (I)",
    hint: "Almighty God, our heavenly Father…",
    rubricBefore: RUBRIC_HOLY_ORDERS_1928,
    text: "ALMIGHTY God, our heavenly Father, who hast purchased to thyself an universal Church by the precious blood of thy dear Son; Mercifully look upon the same, and at this time so guide and govern the minds of thy servants the Bishops and Pastors of thy flock, that they may lay hands suddenly on no man, but faithfully and wisely make choice of fit persons, to serve in the sacred Ministry of thy Church. And to those who shall be ordained to any holy function, give thy grace and heavenly benediction; that both by their life and doctrine they may show forth thy glory, and set forward the salvation of all men; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-holy-orders-2",
    kind: "prayers",
    title: "For those who are to be admitted into Holy Orders",
    label: "For Holy Orders (II)",
    hint: "Almighty God, the giver of all good gifts…",
    rubricBefore: RUBRIC_HOLY_ORDERS_1928,
    text: "ALMIGHTY God, the giver of all good gifts, who of thy divine providence hast appointed divers Orders in thy Church; Give thy grace, we humbly beseech thee, to all those who are to be called to any office and administration in the same; and so replenish them with the truth of thy doctrine, and endue them with innocency of life, that they may faithfully serve before thee, to the glory of thy great Name, and the benefit of thy holy Church; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-increase-ministry",
    kind: "prayers",
    title: "For the Increase of the Ministry",
    label: "For the Increase of the Ministry",
    text: "O ALMIGHTY God, look mercifully upon the world which thou hast redeemed by the blood of thy dear Son, and incline the hearts of many to dedicate themselves to the sacred Ministry of thy Church; through the same thy Son Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-fruitful-seasons-1",
    kind: "prayers",
    title: "For Fruitful Seasons",
    label: "For Fruitful Seasons (I)",
    hint: "Almighty God, who hast blessed the earth…",
    rubricBefore: RUBRIC_FRUITFUL_SEASONS_1928,
    text: "ALMIGHTY God, who hast blessed the earth that it should be fruitful and bring forth whatsoever is needful for the life of man, and hast commanded us to work with quietness, and eat our own bread; Bless the labours of the husbandman, and grant such seasonable weather that we may gather in the fruits of the earth, and ever rejoice in thy goodness, to the praise of thy holy Name; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-fruitful-seasons-2",
    kind: "prayers",
    title: "For Fruitful Seasons",
    label: "For Fruitful Seasons (II)",
    hint: "O gracious Father, who openest thine hand…",
    rubricBefore: RUBRIC_FRUITFUL_SEASONS_1928,
    text: "O GRACIOUS Father, who openest thine hand and fillest all things living with plenteousness; We beseech thee of thine infinite goodness to hear us, who now make our prayers and supplications unto thee. Remember not our sins, but thy promises of mercy. Vouchsafe to bless the lands and multiply the harvests of the world. Let thy breath go forth that it may renew the face of the earth. Show thy loving-kindness, that our land may give her increase; and so fill us with good things that the poor and needy may give thanks unto thy Name; through Christ our Lord. Amen.",
  },
  {
    id: "1928-rain",
    kind: "prayers",
    title: "For Rain",
    label: "For Rain",
    text: "O GOD, heavenly Father, who by thy Son Jesus Christ hast promised to all those who seek thy kingdom, and the righteousness thereof, all things necessary to their bodily sustenance; Send us, we beseech thee, in this our necessity, such moderate rain and showers, that we may receive the fruits of the earth to our comfort, and to thy honour; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-fair-weather",
    kind: "prayers",
    title: "For Fair Weather",
    label: "For Fair Weather",
    text: "ALMIGHTY and most merciful Father, we humbly beseech thee, of thy great goodness, to restrain those immoderate rains, wherewith thou hast afflicted us. And we pray thee to send us such seasonable weather, that the earth may, in due time, yield her increase for our use and benefit; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-dearth",
    kind: "prayers",
    title: "In Time of Dearth and Famine",
    label: "In Time of Dearth and Famine",
    text: "O GOD, heavenly Father, whose gift it is that the rain doth fall, and the earth bring forth her increase; Behold, we beseech thee, the afflictions of thy people; increase the fruits of the earth by thy heavenly benediction; and grant that the scarcity and dearth, which we now most justly suffer for our sins, may, through thy goodness, be mercifully turned into plenty; for the love of Jesus Christ our Lord, to whom, with thee and the Holy Ghost, be all honour and glory, now and for ever. Amen.",
  },
  {
    id: "1928-war",
    kind: "prayers",
    title: "In Time of War and Tumults",
    label: "In Time of War and Tumults",
    text: "O ALMIGHTY God, the supreme Governor of all things, whose power no creature is able to resist, to whom it belongeth justly to punish sinners, and to be merciful to those who truly repent; Save and deliver us, we humbly beseech thee, from the hands of our enemies; that we, being armed with thy defence, may be preserved evermore from all perils, to glorify thee, who art the only giver of all victory; through the merits of thy Son, Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-calamity",
    kind: "prayers",
    title: "In Time of Calamity",
    label: "In Time of Calamity",
    text: "O GOD, merciful and compassionate, who art ever ready to hear the prayers of those who put their trust in thee; Graciously hearken to us who call upon thee, and grant us thy help in this our need; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-army",
    kind: "prayers",
    title: "For the Army",
    label: "For the Army",
    text: "O LORD God of Hosts, stretch forth, we pray thee, thine almighty arm to strengthen and protect the soldiers of our country. Support them in the day of battle, and in the time of peace keep them safe from all evil; endue them with courage and loyalty; and grant that in all things they may serve without reproach; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-navy",
    kind: "prayers",
    title: "For the Navy",
    label: "For the Navy",
    text: "O ETERNAL Lord God, who alone spreadest out the heavens, and rulest the raging of the sea; Vouchsafe to take into thy almighty and most gracious protection our country’s Navy, and all who serve therein. Preserve them from the dangers of the sea, and from the violence of the enemy; that they may be a safeguard unto the United States of America, and a security for such as pass on the seas upon their lawful occasions; that the inhabitants of our land may in peace and quietness serve thee our God, to the glory of thy Name; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-memorial-days",
    kind: "prayers",
    title: "Memorial Days",
    label: "Memorial Days",
    text: "ALMIGHTY God, our heavenly Father, in whose hands are the living and the dead; We give thee thanks for all those thy servants who have laid down their lives in the service of our country. Grant to them thy mercy and the light of thy presence, that the good work which thou hast begun in them may be perfected; through Jesus Christ thy Son our Lord. Amen.",
  },
  {
    id: "1928-schools",
    kind: "prayers",
    title: "For Schools, Colleges, and Universities",
    label: "For Schools, Colleges, and Universities",
    text: "ALMIGHTY God, we beseech thee, with thy gracious favour, to behold our universities, colleges, and schools, that knowledge may be increased among us, and all good learning flourish and abound; bless all who teach and all who learn; and grant that in humility of heart they may ever look unto thee, who art the fountain of all wisdom; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-religious-education",
    kind: "prayers",
    title: "For Religious Education",
    label: "For Religious Education",
    text: "ALMIGHTY God, our heavenly Father, who hast committed to thy holy Church the care and nurture of thy children; Enlighten with thy wisdom those who teach and those who learn, that, rejoicing in the knowledge of thy truth, they may worship thee and serve thee from generation to generation; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-children",
    kind: "prayers",
    title: "For Children",
    label: "For Children",
    text: "O LORD Jesus Christ, who dost embrace children with the arms of thy mercy, and dost make them living members of thy Church; Give them grace, we pray thee, to stand fast in thy faith, to obey thy word, and to abide in thy love; that, being made strong by thy Holy Spirit, they may resist temptation and overcome evil, and may rejoice in the life that now is, and dwell with thee in the life that is to come; through thy merits, O merciful Saviour, who with the Father and the Holy Spirit livest and reignest one God, world without end. Amen.",
  },
  {
    id: "1928-confirmed",
    kind: "prayers",
    title: "For those about to be Confirmed",
    label: "For those about to be Confirmed",
    text: "O GOD, who through the teaching of thy Son Jesus Christ didst prepare the disciples for the coming of the Comforter; Make ready, we beseech thee, the hearts and minds of thy servants who at this time are seeking to be strengthened by the gift of the Holy Spirit through the laying on of hands, that, drawing near with penitent and faithful hearts, they may evermore be filled with the power of his divine indwelling; through the same Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-christian-service",
    kind: "prayers",
    title: "For Christian Service",
    label: "For Christian Service",
    text: "O LORD, our heavenly Father, whose blessed Son came not to be ministered unto, but to minister; We beseech thee to bless all who, following in his steps, give themselves to the service of their fellow men. Endue them with wisdom, patience, and courage to strengthen the weak and raise up those who fall; that, being inspired by thy love, they may worthily minister in thy Name to the suffering, the friendless, and the needy; for the sake of him who laid down his life for us, the same thy Son, our Saviour, Jesus Christ. Amen.",
  },
  {
    id: "1928-social-justice",
    kind: "prayers",
    title: "For Social Justice",
    label: "For Social Justice",
    text: "ALMIGHTY God, who hast created man in thine own image; Grant us grace fearlessly to contend against evil, and to make no peace with oppression; and, that we may reverently use our freedom, help us to employ it in the maintenance of justice among men and nations, to the glory of thy holy Name; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-work",
    kind: "prayers",
    title: "For Every Man in his Work",
    label: "For Every Man in his Work",
    text: "ALMIGHTY God, our heavenly Father, who declarest thy glory and showest forth thy handiwork in the heavens and in the earth; Deliver us, we beseech thee, in our several callings, from the service of mammon, that we may do the work which thou givest us to do, in truth, in beauty, and in righteousness, with singleness of heart as thy servants, and to the benefit of our fellow men; for the sake of him who came among us as one that serveth, thy Son Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-family-of-nations",
    kind: "prayers",
    title: "For the Family of Nations",
    label: "For the Family of Nations",
    text: "ALMIGHTY God, our heavenly Father, guide, we beseech thee, the Nations of the world into the way of justice and truth, and establish among them that peace which is the fruit of righteousness, that they may become the Kingdom of our Lord and Saviour Jesus Christ. Amen.",
  },
  {
    id: "1928-sickness-mortality",
    kind: "prayers",
    title: "In Time of Great Sickness and Mortality",
    label: "In Time of Great Sickness and Mortality",
    text: "O MOST mighty and merciful God, in this time of grievous sickness, we flee unto thee for succour. Deliver us, we beseech thee, from our peril; give strength and skill to all those who minister to the sick; prosper the means made use of for their cure; and grant that, perceiving how frail and uncertain our life is, we may apply our hearts unto that heavenly wisdom which leadeth to eternal life; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-sick-person",
    kind: "prayers",
    title: "For a Sick Person",
    label: "For a Sick Person",
    text: "O FATHER of mercies and God of all comfort, our only help in time of need; We humbly beseech thee to behold, visit, and relieve thy sick servant [N.] for whom our prayers are desired. Look upon him with the eyes of thy mercy; comfort him with a sense of thy goodness; preserve him from the temptations of the enemy; and give him patience under his affliction. In thy good time, restore him to health, and enable him to lead the residue of his life in thy fear, and to thy glory; and grant that finally he may dwell with thee in life everlasting; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-sick-child",
    kind: "prayers",
    title: "For a Sick Child",
    label: "For a Sick Child",
    text: "O HEAVENLY Father, watch with us, we pray thee, over the sick child for whom our prayers are offered, and grant that he may be restored to that perfect health which it is thine alone to give; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-affliction",
    kind: "prayers",
    title: "For a Person under Affliction",
    label: "For a Person under Affliction",
    text: "O MERCIFUL God, and heavenly Father, who hast taught us in thy holy Word that thou dost not willingly afflict or grieve the children of men; Look with pity, we beseech thee, upon the sorrows of thy servant for whom our prayers are offered. Remember him, O Lord, in mercy; endue his soul with patience; comfort him with a sense of thy goodness; lift up thy countenance upon him, and give him peace; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-going-to-sea",
    kind: "prayers",
    title: "For a Person, or Persons, going to Sea",
    label: "For a Person, or Persons, going to Sea",
    text: "O ETERNAL God, who alone spreadest out the heavens, and rulest the raging of the sea; We commend to thy almighty protection, thy servant, for whose preservation on the great deep our prayers are desired. Guard him, we beseech thee, from the dangers of the sea, from sickness, from the violence of enemies, and from every evil to which he may be exposed. Conduct him in safety to the haven where he would be, with a grateful sense of thy mercies; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-prisoners",
    kind: "prayers",
    title: "For Prisoners",
    label: "For Prisoners",
    text: "O GOD, who sparest when we deserve punishment, and in thy wrath rememberest mercy; We humbly beseech thee, of thy goodness, to comfort and succour all prisoners [especially those who are condemned to die]. Give them a right understanding of themselves, and of thy promises; that, trusting wholly in thy mercy, they may not place their confidence anywhere but in thee. Relieve the distressed, protect the innocent, awaken the guilty; and forasmuch as thou alone bringest light out of darkness, and good out of evil, grant to these thy servants, that by the power of thy Holy Spirit they may be set free from the chains of sin, and may be brought to newness of life; through Jesus Christ our Lord. Amen.",
  },

  // Thanksgivings (pp. 50–53)
  {
    id: "1928-tg-fruits",
    kind: "thanksgivings",
    title:
      "A Thanksgiving to Almighty God for the Fruits of the Earth and all the other Blessings of his merciful Providence",
    label: "For the Fruits of the Earth",
    text: "MOST gracious God, by whose knowledge the depths are broken up, and the clouds drop down the dew; We yield thee unfeigned thanks and praise for the return of seed-time and harvest, for the increase of the ground and the gathering in of the fruits thereof, and for all the other blessings of thy merciful providence bestowed upon this nation and people. And, we beseech thee, give us a just sense of these great mercies; such as may appear in our lives by an humble, holy, and obedient walking before thee all our days; through Jesus Christ our Lord, to whom, with thee and the Holy Ghost, be all glory and honour, world without end. Amen.",
  },
  {
    id: "1928-tg-childbirth",
    kind: "thanksgivings",
    title: "The Thanksgiving of Women after Child-birth",
    label: "The Thanksgiving of Women after Child-birth",
    rubricBefore:
      "To be said when any Woman, being present in Church, shall have desired to return thanks to Almighty God for her safe deliverance.",
    text: "O ALMIGHTY God, we give thee humble thanks for that thou hast been graciously pleased to preserve, through the great pain and peril of child-birth, this woman, thy servant, who desireth now to offer her praises and thanksgivings unto thee. Grant, we beseech thee, most merciful Father, that she, through thy help, may faithfully live according to thy will in this life, and also may be partaker of everlasting glory in the life to come; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-rain",
    kind: "thanksgivings",
    title: "For Rain",
    label: "For Rain",
    text: "O GOD, our heavenly Father, by whose gracious providence the former and the latter rain descend upon the earth, that it may bring forth fruit for the use of man; We give thee humble thanks that it hath pleased thee to send us rain to our great comfort, and to the glory of thy holy Name; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-fair-weather",
    kind: "thanksgivings",
    title: "For Fair Weather",
    label: "For Fair Weather",
    text: "O LORD God, who hast justly humbled us by thy late visitation of us with immoderate rain and waters, and in thy mercy hast relieved and comforted our souls by this seasonable and blessed change of weather; We praise and glorify thy holy Name for this thy mercy, and will always declare thy loving-kindness from generation to generation; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-plenty",
    kind: "thanksgivings",
    title: "For Plenty",
    label: "For Plenty",
    text: "O MOST merciful Father, who of thy gracious goodness hast heard the devout prayers of thy Church, and turned our dearth and scarcity into plenty; We give thee humble thanks for this thy special bounty; beseeching thee to continue thy loving-kindness unto us, that our land may yield us her fruits of increase, to thy glory and our comfort; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-peace-enemies",
    kind: "thanksgivings",
    title: "For Peace, and Deliverance from our Enemies",
    label: "For Peace, and Deliverance from our Enemies",
    text: "O ALMIGHTY God, who art a strong tower of defence unto thy servants against the face of their enemies; We yield thee praise and thanksgiving for our deliverance from those great and apparent dangers wherewith we were compassed. We acknowledge it thy goodness that we were not delivered over as a prey unto them; beseeching thee still to continue such thy mercies towards us, that all the world may know that thou art our Saviour and mighty Deliverer; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-public-peace",
    kind: "thanksgivings",
    title: "For Restoring Public Peace at Home",
    label: "For Restoring Public Peace at Home",
    text: "O ETERNAL God, our heavenly Father, who alone makest men to be of one mind in a house, and stillest the outrage of a violent and unruly people; We bless thy holy Name, that it hath pleased thee to appease the seditious tumults which have been lately raised up amongst us; most humbly beseeching thee to grant to all of us grace, that we may henceforth obediently walk in thy holy commandments; and, leading a quiet and peaceable life in all godliness and honesty, may continually offer unto thee our sacrifice of praise and thanksgiving for these thy mercies towards us; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-recovery",
    kind: "thanksgivings",
    title: "For a Recovery from Sickness",
    label: "For a Recovery from Sickness",
    text: "O GOD, who art the giver of life, of health, and of safety; We bless thy Name, that thou hast been pleased to deliver from his bodily sickness this thy servant, who now desireth to return thanks unto thee, in the presence of all thy people. Gracious art thou, O Lord, and full of compassion to the children of men. May his heart be duly impressed with a sense of thy merciful goodness, and may he devote the residue of his days to an humble, holy, and obedient walking before thee; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-child-recovery",
    kind: "thanksgivings",
    title: "For a Child’s Recovery from Sickness",
    label: "For a Child’s Recovery from Sickness",
    text: "ALMIGHTY God and heavenly Father, we give thee humble thanks for that thou hast been graciously pleased to deliver from his bodily sickness the child in whose behalf we bless and praise thy Name, in the presence of all thy people. Grant, we beseech thee, O gracious Father, that he, through thy help, may both faithfully live in this world according to thy will, and also may be partaker of everlasting glory in the life to come; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1928-tg-journey",
    kind: "thanksgivings",
    title: "For a Safe Return from a Journey",
    label: "For a Safe Return from a Journey",
    text: "MOST gracious Lord, whose mercy is over all thy works; We praise thy holy Name that thou hast been pleased to conduct in safety, through the perils of the great deep (or of his way), this thy servant, who now desireth to return his thanks unto thee in thy holy Church. May he be duly sensible of thy merciful providence towards him, and ever express his thankfulness by a holy trust in thee, and obedience to thy laws; through Jesus Christ our Lord. Amen.",
  },
];

const OCCASIONAL_1662_PRAYERS_COMMON: readonly OccasionalPrayer[] = [
  {
    id: "1662-rain",
    kind: "prayers",
    title: "For Rain",
    label: "For Rain",
    text: "O GOD, heavenly Father, who by thy Son Jesus Christ hast promised to all them that seek thy kingdom, and the righteousness thereof, all things necessary to their bodily sustenance: Send us, we beseech thee, in this our necessity, such moderate rain and showers, that we may receive the fruits of the earth to our comfort, and to thy honour; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-fair-weather",
    kind: "prayers",
    title: "For fair Weather",
    label: "For fair Weather",
    text: "O ALMIGHTY Lord God, who for the sin of man didst once drown all the world, except eight persons, and afterward of thy great mercy didst promise never to destroy it so again: We humbly beseech thee, that although we for our iniquities have worthily deserved a plague of rain and waters, yet upon our true repentance thou wilt send us such weather, as that we may receive the fruits of the earth in due season; and learn both by thy punishment to amend our lives, and for thy clemency to give thee praise and glory; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-dearth-1",
    kind: "prayers",
    title: "In the time of Dearth and Famine",
    label: "In the time of Dearth and Famine (I)",
    hint: "O God, heavenly Father, whose gift it is…",
    text: "O GOD, heavenly Father, whose gift it is that the rain doth fall, the earth is fruitful, beasts increase, and fishes do multiply: Behold, we beseech thee, the afflictions of thy people; and grant that the scarcity and dearth, which we do now most justly suffer for our iniquity, may through thy goodness be mercifully turned into cheapness and plenty; for the love of Jesus Christ our Lord, to whom with thee and the Holy Ghost be all honour and glory, now and for ever. Amen.",
  },
  {
    id: "1662-dearth-2",
    kind: "prayers",
    title: "In the time of Dearth and Famine",
    label: "In the time of Dearth and Famine (II)",
    hint: "O God, merciful Father, who, in the time of Elisha…",
    text: "O GOD, merciful Father, who, in the time of Elisha the prophet, didst suddenly in Samaria turn great scarcity and dearth into plenty and cheapness: Have mercy upon us, that we, who are now for our sins punished with like adversity, may likewise find a seasonable relief: Increase the fruits of the earth by thy heavenly benediction; and grant that we, receiving thy bountiful liberality, may use the same to thy glory, the relief of those that are needy, and our own comfort, through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-war",
    kind: "prayers",
    title: "In the time of War and Tumults",
    label: "In the time of War and Tumults",
    text: "O ALMIGHTY God, King of all kings, and Governor of all things, whose power no creature is able to resist, to whom it belongeth justly to punish sinners, and to be merciful to them that truly repent: Save and deliver us, we humbly beseech thee, from the hands of our enemies; abate their pride, asswage their malice, and confound their devices; that we, being armed with thy defence, may be preserved evermore from all perils, to glorify thee, who art the only giver of all victory; through the merits of thy only Son, Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-plague",
    kind: "prayers",
    title: "In the time of any common Plague or Sickness",
    label: "In the time of any common Plague or Sickness",
    text: "O ALMIGHTY God, who in thy wrath didst send a plague upon thine own people in the wilderness, for their obstinate rebellion against Moses and Aaron; and also, in the time of king David, didst slay with the plague of pestilence threescore and ten thousand, and yet remembering thy mercy didst save the rest: Have pity upon us miserable sinners, who now are visited with great sickness and mortality; that like as thou didst then accept of an atonement, and didst command the destroying Angel to cease from punishing, so it may now please thee to withdraw from us this plague and grievous sickness; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-ember-1",
    kind: "prayers",
    title: "In the Ember Weeks",
    label: "In the Ember Weeks (I)",
    hint: "Almighty God, our heavenly Father…",
    rubricBefore: RUBRICS_1662.emberWeeks,
    text: EMBER_PRAYERS_1662[0]!.text,
    autoTag: "ember-1662",
  },
  {
    id: "1662-ember-2",
    kind: "prayers",
    title: "In the Ember Weeks",
    label: "In the Ember Weeks (II)",
    hint: "Almighty God, the giver of all good gifts…",
    rubricBefore: RUBRICS_1662.emberWeeks,
    text: EMBER_PRAYERS_1662[1]!.text,
    autoTag: "ember-1662",
  },
  {
    id: "1662-after-former",
    kind: "prayers",
    title: "A Prayer that may be said after any of the former",
    label: "A Prayer that may be said after any of the former",
    text: "O GOD, whose nature and property is ever to have mercy and to forgive, receive our humble petitions; and though we be tied and bound with the chain of our sins, yet let the pitifulness of thy great mercy loose us; for the honour of Jesus Christ, our Mediator and Advocate. Amen.",
  },
];

const PRAYER_1662_PARLIAMENT: OccasionalPrayer = {
  id: "1662-parliament",
  kind: "prayers",
  title: "A Prayer for the High Court of Parliament",
  label: "A Prayer for the High Court of Parliament",
  rubricBefore: "To be read during their Session.",
  text: "MOST gracious God, we humbly beseech thee, as for this Kingdom in general, so especially for the High Court of Parliament, under our most religious and gracious King at this time assembled: That thou wouldest be pleased to direct and prosper all their consultations to the advancement of thy glory, the good of thy Church, the safety, honour, and welfare of our Sovereign and his Kingdoms; that all things may be so ordered and settled by their endeavours, upon the best and surest foundations, that peace and happiness, truth and justice, religion and piety, may be established among us for all generations. These and all other necessaries, for them, for us, and thy whole Church, we humbly beg in the Name and Mediation of Jesus Christ our most blessed Lord and Saviour. Amen.",
};

const PRAYER_1662_CONGRESS: OccasionalPrayer = {
  id: "1662-congress",
  kind: "prayers",
  title: "A Prayer for Congress",
  label: "A Prayer for Congress",
  rubricBefore: RUBRIC_CONGRESS,
  text: PRAYER_CONGRESS_TEXT,
};

const OCCASIONAL_1662_THANKSGIVINGS: readonly OccasionalPrayer[] = [
  {
    id: "1662-tg-rain",
    kind: "thanksgivings",
    title: "For Rain",
    label: "For Rain",
    text: "O GOD our heavenly Father, who by thy gracious providence dost cause the former and the latter rain to descend upon the earth, that it may bring forth fruit for the use of man; We give thee humble thanks that it hath pleased thee, in our great necessity, to send us at the last a joyful rain upon thine inheritance, and to refresh it when it was dry, to the great comfort of us thy unworthy servants, and to the glory of thy holy Name; through thy mercies in Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-fair-weather",
    kind: "thanksgivings",
    title: "For fair Weather",
    label: "For fair Weather",
    text: "O LORD God, who hast justly humbled us by thy late plague of immoderate rain and waters, and in thy mercy hast relieved and comforted our souls by this seasonable and blessed change of weather; We praise and glorify thy holy Name for this thy mercy, and will always declare thy loving-kindness from generation to generation; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-plenty",
    kind: "thanksgivings",
    title: "For Plenty",
    label: "For Plenty",
    text: "O MOST merciful Father, who of thy gracious goodness hast heard the devout prayers of thy Church, and turned our dearth and scarcity into cheapness and plenty; We give thee humble thanks for this thy special bounty; beseeching thee to continue thy loving-kindness unto us, that our land may yield us her fruits of increase, to thy glory and our comfort; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-peace-enemies",
    kind: "thanksgivings",
    title: "For Peace and Deliverance from our Enemies",
    label: "For Peace and Deliverance from our Enemies",
    text: "O ALMIGHTY God, who art a strong tower of defence unto thy servants against the face of their enemies; We yield thee praise and thanksgiving for our deliverance from those great and apparent dangers wherewith we were compassed: We acknowledge it thy goodness that we were not delivered over as a prey unto them; beseeching thee still to continue such thy mercies towards us, that all the world may know that thou art our Saviour and mighty Deliverer; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-public-peace",
    kind: "thanksgivings",
    title: "For restoring Publick Peace at Home",
    label: "For restoring Publick Peace at Home",
    text: "O ETERNAL God, our heavenly Father, who alone makest men to be of one mind in a house, and stillest the outrage of a violent and unruly people; We bless thy holy Name, that it hath pleased thee to appease the seditious tumults which have been lately raised up amongst us; most humbly beseeching thee to grant to all of us grace, that we may henceforth obediently walk in thy holy commandments; and, leading a quiet and peaceable life in all godliness and honesty, may continually offer unto thee our sacrifice of praise and thanksgiving for these thy mercies towards us; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-plague-1",
    kind: "thanksgivings",
    title: "For Deliverance from the Plague, or other common Sickness",
    label: "For Deliverance from the Plague (I)",
    hint: "O Lord God, who hast wounded us…",
    text: "O LORD God, who hast wounded us for our sins, and consumed us for our transgressions, by thy late heavy and dreadful visitation; and now, in the midst of judgement remembering mercy, hast redeemed our souls from the jaws of death; We offer unto thy fatherly goodness ourselves, our souls and bodies which thou hast delivered, to be a living sacrifice unto thee, always praising and magnifying thy mercies in the midst of thy Church; through Jesus Christ our Lord. Amen.",
  },
  {
    id: "1662-tg-plague-2",
    kind: "thanksgivings",
    title: "For Deliverance from the Plague, or other common Sickness",
    label: "For Deliverance from the Plague (II)",
    hint: "We humbly acknowledge before thee…",
    text: "WE humbly acknowledge before thee, O most merciful Father, that all the punishments which are threatened in thy law might justly have fallen upon us, by reason of our manifold transgressions and hardness of heart: Yet seeing it hath pleased thee of thy tender mercy, upon our weak and unworthy humiliation, to asswage the contagious sickness wherewith we lately have been sore afflicted, and to restore the voice of joy and health into our dwellings: We offer unto thy Divine Majesty the sacrifice of praise and thanksgiving, lauding and magnifying thy glorious Name for such thy preservation and providence over us; through Jesus Christ our Lord. Amen.",
  },
];

/**
 * 1662 Sealed Book Prayers and Thanksgivings, upon several occasions (Royal
 * state prayers): 8 prayer headings / 10 prayer texts + 6 thanksgiving headings
 * / 7 thanksgiving texts = 17 entries.
 */
export const OCCASIONAL_1662_ROYAL: readonly OccasionalPrayer[] = [
  ...OCCASIONAL_1662_PRAYERS_COMMON,
  PRAYER_1662_PARLIAMENT,
  ...OCCASIONAL_1662_THANKSGIVINGS,
];

/**
 * 1662 Prayers and Thanksgivings adapted for US Civil state prayers: replaces
 * High Court of Parliament in-place with the verbatim 1789/1928 Prayer for
 * Congress (17 entries total).
 */
export const OCCASIONAL_1662_US: readonly OccasionalPrayer[] = [
  ...OCCASIONAL_1662_PRAYERS_COMMON,
  PRAYER_1662_CONGRESS,
  ...OCCASIONAL_1662_THANKSGIVINGS,
];

/** The occasional Prayers and Thanksgivings catalog for the active Prayer Book and state mode. */
export function occasionalCatalog(
  prayerBook: PrayerBookId,
  statePrayers: StatePrayersId = "us",
): readonly OccasionalPrayer[] {
  if (prayerBook === "1662") {
    return statePrayers === "royal" ? OCCASIONAL_1662_ROYAL : OCCASIONAL_1662_US;
  }
  return OCCASIONAL_1928;
}
