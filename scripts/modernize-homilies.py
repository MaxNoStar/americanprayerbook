#!/usr/bin/env python3
"""Render a contemporary-English parallel text for each Book of Homilies JSON.

Reads the historic 1687 `paragraphs` (public-domain TCP A32977) and writes a
`modern` array of the same length. This is a glossary-and-syntax rendering,
not a literary paraphrase, and it does not copy any copyrighted modernization.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]

# Longer phrases first. Applied case-insensitively with match_case.
PHRASES: list[tuple[str, str]] = [
    (r"\bgood devout Christian people\b", "dear Christians"),
    (r"\bgood Christian people\b", "dear Christians"),
    (r"\bgood Christian men\b", "dear Christians"),
    (r"\bgood Christian man\b", "dear Christian"),
    (r"\bdearly beloved brethren\b", "dear brothers and sisters"),
    (r"\bdearly beloved brothers\b", "dear brothers"),
    (r"\bdearly beloved\b", "dear friends"),
    (r"\bwell-beloved in Christ\b", "dear friends in Christ"),
    (r"\bwell beloved in Christ\b", "dear friends in Christ"),
    (r"\bwellbeloved in Christ\b", "dear friends in Christ"),
    (r"\bwell-beloved\b", "dear friends"),
    (r"\bwell beloved\b", "dear friends"),
    (r"\bwellbeloved\b", "dear friends"),
    (r"\bI beseech you\b", "I urge you"),
    (r"\bwe beseech you\b", "we urge you"),
    (r"\bI beseech\b", "I urge"),
    (r"\bwe beseech\b", "we urge"),
    (r"\bto the intent that\b", "so that"),
    (r"\bto the intent\b", "so that"),
    (r"\bto the end that\b", "so that"),
    (r"\bto this end that\b", "so that"),
    (r"\bas touching\b", "as for"),
    (r"\btouching the\b", "concerning the"),
    (r"\bas concerning\b", "concerning"),
    (r"\bin such wise\b", "in such a way"),
    (r"\bin such sort\b", "in such a way"),
    (r"\bafter such sort\b", "in such a way"),
    (r"\bafter this sort\b", "in this way"),
    (r"\bafter that sort\b", "in that way"),
    (r"\bafter this manner\b", "in this way"),
    (r"\bafter that manner\b", "in that way"),
    (r"\bin like manner\b", "in the same way"),
    (r"\bin like sort\b", "in the same way"),
    (r"\bin this wise\b", "in this way"),
    (r"\bin this sort\b", "in this way"),
    (r"\bin the mean season\b", "in the meantime"),
    (r"\bin the mean time\b", "in the meantime"),
    (r"\bas far forth as\b", "as far as"),
    (r"\bgo about to\b", "try to"),
    (r"\bwent about to\b", "tried to"),
    (r"\bgoeth about to\b", "tries to"),
    (r"\bI say not nay\b", "I do not deny"),
    (r"\bbrook strong\b", "digest solid"),
    (r"\bwax stronger\b", "grow stronger"),
    (r"\bchew the Cud\b", "chew the cud"),
    (r"\bcertify our Consciences\b", "settle our consciences"),
    (r"\bDepart hence\b", "depart this life"),
    (r"\bdeclared wherefore\b", "declared why"),
    (r"\bknow wherefore\b", "know why"),
    (r"\btold wherefore\b", "told why"),
    (r"\bforasmuch as\b", "because"),
    (r"\bfor as much as\b", "because"),
    (r"\binsomuch that\b", "so much so that"),
    (r"\binsomuch as\b", "to the extent that"),
    (r"\bin so much that\b", "so much so that"),
    (r"\bin so much as\b", "to the extent that"),
    (r"\binasmuch as\b", "since"),
    (r"\bthat is to wit\b", "that is"),
    (r"\bto wit\b", "namely"),
    (r"\bHoly Ghost\b", "Holy Spirit"),
    (r"\bthe Ghost\b", "the Spirit"),
    (r"\bstrong [Mm]eat\b", "solid food"),
    (r"\bit is meet\b", "it is fitting"),
    (r"\bis meet to\b", "is fitting to"),
    (r"\bmeet to be\b", "fitting to be"),
    (r"\bmore meet\b", "more fitting"),
    (r"\bvery meet\b", "very fitting"),
    (r"\bmeet for\b", "fitting for"),
    (r"\baught else\b", "anything else"),
    (r"\bnought else\b", "nothing else"),
    (r"\bwithout the which\b", "without which"),
    (r"\bby the which\b", "by which"),
    (r"\bof the which\b", "of which"),
    (r"\bin the which\b", "in which"),
    (r"\bto the which\b", "to which"),
    (r"\bfrom the which\b", "from which"),
    (r"\bwith the which\b", "with which"),
    (r"\bthe which\b", "which"),
    (r"\bthem that be\b", "those who are"),
    (r"\bthey that be\b", "those who are"),
    (r"\bas many as be\b", "all who are"),
    (r"\bsuch as be\b", "those who are"),
    (r"\bsuch as are\b", "those who are"),
    (r"\bas many as\b", "all who"),
    (r"\bthem that\b", "those who"),
    (r"\bthey that\b", "those who"),
    (r"\bthem which\b", "those who"),
    (r"\bthey which\b", "those who"),
    (r"\bthose which\b", "those who"),
    (r"\bhe which\b", "he who"),
    (r"\bshe which\b", "she who"),
    (r"\bhe that\b", "whoever"),
    (r"\bHe that\b", "Whoever"),
    (r"\bwhy be we\b", "why are we"),
    (r"\bthose who be\b", "those who are"),
    (r"\ball who be\b", "all who are"),
    (r"\bwho be\b", "who are"),
    (r"\bmen be\b", "men are"),
    (r"\bpeople be\b", "people are"),
    (r"\bthou art\b", "you are"),
    (r"\bthou hast\b", "you have"),
    (r"\bthou dost\b", "you do"),
    (r"\bthou wilt\b", "you will"),
    (r"\bthou shalt\b", "you shall"),
    (r"\bthou canst\b", "you can"),
    (r"\bthou wast\b", "you were"),
    (r"\bthou wert\b", "you were"),
    (r"\bthou wouldst\b", "you would"),
    (r"\bthou couldst\b", "you could"),
    (r"\bthou shouldst\b", "you should"),
    (r"\bthou mightst\b", "you might"),
    (r"\bthou needest\b", "you need"),
    (r"\bhast thou\b", "have you"),
    (r"\bart thou\b", "are you"),
    (r"\bdost thou\b", "do you"),
    (r"\bwilt thou\b", "will you"),
    (r"\bthine own\b", "your own"),
    (r"\bif he be\b", "if he is"),
    (r"\bif she be\b", "if she is"),
    (r"\bif we be\b", "if we are"),
    (r"\bif they be\b", "if they are"),
    (r"\bif you be\b", "if you are"),
    (r"\bif it be\b", "if it is"),
    (r"\bthough it be\b", "though it is"),
    (r"\balthough it be\b", "although it is"),
    (r"\bthough they be\b", "though they are"),
    (r"\bthough he be\b", "though he is"),
    (r"\bthough they be\b", "though they are"),
    (r"\bthough we be\b", "though we are"),
    (r"\bwhether he be\b", "whether he is"),
    (r"\bwhether they be\b", "whether they are"),
    (r"\blest he be\b", "lest he is"),
    (r"\blest we be\b", "lest we are"),
    (r"\blest they be\b", "lest they are"),
    (r"\bthat be\b", "that are"),
    (r"\bwhich be\b", "which are"),
    (r"\bas be\b", "as are"),
    (r"\bnone be\b", "none are"),
    (r"\bsuch be\b", "such are"),
    (r"\bwe be\b", "we are"),
    (r"\bthey be\b", "they are"),
    (r"\byou be\b", "you are"),
    (r"\bthere be\b", "there are"),
    (r"\bit behoveth not\b", "it is not right"),
    (r"\bit behoveth\b", "it is right"),
    (r"\bit behoves\b", "it is right"),
    (r"\ban hungred\b", "hungry"),
    (r"\ban hungered\b", "hungry"),
    (r"\ban-hungred\b", "hungry"),
    (r"\bnow adays\b", "nowadays"),
    (r"\bnow-adays\b", "nowadays"),
    (r"\boft-times\b", "often"),
    (r"\boft times\b", "often"),
    (r"\bsore afraid\b", "very afraid"),
    (r"\bsore troubled\b", "greatly troubled"),
    (r"\bsore grieved\b", "deeply grieved"),
    (r"\bsore displeased\b", "greatly displeased"),
    (r"\bwont to\b", "accustomed to"),
    (r"\bwonted to\b", "accustomed to"),
    (r"\bI wot\b", "I know"),
    (r"\bGod wot\b", "God knows"),
    (r"\bwist not\b", "did not know"),
    (r"\bfor this cause\b", "for this reason"),
    (r"\bfor that cause\b", "for that reason"),
    (r"\bin respect that\b", "because"),
    (r"\beven so\b", "in the same way"),
    (r"\beven as\b", "just as"),
    (r"\byea, even\b", "even"),
    (r"\byea even\b", "even"),
    (r"\byea, and\b", "and"),
    (r"\byea and\b", "and"),
    (r"\byea also\b", "and also"),
    (r"\bnay rather\b", "rather"),
    (r"\bnay but\b", "but"),
    (r"\blest that\b", "lest"),
    (r"\bfor unto\b", "for"),
    (r"\bfor to this\b", "for this"),
    (r"\bfor to that\b", "for that"),
    (r"\bfor to\b", "to"),
    (r"\bO you\b", "You"),
    (r"\bO ye\b", "You"),
    (r"\bindifferent unto\b", "impartial toward"),
    (r"\bindifferent to\b", "impartial toward"),
    (r"\blye still\b", "lie still"),
    (r"\bloath and\b", "loathe and"),
    (r"\bdo loath\b", "do loathe"),
    (r"\blist to\b", "wish to"),
    (r"\bcolour this\b", "cover this"),
    (r"\bto colour\b", "to cover"),
    (r"\bfeigned excuses\b", "false excuses"),
    (r"\bgodly Doctor\b", "godly teacher"),
    (r"\bsower [Ll]eaven\b", "sour leaven"),
    (r"\bsower [Ww]orks\b", "sour works"),
    (r"\bsower [Ss]auce\b", "sour sauce"),
    (r"\bbitter and sower\b", "bitter and sour"),
    (r"\bmeat and drink\b", "food and drink"),
    (r"\bmeats and drinks\b", "food and drink"),
    (r"\bmeats and drink\b", "food and drink"),
    (r"\bmeat, drink\b", "food, drink"),
    (r"\bmeats, drinks\b", "foods, drinks"),
    (r"\bheavenly meat\b", "heavenly food"),
    (r"\bspiritual meats\b", "spiritual food"),
    (r"\bspiritual meat\b", "spiritual food"),
    (r"\bbodily meat\b", "bodily food"),
    (r"\bvisible meat\b", "visible food"),
    (r"\bwholesome meat\b", "wholesome food"),
    (r"\bwholsom meat\b", "wholesome food"),
    (r"\bgood meat\b", "good food"),
    (r"\bsweet meat\b", "sweet food"),
    (r"\bwithout meat\b", "without food"),
    (r"\bfrom meat\b", "from food"),
    (r"\bof meats\b", "of foods"),
    (r"\bof meat\b", "of food"),
    (r"\bwith meat\b", "with food"),
    (r"\bgave me meat\b", "gave me food"),
    (r"\bgive him meat\b", "give him food"),
    (r"\bgive them meat\b", "give them food"),
    (r"\bgive me meat\b", "give me food"),
    (r"\bat meat\b", "at a meal"),
    (r"\bworms meat\b", "food for worms"),
    (r"\bchoice of foods\b", "choice of foods"),
    (r"\bkinds of meats\b", "kinds of food"),
    (r"\bsuch meats\b", "such foods"),
    (r"\bother meats\b", "other foods"),
    (r"\byour meat\b", "your food"),
    (r"\bour meats\b", "our food"),
    (r"\bour meat\b", "our food"),
    (r"\bhis meat\b", "his food"),
    (r"\bthe meat\b", "the food"),
    (r"\bany meat\b", "any food"),
    (r"\bno meat\b", "no food"),
    (r"\bmuch meat\b", "much food"),
    (r"\blabor and travel\b", "labor and toil"),
    (r"\blabour and travel\b", "labor and toil"),
    (r"\btravel nor labor\b", "toil nor labor"),
    (r"\bthere want not \(dear Christians,\)", "there is, dear Christians, no lack of"),
    (r"\bthere want not\b", "there is no lack of"),
    (r"\bwant no manner of thing\b", "lack nothing"),
    (r"\bwant no good thing\b", "lack no good thing"),
    (r"\bnever so\b", "ever so"),
    (r"\bas they list\b", "as they please"),
    (r"\bwhat he list\b", "what he pleases"),
    (r"\bwhat they list\b", "what they please"),
    (r"\bwhat we list\b", "what we please"),
    (r"\bwe list not\b", "we do not wish"),
    (r"\blist not to\b", "do not wish to"),
    (r"\blist himself\b", "pleases"),
    (r"\bwax not\b", "grow not"),
    (r"\bthey wax\b", "they grow"),
    (r"\bwax so\b", "grow so"),
    (r"\bit meet\b", "it fitting"),
    (r"\ba meet\b", "a fitting"),
    (r"\bno meet\b", "no fitting"),
    (r"\bwas meet\b", "was fitting"),
    (r"\bare meet\b", "are fitting"),
    (r"\bmade meet\b", "made fit"),
    (r"\bmeet figures\b", "fitting figures"),
    (r"\bmeet servants\b", "fitting servants"),
    (r"\bmeet places\b", "fitting places"),
    (r"\bmeet words\b", "fitting words"),
    (r"\bmeet vessels\b", "fitting vessels"),
    (r"\bmeet men\b", "fitting men"),
    (r"\bmost meet\b", "most fitting"),
    (r"\bmeet and able\b", "fit and able"),
    (r"\bmeet and expedient\b", "fitting and expedient"),
    (r"\bmeet and ready\b", "fitting and ready"),
    (r"\bmeet it is\b", "it is fitting"),
    (r"\bit is not meet\b", "it is not fitting"),
    (r"\bmeet or worthy\b", "fitting or worthy"),
    (r"\bmeet dwelling\b", "fitting dwelling"),
    (r"\bjudge it fitting\b", "judge it fitting"),
    (r"\bneither their\b", "nor their"),
    (r"\bthe time knowledge\b", "the true knowledge"),
]

# Single-token lexicon. Applied after phrases.
SPELL: dict[str, str] = {
    "wherefore": "therefore",
    "howbeit": "nevertheless",
    "albeit": "although",
    "sith": "since",
    "sithence": "since",
    "peradventure": "perhaps",
    "haply": "perhaps",
    "ensample": "example",
    "ensamples": "examples",
    "ghostly": "spiritual",
    "aught": "anything",
    "nought": "nothing",
    "naught": "nothing",
    "whosoever": "whoever",
    "whoso": "whoever",
    "whatsoever": "whatever",
    "wheresoever": "wherever",
    "howsoever": "however",
    "thine": "your",
    "thy": "your",
    "thee": "you",
    "thou": "you",
    "ye": "you",
    "doth": "does",
    "doeth": "does",
    "hath": "has",
    "saith": "says",
    "dost": "do",
    "hast": "have",
    "wilt": "will",
    "shalt": "shall",
    "canst": "can",
    "wouldst": "would",
    "couldst": "could",
    "shouldst": "should",
    "mightst": "might",
    "unto": "to",
    "amongst": "among",
    "whilst": "while",
    "whiles": "while",
    "whilest": "while",
    "betwixt": "between",
    "divers": "various",
    "sundry": "various",
    "throughly": "thoroughly",
    "stedfast": "steadfast",
    "stedfastly": "steadfastly",
    "stedfastness": "steadfastness",
    "wholsome": "wholesome",
    "wholesom": "wholesome",
    "wholsom": "wholesome",
    "wholsomness": "wholesomeness",
    "assistence": "assistance",
    "baptisme": "baptism",
    "joyned": "joined",
    "joyning": "joining",
    "joyneth": "joins",
    "joyns": "joins",
    "joyn": "join",
    "sheweth": "shows",
    "shewing": "showing",
    "shewed": "showed",
    "shewn": "shown",
    "shewest": "show",
    "shew": "show",
    "lanthorn": "lantern",
    "lanthorns": "lanterns",
    "minished": "lessened",
    "strenthened": "strengthened",
    "carkass": "carcass",
    "carkasse": "carcass",
    "carkasses": "carcasses",
    "phantasies": "fantasies",
    "phantasie": "fantasy",
    "alledge": "allege",
    "alledged": "alleged",
    "frailness": "frailty",
    "unapt": "unsuited",
    "unmeet": "unfitting",
    "aptness": "ability",
    "affecton": "affection",
    "ethiope": "Ethiopia",
    "chrysostome": "Chrysostom",
    "augustin": "Augustine",
    "physisian": "physician",
    "physick": "medicine",
    "physicke": "medicine",
    "clerks": "scholars",
    "clerk": "scholar",
    "conversation": "way of life",
    "conversations": "ways of life",
    "commodities": "benefits",
    "commodity": "benefit",
    "drie": "dry",
    "lye": "lie",
    "verily": "truly",
    "fain": "gladly",
    "anon": "at once",
    "eftsoons": "soon afterward",
    "eftsoones": "soon afterward",
    "beseech": "urge",
    "beseecheth": "urges",
    "beseeching": "urging",
    "besought": "urged",
    "eschew": "avoid",
    "eschewed": "avoided",
    "eschewing": "avoiding",
    "mollifie": "soften",
    "behoveth": "is right for",
    "behove": "be right for",
    "behoves": "is right for",
    "behoof": "benefit",
    "notwithstanding": "nevertheless",
    "insomuch": "so much",
    "forasmuch": "because",
    "aforesaid": "already mentioned",
    "afore": "before",
    "thereof": "of it",
    "whereby": "by which",
    "wherein": "in which",
    "whereof": "of which",
    "therein": "in it",
    "thereby": "by that",
    "thereunto": "to it",
    "therewith": "with it",
    "therefrom": "from it",
    "thereat": "at it",
    "thereon": "on it",
    "thereout": "out of it",
    "hereof": "of this",
    "herein": "in this",
    "herewith": "with this",
    "hereunto": "to this",
    "hereupon": "upon this",
    "whereupon": "after which",
    "wherewith": "with which",
    "whereat": "at which",
    "whereto": "to which",
    "wherewithal": "means",
    "thence": "from there",
    "whence": "from which",
    "henceforth": "from now on",
    "thenceforth": "from then on",
    "hereafter": "from now on",
    "thereafter": "after that",
    "yea": "indeed",
    "nay": "no",
    "needful": "necessary",
    "needfull": "necessary",
    "desirous": "eager",
    "easie": "easy",
    "easiness": "ease",
    "battel": "battle",
    "battell": "battle",
    "battels": "battles",
    "privily": "secretly",
    "privy": "aware",
    "unawares": "unexpectedly",
    "vouchsafe": "grant",
    "vouchsafed": "granted",
    "vouchsafing": "granting",
    "durst": "dared",
    "wist": "knew",
    "wot": "know",
    "withal": "as well",
    "oftentimes": "often",
    "oft": "often",
    "remembred": "remembered",
    "remembre": "remember",
    "remembreth": "remembers",
    "remembring": "remembering",
    "alway": "always",
    "builded": "built",
    "marvelled": "marveled",
    "marvellous": "marvelous",
    "marvelously": "marvelously",
    "unhonesty": "dishonesty",
    "shews": "shows",
    "alledging": "alleging",
    "alledged": "alleged",
    "maintainance": "maintenance",
    "falshood": "falsehood",
    "mens": "men's",
    "pretences": "pretenses",
    "pretence": "pretense",
    "ministred": "ministered",
    "unadvisedly": "thoughtlessly",
    "travail": "toil",
    "travails": "toils",
    "travell": "travel",
    "provoks": "provokes",
    "awaks": "awakes",
    "relievs": "relieves",
    "obscurs": "obscures",
    "procurs": "procures",
    "strivs": "strives",
    "thrivs": "thrives",
    "grievs": "grieves",
    "governours": "governors",
    "seigniours": "seigniors",
    "inferiours": "inferiors",
    "superiours": "superiors",
    "emperours": "emperors",
    "dolours": "dolors",
    "savours": "savors",
    "loyns": "loins",
    "creaturs": "creatures",
    "meer": "mere",
    "trow": "think",
    "fainest": "most gladly",
    "wont": "accustomed",
    "thakfulness": "thankfulness",
    "sinns": "sins",
    "sinneth": "sins",
    "rejoyce": "rejoice",
    "rejoyced": "rejoiced",
    "rejoycing": "rejoicing",
    "rejoyceth": "rejoices",
    "loathsom": "loathsome",
    "loathsome": "loathsome",
    "loathsomeness": "loathsomeness",
    "loathsomne": "loathsomeness",
    "loathsomness": "loathsomeness",
    "publick": "public",
    "publickly": "publicly",
    "catholick": "catholic",
    "heretick": "heretic",
    "hereticks": "heretics",
    "heretical": "heretical",
    "musick": "music",
    "logick": "logic",
    "rhetorick": "rhetoric",
    "domestick": "domestic",
    "politick": "politic",
    "fanatick": "fanatic",
    "schismatick": "schismatic",
    "authentick": "authentic",
    "fantastick": "fantastic",
    "errour": "error",
    "errours": "errors",
    "honour": "honor",
    "honours": "honors",
    "honouring": "honoring",
    "honoured": "honored",
    "honourable": "honorable",
    "honourably": "honorably",
    "honoureth": "honors",
    "dishonour": "dishonor",
    "dishonours": "dishonors",
    "dishonoured": "dishonored",
    "dishonourable": "dishonorable",
    "dishonouring": "dishonoring",
    "labour": "labor",
    "labours": "labors",
    "laboured": "labored",
    "labouring": "laboring",
    "laboureth": "labors",
    "colour": "color",
    "colours": "colors",
    "coloured": "colored",
    "colouring": "coloring",
    "neighbour": "neighbor",
    "neighbours": "neighbors",
    "neighbourhood": "neighborhood",
    "saviour": "savior",
    "saviours": "saviors",
    "favour": "favor",
    "favours": "favors",
    "favoured": "favored",
    "favourable": "favorable",
    "endeavour": "endeavor",
    "endeavours": "endeavors",
    "endeavoured": "endeavored",
    "behaviour": "behavior",
    "behaviours": "behaviors",
    "rumour": "rumor",
    "rumours": "rumors",
    "humour": "humor",
    "humours": "humors",
    "odour": "odor",
    "odours": "odors",
    "vigour": "vigor",
    "valour": "valor",
    "ardour": "ardor",
    "splendour": "splendor",
    "candour": "candor",
    "clamour": "clamor",
    "harbour": "harbor",
    "harbours": "harbors",
    "succour": "succor",
    "succours": "succors",
    "succoured": "succored",
    "vapour": "vapor",
    "vapours": "vapors",
    "rigour": "rigor",
    "rancour": "rancor",
    "authour": "author",
    "authours": "authors",
    "traytor": "traitor",
    "traytors": "traitors",
    "lyar": "liar",
    "lyars": "liars",
    "counsellour": "counselor",
    "counsellors": "counselors",
    "glorifie": "glorify",
    "magnifie": "magnify",
    "signifie": "signify",
    "justifie": "justify",
    "pacifie": "pacify",
    "certifie": "certify",
    "satisfie": "satisfy",
    "crucifie": "crucify",
    "sanctifie": "sanctify",
    "beautifie": "beautify",
    "purifie": "purify",
    "testifie": "testify",
    "prophesie": "prophesy",
    "amplifie": "amplify",
    "mortifie": "mortify",
    "notifie": "notify",
    "defie": "defy",
    "heresie": "heresy",
    "heresies": "heresies",
    "hypocrisie": "hypocrisy",
    "leprosie": "leprosy",
    "controversie": "controversy",
    "controversies": "controversies",
    "courtesie": "courtesy",
    "jealousie": "jealousy",
    "minstrelsie": "minstrelsy",
    "phrensie": "frenzy",
    "fansie": "fancy",
    "busie": "busy",
    "busily": "busily",
    "vertue": "virtue",
    "vertues": "virtues",
    "vertuous": "virtuous",
    "chiefest": "chief",
    "nighest": "nearest",
    "possest": "possessed",
    "cruellest": "cruelest",
    "cruelest": "cruelest",
    "drivs": "drives",
    "inspirs": "inspires",
    "forsaks": "forsakes",
    "cleavs": "cleaves",
    "leavs": "leaves",
    "conceivs": "conceives",
    "receivs": "receives",
    "perceivs": "perceives",
    "deceivs": "deceives",
    "believs": "believes",
    "givs": "gives",
    "livs": "lives",
    "lovs": "loves",
    "movs": "moves",
    "provs": "proves",
    "savs": "saves",
    "maks": "makes",
    "taks": "takes",
    "deprivs": "deprives",
    "preservs": "preserves",
    "reservs": "reserves",
    "observs": "observes",
    "deservs": "deserves",
    "meat": "food",
    "meats": "foods",
    "waxeth": "grows",
    "waxed": "grew",
    "waxing": "growing",
    "listeth": "wishes",
}

SPECIAL_ETH = {
    "doth": "does",
    "hath": "has",
    "saith": "says",
    "doeth": "does",
    "goeth": "goes",
    "lieth": "lies",
    "dieth": "dies",
    "crieth": "cries",
    "carrieth": "carries",
    "marrieth": "marries",
    "tarrieth": "tarries",
    "pitcheth": "pitches",
    "preacheth": "preaches",
    "teacheth": "teaches",
    "reacheth": "reaches",
    "toucheth": "touches",
    "watcheth": "watches",
    "catcheth": "catches",
    "passeth": "passes",
    "blesseth": "blesses",
    "confesseth": "confesses",
    "possesseth": "possesses",
    "expresseth": "expresses",
    "waxeth": "grows",
    "fixeth": "fixes",
    "mixeth": "mixes",
    "boxeth": "boxes",
    "sheweth": "shows",
    "knoweth": "knows",
    "seeth": "sees",
    "fleeth": "flees",
    "tieth": "ties",
    "writeth": "writes",
    "sitteth": "sits",
    "getteth": "gets",
    "putteth": "puts",
    "letteth": "lets",
    "setteth": "sets",
    "hitteth": "hits",
    "shutteth": "shuts",
    "cutteth": "cuts",
    "runneth": "runs",
    "beginneth": "begins",
    "sinneth": "sins",
    "winneth": "wins",
    "spinneth": "spins",
    "droppeth": "drops",
    "stoppeth": "stops",
    "steppeth": "steps",
    "slippeth": "slips",
    "worshippeth": "worships",
    "preferreth": "prefers",
    "referreth": "refers",
    "stirreth": "stirs",
    "abhorreth": "abhors",
    "fulfilleth": "fulfills",
    "rebelleth": "rebels",
    "joyneth": "joins",
    "joineth": "joins",
    "driveth": "drives",
    "inspireth": "inspires",
    "forsaketh": "forsakes",
    "cleaveth": "cleaves",
    "leaveth": "leaves",
    "conceiveth": "conceives",
    "receiveth": "receives",
    "perceiveth": "perceives",
    "deceiveth": "deceives",
    "believeth": "believes",
    "giveth": "gives",
    "liveth": "lives",
    "loveth": "loves",
    "moveth": "moves",
    "proveth": "proves",
    "saveth": "saves",
    "maketh": "makes",
    "taketh": "takes",
    "cometh": "comes",
    "becometh": "becomes",
    "overcometh": "overcomes",
    "depriveth": "deprives",
    "thanketh": "thanks",
}

# 2nd-person -est → uninflected. Superlatives are not listed.
EST_MAP = {
    "shouldest": "should",
    "wouldest": "would",
    "couldest": "could",
    "mayest": "may",
    "mightest": "might",
    "camest": "came",
    "goest": "go",
    "knowest": "know",
    "thinkest": "think",
    "sayest": "say",
    "eatest": "eat",
    "drinkest": "drink",
    "oughtest": "ought",
    "sendest": "send",
    "desirest": "desire",
    "regardest": "regard",
    "needest": "need",
    "givest": "give",
    "seest": "see",
    "hearest": "hear",
    "lovest": "love",
    "keepest": "keep",
    "livest": "live",
    "believest": "believe",
    "comest": "come",
    "runnest": "run",
    "crackest": "crack",
    "ceasest": "cease",
    "forgettest": "forget",
    "begottest": "begot",
    "provokest": "provoke",
    "settest": "set",
    "makest": "make",
    "pamperest": "pamper",
    "perfumest": "perfume",
    "carest": "care",
    "requirest": "require",
    "prayest": "pray",
    "fearest": "fear",
    "takest": "take",
    "hatest": "hate",
    "doubtest": "doubt",
    "sittest": "sit",
    "acknowledgest": "acknowledge",
    "rushest": "rush",
    "weighest": "weigh",
    "openest": "open",
    "turnest": "turn",
    "knewest": "knew",
    "chancest": "chance",
    "forgavest": "forgave",
    "offerest": "offer",
    "remembrest": "remember",
    "whilest": "while",
}

INVERT_VERBS = {
    "knows", "understands", "comes", "sees", "says", "appears", "fasts",
    "sins", "believes", "keeps", "wills", "bears", "becomes", "needs",
    "allows", "reads", "goes", "hears", "speaks", "lives", "gives", "takes",
    "makes", "loves", "shows", "teaches", "thinks", "finds", "stands",
    "looks", "seems", "remains", "belongs", "follows", "suffers", "offers",
    "wants", "helps", "calls", "tells", "brings", "puts", "sets", "gets",
    "runs", "begins", "turns", "opens", "happens", "dies", "lies", "tries",
    "cries", "proves", "receives", "perceives", "leaves", "drives", "joins",
    "preaches", "reaches", "touches", "watches", "passes", "blesses",
    "confesses", "possesses", "drinks", "eats", "binds", "minds",
    "withstands", "contains", "maintains", "pertains", "obtains",
    "abstains", "refrains", "explains", "answers", "differs", "covers",
    "discovers", "recovers", "considers", "renders", "wonders", "carries",
    "tarries", "marries", "studies", "flies", "shakes", "wakes", "falls",
    "dwells", "sells", "sings", "rings", "hangs", "lets", "sits", "cuts",
    "shuts", "hits", "wins", "stirs", "prefers", "walks", "talks", "burns",
    "learns", "earns", "listens", "hastens", "ordains", "commands",
    "demands", "forgets", "forgives", "forbids", "beholds", "holds",
    "unfolds", "withholds", "upholds", "begets", "declares", "prepares",
    "restores", "continues", "increases", "decreases", "pleases", "praises",
    "ceases", "refuses", "excuses", "accuses", "promises", "judges",
    "changes", "charges", "guides", "rises", "arises", "saves", "tastes",
    "deprives", "preserves", "reserves", "observes", "deserves", "endures",
    "closes", "loses", "composes", "disposes", "proposes", "opposes",
    "supposes", "removes", "behaves", "overcomes", "advances", "avenges",
    "encourages", "discharges", "nourishes", "forces", "practices",
    "sacrifices", "pronounces", "produces", "reduces", "seduces", "induces",
    "justifies", "glorifies", "magnifies", "signifies", "testifies",
    "sanctifies", "purifies", "satisfies", "certifies", "crucifies",
    "inspires", "forsakes", "cleaves", "conceives", "deceives",
}

SILENT_E = {
    "mak", "tak", "com", "giv", "liv", "lov", "mov", "prov", "caus", "us",
    "serv", "believ", "receiv", "perceiv", "deceiv", "requir", "desir",
    "declar", "prepar", "restor", "continu", "increas", "decreas", "pleas",
    "prais", "ceas", "refus", "excus", "accus", "promis", "exercis", "practis",
    "judg", "chang", "charg", "guid", "ris", "aris", "forgiv", "sav",
    "wak", "tast", "depriv", "preserv", "reserv", "observ", "deserv",
    "endur", "measur", "clos", "los", "compos", "dispos", "propos", "oppos",
    "suppos", "enclos", "disclos", "impos", "reprov", "approv", "improv",
    "remov", "behav", "overcom", "becom", "advanc", "acknowledg", "lodg",
    "aveng", "encourag", "discharg", "forc", "notic", "practic",
    "sacrific", "pronounc", "announc", "produc", "reduc", "seduc", "induc",
    "driv", "inspir", "forsak", "cleav", "leav", "conceiv", "shak", "bak",
    "rais", "seiz", "advis", "devis", "surpris", "valu", "argu",
    "bath", "breath", "writ", "provok", "awak", "reliev", "obscur",
    "procur", "striv", "thriv", "griev",
}

PROPER = {
    "god", "god's", "lord", "lord's", "christ", "christ's", "jesus", "jesus'",
    "father", "father's", "son", "son's", "spirit", "spirit's", "ghost", "trinity",
    "scripture", "scripture's", "scriptures", "gospel", "gospels", "church",
    "church's", "bible", "baptism", "sacrament", "sacraments", "eucharist",
    "apostle", "apostles", "saint", "saints", "virgin", "mary", "peter", "paul",
    "john", "james", "andrew", "thomas", "matthew", "mark", "luke", "david",
    "moses", "abraham", "isaac", "jacob", "israel", "adam", "eve", "satan",
    "devil", "augustine", "chrysostom", "fulgentius", "philip", "candace",
    "ethiopia", "ethiope", "jerusalem", "jew", "jews", "gentile",
    "gentiles", "pharisee", "pharisees", "sadducee", "sadducees", "corinth",
    "rome", "england", "english", "britain", "hebrew", "greek", "latin",
    "almighty", "amen", "selah", "hosanna", "holy", "testament", "passover",
    "christmas", "easter", "whitsunday", "whitsun", "rogation", "advent",
    "lent", "good-friday", "nativity", "resurrection", "pentecost",
    "creator", "redeemer", "comforter", "saviour", "savior",
    "christian", "christians", "christianity",
}

ETH_RE = re.compile(r"\b([A-Za-z]+eth)\b")
EST_RE = re.compile(r"\b([A-Za-z]+est)\b")
WORD_RE = re.compile(r"[A-Za-z']+|\s+|[^A-Za-z'\s]+")
TOKEN_RE = re.compile(r"[A-Za-z']+")


def match_case(src: str, dest: str) -> str:
    if src.isupper():
        return dest.upper()
    if src[:1].isupper():
        return dest[:1].upper() + dest[1:]
    return dest


def modern_eth(word: str) -> str:
    low = word.lower()
    if low in SPECIAL_ETH:
        return match_case(word, SPECIAL_ETH[low])
    if not low.endswith("eth") or len(low) < 5:
        return word
    if low.endswith("ieth"):
        return match_case(word, low[:-4] + "ies")
    if low.endswith("oeth"):
        return match_case(word, low[:-4] + "oes")
    stem = low[:-3]
    if stem.endswith(("s", "z", "x", "ch", "sh")) or stem in SILENT_E:
        return match_case(word, stem + "es")
    if len(stem) >= 2 and stem[-1] == stem[-2] and stem[-1] in "bdfgmnprt":
        return match_case(word, stem[:-1] + "s")
    return match_case(word, stem + "s")


def modern_est(word: str) -> str:
    low = word.lower()
    if low in EST_MAP:
        return match_case(word, EST_MAP[low])
    return word


def apply_phrases(text: str) -> str:
    out = text
    for pat, repl in PHRASES:
        def sub(m: re.Match[str], r: str = repl) -> str:
            g = m.group(0)
            if "\\" in r:
                return m.expand(r)
            if g.isupper() and len(g) > 3:
                return r.upper()
            if g[:1].isupper():
                return r[:1].upper() + r[1:]
            return r
        out = re.sub(pat, sub, out, flags=re.IGNORECASE)
    return out


def apply_spell(text: str) -> str:
    def sub(m: re.Match[str]) -> str:
        w = m.group(0)
        low = w.lower()
        if low in SPELL:
            return match_case(w, SPELL[low])
        return w
    return TOKEN_RE.sub(sub, text)


def invert_not(text: str) -> str:
    def sub(m: re.Match[str]) -> str:
        verb = m.group(1)
        low = verb.lower()
        if low not in INVERT_VERBS:
            return m.group(0)
        if low.endswith("ies") and len(low) > 4:
            inf = low[:-3] + "y"
        elif low.endswith("oes") and len(low) > 3:
            inf = low[:-2]
        elif low.endswith(("sses", "xes", "zes", "ches", "shes")):
            inf = low[:-2]
        elif low.endswith("s"):
            inf = low[:-1]
        else:
            inf = low
        lead = "Does not" if verb[:1].isupper() else "does not"
        return f"{lead} {inf}"
    return re.sub(r"\b([A-Za-z]+s) not\b", sub, text)


CLEANUP: list[tuple[str, str]] = [
    (r"\bfor to this\b", "for this"),
    (r"\bfor to that\b", "for that"),
    (r"\bfor to\b", "to"),
    (r"\bthough it be\b", "though it is"),
    (r"\balthough it be\b", "although it is"),
    (r"\bif it be\b", "if it is"),
    (r"\bnever so\b", "ever so"),
    (r"\bthere is no lack of \(dear Christians,\)", "there is, dear Christians, no lack of"),
    (r"\bthere want not \(dear Christians,\)", "there is, dear Christians, no lack of"),
    (r"\bthere want not\b", "there is no lack of"),
    (r"\bno meet\b", "no fitting"),
    (r"\bwas meet\b", "was fitting"),
    (r"\bare meet\b", "are fitting"),
    (r"\bmade meet\b", "made fit"),
    (r"\bmeet it is\b", "it is fitting"),
    (r"\bit is not meet\b", "it is not fitting"),
    (r"\bwhat we list\b", "what we please"),
    (r"\bthey wax\b", "they grow"),
    (r"\bwax so\b", "grow so"),
    (r"\bare wont\b", "are accustomed"),
    (r"\bwere wont\b", "were accustomed"),
    (r"\bwas wont\b", "was accustomed"),
    (r"\bas they list\b", "as they please"),
    (r"\bwhat he list\b", "what he pleases"),
    (r"\bwhat they list\b", "what they please"),
    (r"\bwe list not\b", "we do not wish"),
    (r"\blist not to\b", "do not wish to"),
    (r"\bwax not\b", "grow not"),
    (r"\bit meet\b", "it fitting"),
    (r"\ba meet\b", "a fitting"),
    (r"\bmeet or worthy\b", "fitting or worthy"),
    (r"\bmeet dwelling\b", "fitting dwelling"),
    (r"\bgood devout Christian people\b", "dear Christians"),
    (r"\blabor and travel\b", "labor and toil"),
    (r"\bto to\b", "to"),
]


def apply_cleanup(text: str) -> str:
    out = text
    for pat, repl in CLEANUP:
        def sub(m: re.Match[str], r: str = repl) -> str:
            g = m.group(0)
            if g[:1].isupper():
                return r[:1].upper() + r[1:]
            return r
        out = re.sub(pat, sub, out, flags=re.IGNORECASE)
    return out


def fix_vv(text: str) -> str:
    text = text.replace("VV", "W").replace("Vv", "W").replace("vv", "w")
    return text


def fix_opening(text: str) -> str:
    def repl(m: re.Match[str]) -> str:
        w = m.group(1)
        if w.upper() in {"GOD", "CHRIST", "JESUS", "LORD"}:
            return w.title()
        return w[:1] + w[1:].lower()
    return re.sub(r"^([A-Z]{2,}[a-z]*)", repl, text)


def recase_sentence(text: str) -> str:
    pieces = WORD_RE.findall(text)
    out: list[str] = []
    start = True
    for tok in pieces:
        if not re.match(r"[A-Za-z]", tok):
            out.append(tok)
            if re.search(r"[.!?]", tok):
                start = True
            continue
        letters = re.sub(r"[^A-Za-z']", "", tok)
        low = letters.lower()
        if start:
            if letters.isupper() and low not in PROPER and len(letters) > 1:
                tok = tok[:1] + tok[1:].lower()
            elif letters[:2].isupper() and letters[2:].islower():
                tok = tok[:1] + tok[1:].lower()
            elif letters[:1].islower():
                tok = tok[:1].upper() + tok[1:]
            start = False
            out.append(tok)
            continue
        if letters.isupper() and low in PROPER:
            tok = letters.title() + tok[len(letters):]
        elif letters[:1].isupper() and letters[1:].islower() and low not in PROPER and low not in {"i"}:
            tok = tok[:1].lower() + tok[1:]
        out.append(tok)
    return "".join(out)


def polish(text: str) -> str:
    pairs = [
        (r"\bchristian\b", "Christian"),
        (r"\bchristians\b", "Christians"),
        (r"\bold testament\b", "Old Testament"),
        (r"\bnew testament\b", "New Testament"),
        (r"\bholy scripture\b", "Holy Scripture"),
        (r"\bholy spirit\b", "Holy Spirit"),
        (r"\bholy ghost\b", "Holy Spirit"),
        (r"\bjesus christ\b", "Jesus Christ"),
        (r"\bjesus\b", "Jesus"),
        (r"\bchrist\b", "Christ"),
        (r"\bgospel\b", "Gospel"),
        (r"\bst\.?\s+augustine\b", "St. Augustine"),
        (r"\bst\.?\s+chrysostom\b", "St. Chrysostom"),
        (r"\bst\.?\s+paul\b", "St. Paul"),
        (r"\bst\.?\s+peter\b", "St. Peter"),
        (r"\bst\.?\s+john\b", "St. John"),
        (r"\bst\.?\s+james\b", "St. James"),
        (r"\bst\.?\s+bernard\b", "St. Bernard"),
        (r"\bgods\b", "God's"),
        (r"\bmans\b", "man's"),
        (r"\bchrists\b", "Christ's"),
        (r"\blords\b", "Lord's"),
        (r"\bnoting that\b", "nothing that"),
        (r"\b savior\b", " Savior"),
        (r"\bsavior\b", "Savior"),
    ]
    for pat, repl in pairs:
        text = re.sub(pat, repl, text, flags=re.IGNORECASE)
    return text


def tidy(text: str) -> str:
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    text = re.sub(r"\(\s+", "(", text)
    text = re.sub(r"\s+\)", ")", text)
    text = re.sub(r",,", ",", text)
    text = re.sub(r"\.{2,}", ".", text)
    text = re.sub(r"\byou you\b", "you", text)
    text = re.sub(r"\bYou you\b", "You", text)
    text = re.sub(r"\bdoes does\b", "does", text)
    text = re.sub(r"\bto to\b", "to", text)
    text = re.sub(r"\s+/ \s+", " ", text)
    text = text.replace(" ,", ",")
    text = re.sub(r"whoever whoever\b", "whoever", text)
    text = re.sub(r"\bindeed indeed\b", "indeed", text)
    text = re.sub(r"\btherefore therefore\b", "therefore", text)
    return text.strip()


def modernize_text(text: str) -> str:
    text = fix_vv(text)
    text = apply_phrases(text)
    text = apply_spell(text)
    text = ETH_RE.sub(lambda m: modern_eth(m.group(1)), text)
    text = EST_RE.sub(lambda m: modern_est(m.group(1)), text)
    text = invert_not(text)
    text = apply_cleanup(text)
    text = fix_opening(text)
    text = recase_sentence(text)
    text = polish(text)
    text = apply_cleanup(text)
    text = tidy(text)
    if text:
        text = text[0].upper() + text[1:]
    return text


def modernize_title(title: str) -> str:
    t = fix_vv(title)
    t = apply_phrases(t)
    t = apply_spell(t)
    t = ETH_RE.sub(lambda m: modern_eth(m.group(1)), t)
    t = EST_RE.sub(lambda m: modern_est(m.group(1)), t)
    t = re.sub(r"\s+", " ", t).strip()
    small = {"of", "the", "and", "to", "for", "in", "on", "a", "an", "or"}
    words = t.split(" ")
    out = []
    for i, w in enumerate(words):
        bare = re.sub(r"[^A-Za-z']", "", w)
        if i != 0 and bare.lower() in small:
            out.append(w.lower() if w.isupper() or w.istitle() else w)
        else:
            if w.isupper() or (len(w) > 1 and w[1:].isupper()):
                out.append(w[:1].upper() + w[1:].lower())
            elif w:
                out.append(w[:1].upper() + w[1:])
            else:
                out.append(w)
    return " ".join(out)


def modernize_homily(data: dict) -> dict:
    parts = []
    for part in data["parts"]:
        paras = [modernize_text(p) for p in part["paragraphs"]]
        parts.append({
            "n": part["n"],
            "title": part["title"],
            "modernTitle": modernize_title(part["title"]),
            "paragraphs": part["paragraphs"],
            "modern": paras,
        })
    out = dict(data)
    out["parts"] = parts
    return out


def main() -> None:
    root = REPO / "public/homilies"
    for path in sorted(root.glob("*.json")):
        if path.name == "manifest.json":
            continue
        data = json.loads(path.read_text())
        updated = modernize_homily(data)
        path.write_text(json.dumps(updated, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        n = sum(len(p["modern"]) for p in updated["parts"])
        print(f"{updated['id']} modern_paras={n} start={updated['parts'][0]['modern'][0][:110]!r}")


if __name__ == "__main__":
    main()
