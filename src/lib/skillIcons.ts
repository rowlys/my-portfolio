import { readFileSync } from "node:fs";
import path from "node:path";
import { SKILL_ICON_FILE } from "@/content/skillIcons";

export function readSkillIcons(): Record<string, string> {
  const iconsDir = path.join(process.cwd(), "public", "icons", "skills");
  return Object.fromEntries(
    Object.entries(SKILL_ICON_FILE).map(([skill, file]) => [
      skill,
      readFileSync(path.join(iconsDir, file), "utf-8"),
    ]),
  );
}
