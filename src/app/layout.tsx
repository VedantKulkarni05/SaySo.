import type { Metadata } from "next";
import type { ReactNode } from "react";
import { dmSans, fraunces, notoDevanagari } from "@/styles/fonts";
import "lenis/dist/lenis.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaySo.",
  description: "Discover and understand Maharashtra's government schemes.",
  icons: { icon: "/brand/mark.png" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${fraunces.variable} ${notoDevanagari.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
