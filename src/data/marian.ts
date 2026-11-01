import { adventSunday, easterSunday } from "../lib/office/calendar.ts";
import { addDays, startOfDay } from "../lib/utils.ts";
import { HAIL_HOLY_QUEEN } from "./rosary.ts";

export type MarianAnthemId = "alma-advent" | "alma-christmas" | "ave" | "regina" | "salve";

export type MarianAnthem = {
  id: MarianAnthemId;
  title: string;
  season: string;
  text: string;
  versicle: string;
  response: string;
  collect: string;
};

const ALMA =
  "Gracious Mother of the Redeemer, who art ever the open gate of heaven, and the star of the sea, succour thy people, who fall yet strive to rise again. Thou who, to the wonder of nature, didst bear thy holy Creator, a virgin before and after, and from the mouth of Gabriel didst receive that Ave, have mercy upon us sinners.";

const AVE =
  "Hail, O Queen of heaven.\nHail, O Lady of the angels.\nHail, thou root; hail, thou gate,\nfrom whom unto the world a Light hath arisen.\n\nRejoice, O glorious Virgin,\nlovely beyond all others.\nFare thou well, O most beautiful,\nand pray for us to Christ.";

const REGINA =
  "O Queen of heaven, rejoice, alleluia.\nFor he whom thou wast meet to bear, alleluia,\nhath arisen, as he said, alleluia.\nPray for us to God, alleluia.";

const ANNUNCIATION_COLLECT =
  "WE beseech thee, O Lord, pour thy grace into our hearts; that, as we have known the incarnation of thy Son Jesus Christ by the message of an angel, so by his cross and passion we may be brought unto the glory of his resurrection; through the same Jesus Christ our Lord. Amen.";

const ALMA_ADVENT: MarianAnthem = {
  id: "alma-advent",
  title: "Alma Redemptoris Mater",
  season: "From Advent Sunday to Christmas Eve.",
  text: ALMA,
  versicle: "The Angel of the Lord announced unto Mary.",
  response: "And she conceived by the Holy Ghost.",
  collect: ANNUNCIATION_COLLECT,
};

const ALMA_CHRISTMAS: MarianAnthem = {
  id: "alma-christmas",
  title: "Alma Redemptoris Mater",
  season: "From Christmas Day to the Purification.",
  text: ALMA,
  versicle: "After childbirth, O Virgin, thou didst remain inviolate.",
  response: "O Mother of God, intercede for us.",
  collect:
    "O GOD, who by the fruitful virginity of blessed Mary hast given unto mankind the rewards of eternal salvation: grant, we beseech thee, that we may know her to intercede for us, through whom we have been counted worthy to receive the Author of life, thy Son Jesus Christ our Lord. Amen.",
};

const AVE_ANTHEM: MarianAnthem = {
  id: "ave",
  title: "Ave Regina caelorum",
  season: "From the day after the Purification to Wednesday in Holy Week.",
  text: AVE,
  versicle: "Vouchsafe that I may praise thee, O sacred Virgin.",
  response: "Give me strength against thine enemies.",
  collect:
    "GRANT us, O merciful God, protection in our weakness: that we who celebrate the memory of the holy Mother of God may, by the help of her intercession, rise up from our iniquities. Through the same Christ our Lord. Amen.",
};

const REGINA_ANTHEM: MarianAnthem = {
  id: "regina",
  title: "Regina caeli",
  season: "From Easter Day to the Saturday after Pentecost.",
  text: REGINA,
  versicle: "Rejoice and be glad, O Virgin Mary, alleluia.",
  response: "For the Lord hath risen indeed, alleluia.",
  collect:
    "O GOD, who didst vouchsafe to give joy to the world through the resurrection of thy Son, our Lord Jesus Christ: grant, we beseech thee, that through his Mother, the Virgin Mary, we may obtain the joys of everlasting life. Through the same Christ our Lord. Amen.",
};

const SALVE: MarianAnthem = {
  id: "salve",
  title: "Salve Regina",
  season: "From Trinity Sunday to Advent.",
  text: HAIL_HOLY_QUEEN,
  versicle: "Pray for us, O holy Mother of God.",
  response: "That we may be made worthy of the promises of Christ.",
  collect:
    "ALMIGHTY and everlasting God, who by the co-operation of the Holy Ghost didst prepare the body and soul of the glorious Virgin Mary to become a dwelling meet for thy Son: grant that we who rejoice in her commemoration may, by her loving intercession, be delivered from present ills and from everlasting death. Through the same Christ our Lord. Amen.",
};

function time(d: Date): number {
  return startOfDay(d).getTime();
}

/** The anthem of the Blessed Virgin after the third collect. None is said in the Triduum. */
export function marianAnthem(input: Date): MarianAnthem | null {
  const date = startOfDay(input);
  const y = date.getFullYear();
  const t = date.getTime();
  const easter = easterSunday(y);
  const advent = adventSunday(y);
  const purification = new Date(y, 1, 2);
  const spyWednesday = addDays(easter, -4);
  const maundy = addDays(easter, -3);
  const saturdayAfterPentecost = addDays(easter, 55);
  const trinity = addDays(easter, 56);
  const christmas = new Date(y, 11, 25);

  if (t >= time(maundy) && t < time(easter)) return null;
  if (t >= time(easter) && t <= time(saturdayAfterPentecost)) return REGINA_ANTHEM;
  if (t >= time(trinity) && t < time(advent)) return SALVE;
  if (t >= time(advent)) return t < time(christmas) ? ALMA_ADVENT : ALMA_CHRISTMAS;
  if (t <= time(purification)) return ALMA_CHRISTMAS;
  if (t <= time(spyWednesday)) return AVE_ANTHEM;
  return null;
}
