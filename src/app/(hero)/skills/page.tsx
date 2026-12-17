import type { Metadata } from "next";
import { SectionOverlay } from "@/features/sections/SectionOverlay";
import { SkillsSection } from "./SkillsSection";
import { skillCategories, skillDescriptions } from "@/content/skills";
import { profile } from "@/content/profile";
import { readSkillIcons } from "@/lib/skillIcons";
import { sectionMetadata } from "@/lib/seo";

export const metadata: Metadata = sectionMetadata(
  "Skills",
  `Programming languages, frameworks, and infrastructure tools ${profile.name} works with.`,
  "/skills",
);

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
