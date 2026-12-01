import { readFileSync } from "fs";
import path from "path";
import type { Metadata } from "next";
import { SectionOverlay } from "@/features/sections/SectionOverlay";
import { SkillsSection } from "./SkillsSection";
import { skillCategories, skillDescriptions } from "@/content/skills";
import { profile } from "@/content/profile";
import { SKILL_ICON_FILE } from "@/content/skillIcons";
import { sectionMetadata } from "@/lib/seo";

export const metadata: Metadata = sectionMetadata(
  "Skills",
  `Programming languages, frameworks, and infrastructure tools ${profile.name} works with.`,
  "/skills",
);

function readSkillIcons(): Record<string, string> {
  const iconsDir = path.join(process.cwd(), "public", "icons", "skills");
  return Object.fromEntries(
    Object.entries(SKILL_ICON_FILE).map(([skill, file]) => [
      skill,
      readFileSync(path.join(iconsDir, file), "utf-8"),
    ]),
  );
}

export default function SkillsPage() {
  const skillIcons = readSkillIcons();

  return (
    <SectionOverlay title="Skills" bare>
      <SkillsSection
        skillCategories={skillCategories}
        skillIcons={skillIcons}
        skillDescriptions={skillDescriptions}
      />
    </SectionOverlay>
  );
}
