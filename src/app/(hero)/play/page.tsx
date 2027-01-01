import type { Metadata } from "next";
import { profile } from "@/content/profile";
import { sectionMetadata } from "@/lib/seo";

export const metadata: Metadata = sectionMetadata(
  "Interactive Menu",
  `Interactive 3D game-menu portfolio experience for ${profile.name}.`,
  "/play",
);

export default function PlayPage() {
  return null;
}
