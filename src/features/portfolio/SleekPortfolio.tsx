"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import type { ExperienceEntry, Profile, Project, SkillCategory } from "@/lib/types";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  MailIcon,
} from "./Icons";
import { FloatingHud, HUD_SECTIONS, type HudSectionId } from "./FloatingHud";
import { ProjectRow } from "./ProjectRow";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const FEATURED_PROJECT_SLUGS = new Set(["deucery", "varstego"]);

type DisciplineLane = {
  id: string;
  label: string;
  core: readonly string[];
  supporting: readonly string[];
};

const DISCIPLINE_LANES: readonly DisciplineLane[] = [
  {
    id: "game-dev",
    label: "Game Development",
    core: ["Unity", "C#", "Godot", "C++"],
    supporting: [],
  },
  {
    id: "backend-web",
    label: "Backend & Web",
    core: ["Go", "Gin", "Python", "FastAPI", "PostgreSQL", "Docker"],
    supporting: [
      "TypeScript",
      "JavaScript",
      "Node.js",
      "Express.js",
      "Next.js",
      "React",
      "HTML",
      "CSS",
      "MongoDB",
      "SQL",
      "Supabase",
      "Cloudflare R2",
    ],
  },
  {
    id: "writing-analysis",
    label: "Writing & Analysis",
    core: ["Scientific Writing", "Creative Writing", "System Analysis"],
    supporting: ["Problem Solving", "English"],
  },
];

function parseRoles(tagline: string): string[] {
  return tagline
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseYearMonth(ym: string): { year: string; month: string } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return null;
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return null;
  return { year: match[1], month: MONTHS[monthIdx] };
}

function formatHumanDateRange(start: string, end?: string): string {
  const s = parseYearMonth(start);
  if (!s) return `${start} — ${end ?? "Present"}`;
  if (!end) return `${s.month} ${s.year} — Present`;
  const e = parseYearMonth(end);
  if (!e) return `${s.month} ${s.year} — ${end}`;
  if (s.year === e.year) return `${s.month} — ${e.month} ${e.year}`;
  return `${s.month} ${s.year} — ${e.month} ${e.year}`;
}

function staggerStyle(delayMs: number): CSSProperties {
  return { "--stagger-delay": `${delayMs}ms` } as CSSProperties;
}

/**
 * Per-item dramatic scroll reveal:
 * - SSR and initially above-the-fold items remain immediately visible.
 * - Below-the-fold cards, timeline rows, and discipline lanes wait until scrolled cleanly
 *   into view (14% visible inside viewport), then rise, unblur, and settle crisply into focus.
 */
function ScrollRevealItem({
  delayMs = 0,
  className = "",
  children,
}: {
  delayMs?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const initialRect = el.getBoundingClientRect();
    if (initialRect.top <= window.innerHeight * 0.86) {
      return;
    }

    setState("hidden");

    const reveal = () => {
      setState("visible");
      observer.disconnect();
      window.removeEventListener("scroll", checkScrolledPast);
    };

    // Safety net: if a fast jump scrolls completely past this item, reveal it immediately
    const checkScrolledPast = () => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top <= window.innerHeight * 0.84) {
        reveal();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.14 },
    );

    observer.observe(el);
    window.addEventListener("scroll", checkScrolledPast, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", checkScrolledPast);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state === "idle" ? undefined : state}
      style={{ "--reveal-delay": `${delayMs}ms` } as CSSProperties}
      className={`reveal-item ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Full-bleed kinetic typography backdrop for the Hero:
 * Three counter-scrolling marquee bands (name, project titles, and core tools)
 * with subtle scroll-linked parallax depth, echoing the 3D menu's kinetic print energy.
 */
function HeroKineticBackdrop({
  heroRef,
  name,
  roles,
  projectTitles,
}: {
  heroRef: React.RefObject<HTMLElement | null>;
  name: string;
  roles: string[];
  projectTitles: string[];
}) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const parallaxSlow = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const parallaxFast = useTransform(scrollYProgress, [0, 1], [0, -96]);
  const backdropOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);

  const topLine = `${name.toUpperCase()} · ${roles.map((r) => r.toUpperCase()).join(" · ")}`;
  const middleLine = projectTitles.map((t) => t.toUpperCase()).join(" · ");
  const tickerLine =
    "UNITY · GODOT · GO · PYTHON · FASTAPI · POSTGRESQL · DOCKER · STEGANOGRAPHY · NARRATIVE · SYSTEMS";

  return (
    <motion.div
      aria-hidden
      style={prefersReducedMotion ? undefined : { opacity: backdropOpacity }}
      className="pointer-events-none absolute inset-0 select-none overflow-hidden"
    >
      {/* Subtle halftone print texture in opposite corners */}
      <div className="bg-halftone absolute right-0 top-0 h-80 w-80 text-foreground/[0.06] [mask-image:radial-gradient(circle_at_top_right,black,transparent_72%)] sm:h-[26rem] sm:w-[26rem]" />
      <div className="bg-halftone absolute bottom-0 left-0 h-64 w-64 text-accent/[0.06] [mask-image:radial-gradient(circle_at_bottom_left,black,transparent_72%)] sm:h-80 sm:w-80" />

      {/* Band 1: Monumental hollow-stroke name & roles ribbon (RTL) — IBM Plex Sans avoids variable-font stroke seams */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: parallaxSlow }}
        className="hero-marquee-mask absolute inset-x-0 top-[9%] overflow-hidden sm:top-[11%]"
      >
        <div
          className="animate-marquee-rtl hero-marquee-outline flex w-max whitespace-nowrap font-sans text-[clamp(4.25rem,11vw,9.25rem)] font-semibold uppercase leading-none tracking-[-0.02em]"
          style={{ animationDuration: "46s" }}
        >
          <span className="pr-16">{topLine} ·</span>
          <span className="pr-16">{topLine} ·</span>
        </div>
      </motion.div>

      {/* Band 2: Oversized ghosted project titles ribbon (counter-scrolling LTR) */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: parallaxFast }}
        className="hero-marquee-mask absolute inset-x-0 top-[44%] overflow-hidden opacity-[0.048] sm:top-[42%]"
      >
        <div
          className="animate-marquee-ltr flex w-max whitespace-nowrap font-heading text-[clamp(4.75rem,13vw,10.5rem)] font-bold uppercase italic leading-none tracking-[-0.03em] text-foreground"
          style={{ animationDuration: "54s" }}
        >
          <span className="pr-16">{middleLine} ·</span>
          <span className="pr-16">{middleLine} ·</span>
        </div>
      </motion.div>

      {/* Band 3: Anchored bottom ticker bar (cleanly separated from hero text & CTAs at all viewports) */}
      <div className="absolute inset-x-0 bottom-0 border-t border-foreground/10 bg-background-deep/70 py-2.5 backdrop-blur-sm">
        <div className="hero-marquee-mask overflow-hidden">
          <div
            className="animate-marquee-rtl flex w-max whitespace-nowrap font-mono text-xs font-medium tracking-[0.24em] text-accent/65"
            style={{ animationDuration: "38s" }}
          >
            <span className="pr-12">{tickerLine} ·</span>
            <span className="pr-12">{tickerLine} ·</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Scroll-linked vertical timeline rail for Experience:
 * Draws a vibrant emerald line smoothly down the career track as you scroll through roles.
 */
function ExperienceTimeline({ experience }: { experience: ExperienceEntry[] }) {
  const prefersReducedMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 78%", "end 64%"],
  });
  const railScaleY = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <div ref={listRef} className="relative mt-10 pl-7 md:pl-0">
      {/* Vertical track + scroll-driven emerald fill */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-3 left-[7px] top-2 w-[2px] rounded-full bg-foreground/12 md:left-[208px]"
      >
        <motion.div
          style={{ scaleY: prefersReducedMotion ? 1 : railScaleY }}
          className="h-full w-full origin-top rounded-full bg-accent"
        />
      </div>

      <ol className="flex flex-col gap-10">
        {experience.map((entry, idx) => (
          <li key={entry.id}>
            <ScrollRevealItem
              delayMs={Math.min(idx * 90, 220)}
              className="group/exp relative grid grid-cols-1 gap-2 md:grid-cols-[190px_1fr] md:gap-12"
            >
              {/* Anchor node aligned cleanly onto the vertical rail */}
              <span
                aria-hidden
                className="pointer-events-none absolute -left-[26px] top-[6px] h-3 w-3 rounded-full border-2 border-accent bg-background transition-transform duration-200 group-hover/exp:scale-125 group-hover/exp:bg-accent md:left-[203px] md:top-[5px] motion-reduce:transform-none motion-reduce:transition-none"
              />

              <div className="font-mono text-xs tabular-nums text-foreground-subtle transition-colors duration-200 group-hover/exp:text-foreground-muted md:pt-1 md:text-right">
                {formatHumanDateRange(entry.start, entry.end)}
              </div>

              <div className="flex flex-col gap-2">
                <div>
                  <h3 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">
                    {entry.role}
                  </h3>
                  <p className="text-pretty text-sm font-medium text-accent-strong">
                    {entry.organization}
                  </p>
                </div>

                <p className="max-w-[65ch] text-pretty text-[0.95rem] leading-relaxed text-foreground-muted">
                  {entry.summary}
                </p>

                {entry.highlights && entry.highlights.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-1.5 text-sm text-foreground-muted">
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
            </ScrollRevealItem>
          </li>
        ))}
      </ol>
    </div>
  );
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
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const scrollLockUntilRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleHeroPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion || event.pointerType !== "mouse") return;
      const el = heroRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--mx", `${x.toFixed(1)}%`);
      el.style.setProperty("--my", `${y.toFixed(1)}%`);
    },
    [prefersReducedMotion],
  );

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
  const projectTitles = useMemo(() => projects.map((p) => p.title), [projects]);
  const emailLink = profile.links.find((link) => link.href.startsWith("mailto:"));
  const emailAddress = emailLink ? emailLink.href.replace(/^mailto:/i, "") : "";
  const otherLinks = profile.links.filter((link) => !link.href.startsWith("mailto:"));

  const handleCopyEmail = useCallback(async () => {
    if (!emailAddress) return;
    try {
      await navigator.clipboard.writeText(emailAddress);
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedEmail(false);
        copyTimerRef.current = null;
      }, 2200);
    } catch {
      window.location.href = `mailto:${emailAddress}`;
    }
  }, [emailAddress]);

  const { featuredProjects, gridProjects } = useMemo(() => {
    const featured: Project[] = [];
    const rest: Project[] = [];
    for (const project of projects) {
      if (FEATURED_PROJECT_SLUGS.has(project.slug)) {
        featured.push(project);
      } else {
        rest.push(project);
      }
    }
    return { featuredProjects: featured, gridProjects: rest };
  }, [projects]);

  const lanes = useMemo(() => {
    const placed = new Set(
      DISCIPLINE_LANES.flatMap((lane) => [...lane.core, ...lane.supporting]),
    );
    const allKnown = skillCategories.flatMap((cat) => cat.skills);
    const extras = allKnown.filter((skill) => !placed.has(skill));
    if (extras.length === 0) return DISCIPLINE_LANES;
    return DISCIPLINE_LANES.map((lane, idx) =>
      idx === DISCIPLINE_LANES.length - 1
        ? { ...lane, supporting: [...lane.supporting, ...extras] }
        : lane,
    );
  }, [skillCategories]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background focus:outline-2 focus:outline-offset-2 focus:outline-foreground"
      >
        Skip to main content
      </a>

      <FloatingHud activeSection={activeSection} onSelectSection={handleSelectSection} />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* 1. Kinetic Full-Viewport Editorial Hero */}
        <section
          ref={heroRef}
          id="about"
          onPointerMove={handleHeroPointerMove}
          className="hero-ambient relative flex min-h-[84svh] scroll-mt-24 flex-col justify-between overflow-hidden pb-16 pt-22 sm:min-h-[90svh] sm:pb-20 sm:pt-32"
        >
          <HeroKineticBackdrop
            heroRef={heroRef}
            name={profile.name}
            roles={roles}
            projectTitles={projectTitles}
          />

          <div className="relative z-10 mx-auto my-auto w-full max-w-5xl px-4 min-[380px]:px-5 sm:px-8">
            <div className="flex flex-col gap-5 sm:gap-9">
              {/* Full-width single-line nameplate with roles anchored above the left side */}
              <div className="flex flex-col gap-2 sm:gap-3">
                <p
                  className="hero-stagger flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-medium text-accent-strong sm:text-base md:text-lg"
                  style={staggerStyle(0)}
                >
                  {roles.map((role, idx) => (
                    <span key={role} className="inline-flex items-center gap-2 whitespace-nowrap">
                      {idx > 0 && (
                        <span aria-hidden className="text-accent/55">
                          ·
                        </span>
                      )}
                      <span>{role}</span>
                    </span>
                  ))}
                </p>

                <h1 className="overflow-hidden pb-1 font-heading text-[clamp(2.15rem,6.4vw,4.9rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-foreground md:whitespace-nowrap">
                  <span className="hero-mask-line block" style={staggerStyle(60)}>
                    {profile.name}
                  </span>
                </h1>
              </div>

              {/* Animated full-width architectural hairline divider */}
              <div
                aria-hidden
                className="hero-rule h-px w-full bg-foreground/15"
                style={staggerStyle(120)}
              />

              {/* Balanced 3-column horizontal editorial rail: Bio | Latest Education | GPA */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.45fr_0.95fr_auto] md:items-start md:gap-8">
                <p
                  className="hero-stagger max-w-[52ch] text-pretty text-[0.95rem] leading-relaxed text-foreground-muted sm:text-[1.05rem]"
                  style={staggerStyle(150)}
                >
                  {profile.about}
                </p>

                <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-[1fr_auto] min-[360px]:items-start md:contents">
                  <div
                    className="hero-stagger flex flex-col gap-1 md:border-l md:border-foreground/12 md:pl-7"
                    style={staggerStyle(190)}
                  >
                    <span className="text-xs font-medium text-foreground-subtle">
                      Latest Education
                    </span>
                    <span className="text-pretty text-sm font-medium leading-snug text-foreground">
                      {profile.education.program}
                    </span>
                    <span className="text-pretty text-sm leading-snug text-foreground-muted">
                      {profile.education.school}
                    </span>
                  </div>

                  <div
                    className="hero-stagger flex flex-col gap-1 md:border-l md:border-foreground/12 md:pl-7"
                    style={staggerStyle(220)}
                  >
                    <span className="text-xs font-medium text-foreground-subtle">GPA</span>
                    <span className="font-mono text-lg font-semibold tabular-nums leading-tight text-foreground">
                      {profile.education.gpa.toFixed(2)}
                      <span className="text-sm font-normal text-foreground-subtle"> / 4.00</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Full-width bottom action rail: CTAs + copyable email on left, scroll cue on right */}
              <div
                className="hero-stagger flex flex-col justify-between gap-3.5 border-t border-foreground/10 pt-4 sm:gap-4 sm:pt-5 md:flex-row md:items-center"
                style={staggerStyle(250)}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                    {emailLink && (
                      <a
                        href={emailLink.href}
                        className="group/cta inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2.5 text-sm font-medium text-background transition-[opacity,transform] duration-150 hover:opacity-92 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none sm:gap-2 sm:px-5"
                      >
                        <MailIcon className="h-4 w-4" />
                        <span>Get in touch</span>
                      </a>
                    )}

                    {otherLinks.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group/link inline-flex min-h-11 items-center gap-1 rounded-full border border-foreground/15 bg-panel/85 px-3 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-[color,border-color,transform] duration-150 hover:border-accent hover:text-accent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none sm:gap-1.5 sm:px-4"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5 text-foreground-subtle transition-[color,transform] duration-150 ease-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-accent motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:transition-none" />
                      </a>
                    ))}
                  </div>

                  {emailAddress && (
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="group/copy inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1 py-1 font-mono text-xs text-foreground-subtle transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <span>{emailAddress}</span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-foreground/12 bg-panel/90 px-2 py-0.5 text-xs text-foreground-muted transition-colors duration-150 group-hover/copy:border-accent/50 group-hover/copy:text-accent">
                          {copiedEmail ? (
                            <>
                              <CheckIcon className="h-3 w-3 text-accent" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <CopyIcon className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </span>
                      </button>
                      <span className="sr-only" aria-live="polite">
                        {copiedEmail ? `Copied ${emailAddress} to clipboard` : ""}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectSection("projects")}
                  className="group/scroll inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 self-start font-mono text-xs text-foreground-subtle transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:self-auto"
                >
                  <span>Scroll to projects</span>
                  <ChevronDownIcon className="animate-scroll-cue h-4 w-4 text-accent" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Projects — Visual-first showcase directly below the hero */}
        <section
          id="projects"
          className="scroll-mt-24 border-y border-foreground/10 bg-background-elevated/60 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <ScrollRevealItem className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
                Projects
              </h2>
              <p className="text-pretty text-sm text-foreground-subtle">
                Expand any project for architecture notes and full-size screenshots.
              </p>
            </ScrollRevealItem>

            {/* Flagship showcases (Game Dev + Published Research) */}
            <div className="mt-9 flex flex-col gap-5">
              {featuredProjects.map((project, idx) => (
                <ScrollRevealItem key={project.slug} delayMs={idx * 100}>
                  <ProjectRow
                    project={project}
                    rendered={renderedContent[project.slug]}
                    variant="featured"
                  />
                </ScrollRevealItem>
              ))}
            </div>

            {/* Symmetric 2x2 editorial grid for the remaining 4 projects */}
            {gridProjects.length > 0 && (
              <div className="mt-5 grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                {gridProjects.map((project, idx) => (
                  <ScrollRevealItem key={project.slug} delayMs={(idx % 2) * 120}>
                    <ProjectRow
                      project={project}
                      rendered={renderedContent[project.slug]}
                      variant="card"
                    />
                  </ScrollRevealItem>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Experience — Scroll-linked timeline rail */}
        <section id="experience" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <ScrollRevealItem className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
                Experience
              </h2>
              <p className="text-pretty text-sm text-foreground-subtle">
                Engineering, laboratory research, and student consulting.
              </p>
            </ScrollRevealItem>

            <ExperienceTimeline experience={experience} />
          </div>
        </section>

        {/* 4. Stack — Scannable 3-lane discipline matrix with Core vs. Supporting hierarchy */}
        <section
          id="stack"
          className="scroll-mt-24 border-t border-foreground/10 bg-background-elevated/60 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <ScrollRevealItem>
              <h2 className="font-heading text-3xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
                Stack
              </h2>
            </ScrollRevealItem>

            {/* Screen-reader live region updates only on explicit selection */}
            <p className="sr-only" aria-live="polite">
              {selectedSkill && skillDescriptions[selectedSkill]
                ? `${selectedSkill}: ${skillDescriptions[selectedSkill]}`
                : ""}
            </p>

            <div className="mt-9 flex flex-col gap-5">
              {lanes.map((lane, laneIdx) => {
                const laneAllSkills = [...lane.core, ...lane.supporting];
                const activeInLane =
                  selectedSkill && laneAllSkills.includes(selectedSkill) ? selectedSkill : null;

                return (
                  <ScrollRevealItem key={lane.id} delayMs={laneIdx * 100}>
                    <div className="surface-card rounded-2xl border border-foreground/12 bg-panel p-5 sm:p-6">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_1fr] md:gap-8">
                        <h3 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground md:pt-2">
                          {lane.label}
                        </h3>

                        <div className="flex flex-col gap-4">
                          {/* Primary / Core tools */}
                          <ul className="flex flex-wrap gap-2">
                            {lane.core.map((skill) => {
                              const icon = skillIcons[skill];
                              const isSelected = selectedSkill === skill;
                              return (
                                <li key={skill}>
                                  <button
                                    type="button"
                                    data-skill={skill}
                                    onClick={() =>
                                      setSelectedSkill((current) =>
                                        current === skill ? null : skill,
                                      )
                                    }
                                    aria-pressed={isSelected}
                                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none ${
                                      isSelected
                                        ? "border-accent bg-accent-surface text-foreground"
                                        : "border-foreground/14 bg-background text-foreground hover:border-foreground/28"
                                    }`}
                                  >
                                    {icon && (
                                      <span
                                        aria-hidden
                                        className="h-4 w-4 shrink-0 text-foreground/85 [&>svg]:h-full [&>svg]:w-full"
                                        dangerouslySetInnerHTML={{ __html: icon }}
                                      />
                                    )}
                                    <span>{skill}</span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>

                          {/* Quieter supporting tools strip */}
                          {lane.supporting.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 border-t border-foreground/8 pt-3">
                              <span className="mr-1 font-mono text-xs text-foreground-subtle">
                                Also:
                              </span>
                              {lane.supporting.map((skill) => {
                                const icon = skillIcons[skill];
                                const isSelected = selectedSkill === skill;
                                return (
                                  <button
                                    key={skill}
                                    type="button"
                                    data-skill={skill}
                                    onClick={() =>
                                      setSelectedSkill((current) =>
                                        current === skill ? null : skill,
                                      )
                                    }
                                    aria-pressed={isSelected}
                                    className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none sm:min-h-8 [@media(pointer:coarse)]:min-h-11 ${
                                      isSelected
                                        ? "border-accent bg-accent-surface text-foreground"
                                        : "border-foreground/10 bg-background-deep/65 text-foreground-muted hover:border-foreground/24 hover:text-foreground"
                                    }`}
                                  >
                                    {icon && (
                                      <span
                                        aria-hidden
                                        className="h-3.5 w-3.5 shrink-0 text-foreground/75 [&>svg]:h-full [&>svg]:w-full"
                                        dangerouslySetInnerHTML={{ __html: icon }}
                                      />
                                    )}
                                    <span>{skill}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Adjacent applied proof note (directly inside the lane, never 300px away) */}
                          {activeInLane && skillDescriptions[activeInLane] && (
                            <p
                              key={activeInLane}
                              className="skill-note-enter border-t border-accent/25 pt-3 text-pretty text-sm leading-relaxed text-foreground-muted"
                            >
                              <span className="font-semibold text-accent-strong">
                                {activeInLane}
                              </span>
                              {" — "}
                              {skillDescriptions[activeInLane]}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </ScrollRevealItem>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Closing Contact & Legal Footer */}
      <footer className="border-t border-foreground/12 bg-background">
        <div className="mx-auto max-w-5xl px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-14 min-[380px]:px-5 sm:px-8 sm:pb-12 sm:pt-20">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.15fr_0.85fr] md:items-start md:gap-12">
            {/* Left: Closing headline + direct email action */}
            <div className="flex max-w-md flex-col gap-3.5">
              <h2 className="font-heading text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
                Let&apos;s work together
              </h2>
              <p className="text-pretty text-sm leading-relaxed text-foreground-muted sm:text-[0.95rem]">
                Open to backend engineering, game development, and narrative writing
                collaborations.
              </p>
              {emailLink && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={emailLink.href}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-background transition-[opacity,transform] duration-150 hover:opacity-92 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none"
                  >
                    <MailIcon className="h-4 w-4" />
                    <span>Send an email</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-foreground/15 bg-panel px-4 py-2 font-mono text-xs font-medium text-foreground-muted transition-[color,border-color,transform] duration-150 hover:border-accent hover:text-accent active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none"
                  >
                    {copiedEmail ? (
                      <>
                        <CheckIcon className="h-3.5 w-3.5 text-accent" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3.5 w-3.5" />
                        <span>Copy email</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Right: Structured Contact directory */}
            <dl className="flex flex-col divide-y divide-foreground/10 border-y border-foreground/10 text-sm">
              {emailAddress && (
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-xs font-medium text-foreground-subtle">Email</dt>
                  <dd>
                    <a
                      href={`mailto:${emailAddress}`}
                      className="inline-flex min-h-9 items-center font-mono text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-[0.8125rem]"
                    >
                      {emailAddress}
                    </a>
                  </dd>
                </div>
              )}

              {otherLinks.map((link) => {
                const handle = link.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
                return (
                  <div key={link.href} className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="text-xs font-medium text-foreground-subtle">{link.label}</dt>
                    <dd>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group/contact inline-flex min-h-9 items-center gap-1.5 font-mono text-xs font-medium text-foreground transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-[0.8125rem]"
                      >
                        <span>{handle}</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5 text-foreground-subtle transition-[color,transform] duration-150 group-hover/contact:translate-x-0.5 group-hover/contact:-translate-y-0.5 group-hover/contact:text-accent motion-reduce:transform-none" />
                      </a>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* Bottom copyright & back-to-top bar */}
          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-foreground/10 pt-6 text-xs text-foreground-subtle sm:flex-row sm:items-center">
            <p>&copy; 2026 {profile.name}. All rights reserved.</p>
            <button
              type="button"
              onClick={() => handleSelectSection("about")}
              className="group/top inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-mono text-xs text-foreground-subtle transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-9"
            >
              <span>Back to top</span>
              <ChevronDownIcon className="h-3.5 w-3.5 rotate-180 text-accent transition-transform duration-150 group-hover/top:-translate-y-0.5 motion-reduce:transform-none" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
