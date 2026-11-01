import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppSection, ArticlesPane, BiblePane, OfficeId, RosaryKind, RosarySet, Settings } from "./types";
import { suggestedSet } from "@/data/rosary";

const DEFAULTS: Settings = {
  translation: "kjv",
  lectionary: "1928",
  psalter: "30day",
  psalmText: "bcp1928",
  propers: "1928",
  useProperPsalms: true,
  devotionalKalendar: true,
  showRubrics: true,
  extraPrayers: true,
  marianAnthems: false,
  hymns: true,
  creed: "apostles",
  afterCollects: "prayers",
  fontSize: "md",
  rsvpWpm: 300,
  rsvpTheme: "parchment",
};

type Store = Settings & {
  office: OfficeId;
  dateIso: string;
  section: AppSection;
  articlesPane: ArticlesPane;
  biblePane: BiblePane;
  homilyId: string;
  confessionId: string;
  rosaryKind: RosaryKind;
  rosarySet: RosarySet;
  seenGuide: boolean;
  bibleBook: string;
  bibleChapter: number;
  rsvpOpen: boolean;
  setOffice: (o: OfficeId) => void;
  setDateIso: (d: string) => void;
  setSection: (section: AppSection) => void;
  setArticlesPane: (articlesPane: ArticlesPane) => void;
  setBiblePane: (biblePane: BiblePane) => void;
  setHomilyId: (homilyId: string) => void;
  setConfessionId: (confessionId: string) => void;
  setRosaryKind: (rosaryKind: RosaryKind) => void;
  setRosarySet: (rosarySet: RosarySet) => void;
  setBiblePlace: (bibleBook: string, bibleChapter: number) => void;
  setRsvpOpen: (rsvpOpen: boolean) => void;
  markGuideSeen: () => void;
  patch: (p: Partial<Settings>) => void;
};

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const useOfficeStore = create<Store>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      office: "mp",
      dateIso: todayIso(),
      section: "office",
      articlesPane: "articles",
      biblePane: "lessons",
      homilyId: "",
      confessionId: "",
      rosaryKind: "anglican",
      rosarySet: suggestedSet(new Date().getDay()),
      seenGuide: false,
      bibleBook: "gen",
      bibleChapter: 1,
      rsvpOpen: false,
      setOffice: (office) => set({ office }),
      setDateIso: (dateIso) => set({ dateIso }),
      setSection: (section) =>
        set((s) => ({
          section,
          seenGuide: section === "guide" ? s.seenGuide : true,
        })),
      setArticlesPane: (articlesPane) => set({ articlesPane }),
      setBiblePane: (biblePane) => set({ biblePane }),
      setHomilyId: (homilyId) => set({ homilyId }),
      setConfessionId: (confessionId) => set({ confessionId }),
      setRosaryKind: (rosaryKind) => set({ rosaryKind }),
      setRosarySet: (rosarySet) => set({ rosarySet }),
      setBiblePlace: (bibleBook, bibleChapter) => set({ bibleBook, bibleChapter }),
      setRsvpOpen: (rsvpOpen) => set({ rsvpOpen }),
      markGuideSeen: () => set({ seenGuide: true }),
      patch: (p) => set(p),
    }),
    {
      name: "daily-office-1928",
      skipHydration: true,
      version: 2,
      migrate: (persisted, version) => {
        const s = { ...(persisted as Record<string, unknown>) };
        delete s.homilyEnglish;
        if (version < 2) s.rosaryKind = "anglican";
        return s as Store;
      },
      partialize: (s) => ({
        translation: s.translation,
        lectionary: s.lectionary,
        psalter: s.psalter,
        psalmText: s.psalmText,
        propers: s.propers,
        useProperPsalms: s.useProperPsalms,
        devotionalKalendar: s.devotionalKalendar,
        showRubrics: s.showRubrics,
        extraPrayers: s.extraPrayers,
        marianAnthems: s.marianAnthems,
        hymns: s.hymns,
        creed: s.creed,
        afterCollects: s.afterCollects,
        fontSize: s.fontSize,
        rsvpWpm: s.rsvpWpm,
        rsvpTheme: s.rsvpTheme,
        office: s.office,
        section: s.section,
        articlesPane: s.articlesPane,
        biblePane: s.biblePane,
        homilyId: s.homilyId,
        confessionId: s.confessionId,
        rosaryKind: s.rosaryKind,
        rosarySet: s.rosarySet,
        seenGuide: s.seenGuide,
        bibleBook: s.bibleBook,
        bibleChapter: s.bibleChapter,
      }),
    },
  ),
);
