import { DM_Sans, Fraunces, Noto_Sans_Devanagari } from "next/font/google";

export const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: "variable",
  style: "normal",
  display: "swap",
  variable: "--font-dm-sans",
});

export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "variable",
  style: "italic",
  axes: ["SOFT", "WONK"],
  display: "swap",
  variable: "--font-fraunces",
});

export const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-noto-devanagari",
});
