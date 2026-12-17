import type { Metadata } from "next";
import { profile } from "@/content/profile";
import { sectionMetadata } from "@/lib/seo";

export const metadata: Metadata = sectionMetadata(
  "Arcade Menu",
  `Interactive 3D game-menu portfolio experience for ${profile.name}.`,
  "/arcade",
);

export default function ArcadePage() {
  return null;
}
