import { SkillCategory } from "@/lib/types";

export const skillCategories: SkillCategory[] = [
  {
    id: "programming-languages",
    label: "Programming Languages",
    skills: ["TypeScript", "Python", "C#", "C++", "JavaScript", "SQL", "HTML", "CSS", "Go"],
  },
  {
    id: "frameworks-engines",
    label: "Frameworks & Engines",
    skills: ["Next.js", "React", "Unity", "Godot", "Node.js", "Express.js", "FastAPI", "Gin"],
  },
  {
    id: "infrastructure-tools",
    label: "Infrastructure & Tools",
    skills: ["PostgreSQL", "MongoDB", "Supabase", "Cloudflare R2", "Docker"],
  },
  {
    id: "misc",
    label: "Other Skills",
    skills: ["English", "Scientific Writing", "Creative Writing", "Problem Solving", "System Analysis"],
  },
];

export const skillDescriptions: Record<string, string> = {
  // Programming Languages
  TypeScript: "Primary language for typed web interfaces, full-stack apps, and this portfolio.",
  Python: "Powers my VARStego & BASMEDSECURE steganography research and FastAPI services.",
  "C#": "Gameplay loops, AI rivals, and scoring systems in Unity builds like Deucery and X-XIV.",
  "C++": "Systems coursework, data structures, and performance-sensitive logic.",
  JavaScript: "Full-stack web interfaces and Node.js backend tooling.",
  SQL: "Relational schema design and querying for logistics tracking and backend APIs.",
  HTML: "Semantic document structure and accessible web UI foundations.",
  CSS: "Responsive layouts, semantic theme tokens, and reduced-motion animations.",
  Go: "Concurrent backend APIs and services, including the Panjang Umur backend.",

  // Frameworks & Engines
  "Next.js": "App Router web applications and static editorial sites, including itsrowly.com.",
  React: "Interactive component systems, state-driven UI, and Three.js-paired interfaces.",
  Unity: "Built Deucery (2026 Unity Game Jam) and the X-XIV mathematical roguelike.",
  Godot: "Lightweight 2D/3D game prototypes and rapid gameplay experiments.",
  "Node.js": "Server runtime powering Express backends and full-stack web services.",
  "Express.js": "REST API and document-signing workflow backend for Diner.",
  FastAPI: "Typed Python REST APIs and RAG citation retrieval endpoints.",
  Gin: "HTTP routing, auth, and economy APIs powering the Panjang Umur social app.",

  // Infrastructure & Tools
  PostgreSQL: "Relational storage for structured backend systems and tracking data.",
  MongoDB: "Document persistence and signing state management in Diner.",
  Supabase: "Managed Postgres, authentication, and storage for rapid product shipping.",
  "Cloudflare R2": "S3-compatible object storage for project media and uploaded assets.",
  Docker: "Reproducible container builds for backend services and local deployment.",

  // Other Skills
  English: "Technical documentation, peer-reviewed publishing, and international collaboration.",
  "Scientific Writing": "Co-authored published steganography research papers (VARStego & BASMEDSECURE).",
  "Creative Writing": "Narrative design, dialogue, and worldbuilding for games and interactive fiction.",
  "Problem Solving": "Turning ambiguous technical and game-design constraints into shippable builds.",
  "System Analysis": "Mapping logistics, research, and gameplay requirements into clean architectures.",
};
