import type { ReactNode } from "react";
import { Barlow_Condensed, Bebas_Neue } from "next/font/google";
import { HeroShell } from "./HeroShell";

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-hero-menu",
  weight: ["800", "900"],
  style: ["italic"],
  subsets: ["latin"],
  display: "swap",
});

export default function HeroLayout({ children }: { children: ReactNode }) {
  return (
    <HeroShell fontClassName={`${bebasNeue.variable} ${barlowCondensed.variable}`}>
      {children}
    </HeroShell>
  );
}
