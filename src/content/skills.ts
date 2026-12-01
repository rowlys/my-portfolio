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
    skills: ["English", "Writing", "Scientific Writing", "Problem Solving", "System Analysis"],
  },
];

export const skillDescriptions: Record<string, string> = {
  // Programming Languages
  TypeScript: "JavaScript with static typing to catch bugs before code runs.",
  Python: "General-purpose language known for readable syntax, scripting, and backend APIs.",
  "C#": "Object-oriented language commonly used for Unity games and desktop or web apps.",
  "C++": "Compiled language with direct memory control for performance-heavy software.",
  JavaScript: "The core scripting language for web browsers and Node.js servers.",
  SQL: "Query language for defining tables and working with relational databases.",
  HTML: "Markup language that defines the structure and content of web pages.",
  CSS: "Style sheet language that controls layout, typography, colors, and animations on the web.",
  Go: "Compiled language from Google built for simple syntax, concurrency, and fast services.",

  // Frameworks & Engines
  "Next.js": "React framework that adds routing, server rendering, and full-stack tooling.",
  React: "JavaScript library for building user interfaces out of reusable components.",
  Unity: "Cross-platform game engine for creating 2D and 3D games with C#.",
  Godot: "Free, open-source game engine for building 2D and 3D games.",
  "Node.js": "Runtime that lets JavaScript run on the server outside the browser.",
  "Express.js": "Minimal web framework for handling routes and middleware in Node.js.",
  FastAPI: "Python web framework for building typed REST APIs quickly.",
  Gin: "Lightweight HTTP web framework for writing Go APIs and services.",

  // Infrastructure & Tools
  PostgreSQL: "Open-source relational database known for strict SQL compliance and reliability.",
  MongoDB: "NoSQL database that stores records as flexible JSON-like documents.",
  Supabase: "Backend platform built on Postgres with authentication, storage, and APIs included.",
  "Cloudflare R2": "S3-compatible cloud object storage for hosting files and media without egress fees.",
  Docker: "Tool for packaging apps and dependencies into portable containers.",

  // Other Skills
  English: "Reading documentation, writing clearly, and collaborating in English.",
  Writing: "Developing stories, dialogue, and narrative structure for creative projects.",
  "Scientific Writing": "Writing structured research papers, technical reports, and formal documentation.",
  "Problem Solving": "Diagnosing issues and breaking complex requirements into practical steps.",
  "System Analysis": "Studying how components, data, and requirements fit together before building.",
};
