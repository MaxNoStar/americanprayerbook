import type { PsalmRef } from "@/lib/office/types";

type DayPsalms = { mp: PsalmRef[]; ep: PsalmRef[] };

function r(n: number, from?: number, to?: number): PsalmRef {
  return from ? { psalm: n, from, to } : { psalm: n };
}
function seq(from: number, to: number): PsalmRef[] {
  return Array.from({ length: to - from + 1 }, (_, i) => r(from + i));
}

/** 1928 American BCP thirty-day psalter (as printed with the Coverdale Psalter). */
export const PSALTER_30: Record<number, DayPsalms> = {
  1: { mp: seq(1, 5), ep: seq(6, 8) },
  2: { mp: seq(9, 11), ep: seq(12, 14) },
  3: { mp: seq(15, 17), ep: [r(18)] },
  4: { mp: seq(19, 21), ep: seq(22, 23) },
  5: { mp: seq(24, 26), ep: seq(27, 29) },
  6: { mp: seq(30, 31), ep: seq(32, 34) },
  7: { mp: seq(35, 36), ep: [r(37)] },
  8: { mp: seq(38, 40), ep: seq(41, 43) },
  9: { mp: seq(44, 46), ep: seq(47, 49) },
  10: { mp: seq(50, 52), ep: seq(53, 55) },
  11: { mp: seq(56, 58), ep: seq(59, 61) },
  12: { mp: seq(62, 64), ep: seq(65, 67) },
  13: { mp: [r(68)], ep: seq(69, 70) },
  14: { mp: seq(71, 72), ep: seq(73, 74) },
  15: { mp: seq(75, 77), ep: [r(78)] },
  16: { mp: seq(79, 81), ep: seq(82, 85) },
  17: { mp: seq(86, 88), ep: [r(89)] },
  18: { mp: seq(90, 92), ep: seq(93, 94) },
  19: { mp: seq(95, 97), ep: seq(98, 101) },
  20: { mp: seq(102, 103), ep: [r(104)] },
  21: { mp: [r(105)], ep: [r(106)] },
  22: { mp: [r(107)], ep: seq(108, 109) },
  23: { mp: seq(110, 113), ep: seq(114, 115) },
  24: { mp: seq(116, 118), ep: [r(119, 1, 32)] },
  25: { mp: [r(119, 33, 72)], ep: [r(119, 73, 104)] },
  26: { mp: [r(119, 105, 144)], ep: [r(119, 145, 176)] },
  27: { mp: seq(120, 125), ep: seq(126, 131) },
  28: { mp: seq(132, 135), ep: seq(136, 138) },
  29: { mp: seq(139, 140), ep: seq(141, 143) },
  30: { mp: seq(144, 146), ep: seq(147, 150) },
};

export function psalmsFor30Day(dayOfMonth: number, office: "mp" | "ep"): PsalmRef[] {
  const d = dayOfMonth === 31 ? 30 : dayOfMonth;
  return PSALTER_30[d]?.[office] ?? PSALTER_30[30][office];
}
