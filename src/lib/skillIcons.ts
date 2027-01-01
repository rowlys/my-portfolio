import { readFileSync } from "node:fs";
import path from "node:path";
import { SKILL_ICON_FILE } from "@/content/skillIcons";

function compactSvg(raw: string): string {
  return raw
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, "")
    .replace(/<title[\s\S]*?<\/title>/gi, "")
    .replace(/<sodipodi:namedview[\s\S]*?\/>/gi, "")
    .replace(/<defs[^>]*\/>/gi, "")
    .replace(/\s+(?:xmlns:(?:dc|cc|rdf|svg|sodipodi|inkscape)|(?:inkscape|sodipodi):[a-z-]+)="[^"]*"/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}

export function readSkillIcons(): Record<string, string> {
  const iconsDir = path.join(process.cwd(), "public", "icons", "skills");
  return Object.fromEntries(
    Object.entries(SKILL_ICON_FILE).map(([skill, file]) => [
      skill,
      compactSvg(readFileSync(path.join(iconsDir, file), "utf-8")),
    ]),
  );
}
