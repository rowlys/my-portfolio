# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Tech recruiters & hiring managers** evaluating Basten Andika Salim for Backend and Software Engineering roles—scanning experience, stack breadth, and shipped systems quickly to decide whether to reach out.
- **Game studios & indie collaborators** evaluating Basten for Game Development and Narrative/Writing roles—looking for playable/shipped game projects, engine fluency (Unity, Godot), and creative craft.

## Product Purpose

A personal portfolio website for Basten Andika Salim ("Game Developer | Backend Engineer | Writer", Informatics student at Institut Teknologi Sepuluh Nopember) hosted at `https://itsrowly.com`. It exists to present his backend engineering work, game development projects, academic research, and writing in one scannable place, and convert evaluator interest into direct outreach via Email, LinkedIn, or GitHub.

## Positioning

A dual-mode portfolio where the **Scroll View (`/`)** is the primary product—built for fast, frictionless evaluation by recruiters and studios—while **Arcade Mode (`/arcade` and its interactive `/about`, `/skills`, `/experience`, `/projects` views)** serves as an optional bonus easter egg that demonstrates game-dev sensibility and interactive craft without obstructing core evaluation.

## Operating Context

- Visitors typically arrive from resumes, LinkedIn, GitHub, or direct links (`https://itsrowly.com`) on desktop or mobile browsers.
- Content is statically authored in the repository (`src/content/profile.ts`, `src/content/experience.ts`, `src/content/skills.ts`, and MDX files in `src/content/projects/`) with no database, user accounts, or backend API.
- Contact and follow-up happen off-site via Email (`salimbasten@gmail.com`), LinkedIn (`linkedin.com/in/basten-as`), and GitHub (`github.com/rowlys`).

## Capabilities and Constraints

- **Primary surface (`/`):** Single-page Scroll View covering Profile/About, Experience, Skills, and Projects (with expandable MDX project details and image lightbox).
- **Bonus surface (`/arcade`, `/about`, `/skills`, `/experience`, `/projects`):** Interactive 3D WebGL glasses menu and full-screen section views (including an interactive skills bookshelf, experience timeline, and project dossier).
- **Technical constraints:** Next.js App Router, React, Tailwind CSS, Framer Motion, Three.js / React Three Fiber, and MDX (`next-mdx-remote`).
- **Content integrity:** All project descriptions, dates, roles, GPA (3.9), and research publications must remain grounded in real facts in `src/content/`. No fabricated metrics, testimonials, client logos, or press quotes.
- **Open / undecided:** Voice standardization (current copy uses third-person in `profile.ts`) and whether to add a downloadable resume/CV or dedicated contact form remain open.

## Brand Commitments

- **Identity:** Basten Andika Salim (`itsrowly.com`, GitHub `rowlys`), positioned across three disciplines: Game Developer, Backend Engineer, and Writer.
- **Binding personal motifs & assets:** Preserve the signature 3D glasses motif (`public/models/glasses-optimized.glb`) and illustrated self-portrait (`public/images/about/portrait.svg`).

## Evidence on Hand

- **Profile & education:** `src/content/profile.ts` — Institut Teknologi Sepuluh Nopember, Informatics, GPA 3.9; external links to GitHub, LinkedIn, and Email.
- **Experience (4 entries):** `src/content/experience.ts` — GIGA Laboratory Assistant (ITS), NCC Laboratory Research Team Member (published VARStego & BASMEDSECURE steganography articles), Backend Engineer student consultant at PT Semen Indonesia Logistik (SILOG, vehicle tracking system), and Administrative & Accounting Bookkeeping Intern at Sentral Komputindo Mataram.
- **Projects (6 MDX write-ups):** `src/content/projects/` — `citacheck.mdx`, `deucery.mdx`, `diner.mdx`, `panjang-umur.mdx`, `varstego.mdx`, `x-xiv.mdx`.
- **Visual assets:** Project screenshots under `public/images/projects/` (CitaCheck, Deucery, Diner, X-XIV), skill icons under `public/icons/skills/`, illustrated self-portrait (`public/images/about/portrait.svg`), and 3D glasses model (`public/models/glasses-optimized.glb`).
- **Absences (do not fabricate):** No testimonials, user/download counts unless explicitly stated in MDX, press mentions, or downloadable PDF resume on hand.

## Product Principles

1. **Fast evaluation first:** Keep the Scroll View (`/`) immediate, scannable, and self-sufficient so recruiters and studios can assess fit in under a minute.
2. **Playfulness as an earned bonus:** Keep Arcade Mode (`/arcade`) delightful and discoverable as an optional easter egg without gating or slowing down core portfolio information.
3. **Bridge engineering and storytelling:** Represent backend rigor, game development, and narrative writing as complementary strengths rather than competing identities.
4. **Show real work, never filler:** Anchor every claim in actual projects, research, and assets on hand; leave gaps unstated rather than inventing proof.
