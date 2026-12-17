"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import type { ExperienceEntry, Profile, Project, SkillCategory } from "@/lib/types";
import { ArrowUpRightIcon } from "./Icons";
import { FloatingHud, HUD_SECTIONS, type HudSectionId } from "./FloatingHud";
import { ProjectRow } from "./ProjectRow";

function parseRoles(tagline: string): string[] {
  return tagline
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

function formatDateRange(start: string, end?: string): string {
  return `${start} — ${end ?? "Present"}`;
}

export function SleekPortfolio({
  profile,
  experience,
  projects,
  renderedContent,
  skillCategories,
  skillIcons,
  skillDescriptions,
}: {
  profile: Profile;
  experience: ExperienceEntry[];
  projects: Project[];
  renderedContent: Record<string, ReactNode>;
  skillCategories: SkillCategory[];
  skillIcons: Record<string, string>;
  skillDescriptions: Record<string, string>;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeSection, setActiveSection] = useState<HudSectionId>("about");
  const [inspectedSkill, setInspectedSkill] = useState<string | null>(null);

  // Prevents scroll-spy from hopping through intermediate sections during a programmatic HUD jump
  const scrollLockUntilRef = useRef(0);

  const handleSelectSection = useCallback(
    (id: HudSectionId) => {
      setActiveSection(id);
      scrollLockUntilRef.current = performance.now() + (prefersReducedMotion ? 50 : 750);

      const el = document.getElementById(id);
      if (!el) return;

      const top = id === "about" ? 0 : el.getBoundingClientRect().top + window.scrollY - 84;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion],
  );

  useEffect(() => {
    let rafId = 0;

    const computeActive = () => {
      rafId = 0;
      if (performance.now() < scrollLockUntilRef.current) return;

      const scrollY = window.scrollY;
      if (scrollY < 60) {
        setActiveSection("about");
        return;
      }

      const nearBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24;
      if (nearBottom) {
        setActiveSection(HUD_SECTIONS[HUD_SECTIONS.length - 1].id);
        return;
      }

      const activationY = window.innerHeight * 0.34;
      let current: HudSectionId = "about";
      for (const section of HUD_SECTIONS) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= activationY) {
          current = section.id;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(computeActive);
      }
    };

    computeActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const roles = parseRoles(profile.tagline);
  const emailLink = profile.links.find((link) => link.href.startsWith("mailto:"));
  const otherLinks = profile.links.filter((link) => !link.href.startsWith("mailto:"));

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <FloatingHud activeSection={activeSection} onSelectSection={handleSelectSection} />

      <main className="mx-auto max-w-5xl px-5 pt-24 sm:px-8 sm:pt-28">
        {/* About */}
        <section
          id="about"
          className="scroll-mt-24 grid grid-cols-1 items-center gap-10 pb-20 pt-4 sm:pb-24 sm:pt-8 lg:grid-cols-[1fr_290px] lg:gap-14"
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <h1 className="text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.35rem]">
                {profile.name}
              </h1>
              <p className="text-base font-medium text-foreground/65 sm:text-lg">
                {roles.join(" · ")}
              </p>
            </div>

            <p className="max-w-[58ch] text-pretty text-[0.975rem] leading-relaxed text-foreground/80 sm:text-base">
              {profile.about}
            </p>

            <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-foreground/10 py-4 text-sm">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-foreground/50">Education</dt>
                <dd className="font-medium text-foreground">
                  {profile.education.program} · {profile.education.school}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs text-foreground/50">GPA</dt>
                <dd className="font-mono text-sm font-medium tabular-nums text-foreground">
                  {profile.education.gpa.toFixed(2)}
                  <span className="text-foreground/45"> / 4.00</span>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {emailLink && (
                <a
                  href={emailLink.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>Get in touch</span>
                  <ArrowUpRightIcon className="h-4 w-4" />
                </a>
              )}

              {otherLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-foreground/15 bg-panel px-4 py-2.5 text-sm font-medium text-foreground transition-colors duration-150 hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>{link.label}</span>
                  <ArrowUpRightIcon className="h-3.5 w-3.5 text-foreground/50" />
                </a>
              ))}
            </div>
          </div>

          <figure className="mx-auto w-full max-w-[260px] lg:mx-0 lg:max-w-none">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-foreground/10 bg-[#ebe5d8] dark:bg-[#151a16]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/about/portrait.svg"
                alt={`Illustrated self-portrait of ${profile.name}`}
                width={1020}
                height={1900}
                className="h-full w-full object-cover object-[50%_6%] select-none"
              />
            </div>
          </figure>
        </section>

        {/* Stack */}
        <section id="stack" className="scroll-mt-24 border-t border-foreground/10 py-16 sm:py-20">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              Stack
            </h2>
            <p className="min-h-5 text-sm text-foreground/65" aria-live="polite">
              {inspectedSkill && skillDescriptions[inspectedSkill]
                ? `${inspectedSkill} — ${skillDescriptions[inspectedSkill]}`
                : "Hover or select any skill for a brief note."}
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-7">
            {skillCategories.map((category) => (
              <div
                key={category.id}
                className="grid grid-cols-1 gap-3 md:grid-cols-[190px_1fr] md:items-start md:gap-8"
              >
                <h3 className="text-sm font-medium text-foreground/60 md:pt-2">
                  {category.label}
                </h3>

                <ul className="flex flex-wrap gap-2">
                  {category.skills.map((skill) => {
                    const icon = skillIcons[skill];
                    const isSelected = inspectedSkill === skill;
                    return (
                      <li key={skill}>
                        <button
                          type="button"
                          onMouseEnter={() => setInspectedSkill(skill)}
                          onFocus={() => setInspectedSkill(skill)}
                          onClick={() =>
                            setInspectedSkill((current) => (current === skill ? null : skill))
                          }
                          aria-pressed={isSelected}
                          className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                            isSelected
                              ? "border-accent bg-accent/10 text-foreground"
                              : "border-foreground/10 bg-panel text-foreground/85 hover:border-foreground/25 hover:text-foreground"
                          }`}
                        >
                          {icon && (
                            <span
                              aria-hidden
                              className="h-4 w-4 shrink-0 text-foreground/80 [&>svg]:h-full [&>svg]:w-full"
                              dangerouslySetInnerHTML={{ __html: icon }}
                            />
                          )}
                          <span>{skill}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section
          id="experience"
          className="scroll-mt-24 border-t border-foreground/10 py-16 sm:py-20"
        >
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            Experience
          </h2>

          <ol className="mt-8 divide-y divide-foreground/10">
            {experience.map((entry) => (
              <li
                key={entry.id}
                className="grid grid-cols-1 gap-2 py-6 first:pt-0 last:pb-0 md:grid-cols-[190px_1fr] md:gap-8"
              >
                <div className="font-mono text-xs tabular-nums text-foreground/50 md:pt-1">
                  {formatDateRange(entry.start, entry.end)}
                </div>

                <div className="flex flex-col gap-2">
                  <div>
                    <h3 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
                      {entry.role}
                    </h3>
                    <p className="text-sm font-medium text-accent">{entry.organization}</p>
                  </div>

                  <p className="max-w-[65ch] text-pretty text-[0.95rem] leading-relaxed text-foreground/75">
                    {entry.summary}
                  </p>

                  {entry.highlights && entry.highlights.length > 0 && (
                    <ul className="mt-1 flex flex-col gap-1.5 text-sm text-foreground/75">
                      {entry.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span
                            aria-hidden
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Projects */}
        <section
          id="projects"
          className="scroll-mt-24 border-t border-foreground/10 py-16 sm:py-20"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              Projects
            </h2>
            <p className="text-sm text-foreground/55">
              Expand any project for the full write-up and screenshots.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-4">
            {projects.map((project) => (
              <ProjectRow
                key={project.slug}
                project={project}
                rendered={renderedContent[project.slug]}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-foreground/10">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">{profile.name}</p>
            <p className="text-xs text-foreground/55">
              Prefer the interactive 3D menu?{" "}
              <Link
                href="/arcade"
                className="font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
              >
                Launch Arcade Mode
              </Link>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-foreground/65">
            {profile.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target={link.href.startsWith("http") ? "_blank" : undefined}
                rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                className="transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
