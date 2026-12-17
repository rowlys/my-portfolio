import { MDXRemote } from "next-mdx-remote/rsc";
import { profile } from "@/content/profile";
import { experience } from "@/content/experience";
import { skillCategories, skillDescriptions } from "@/content/skills";
import { getAllProjects } from "@/lib/content";
import { readSkillIcons } from "@/lib/skillIcons";
import { MDXImage } from "@/app/(hero)/projects/_components/MDXImage";
import { SleekPortfolio } from "@/features/portfolio/SleekPortfolio";

export default function HomePage() {
  const projects = getAllProjects();
  const skillIcons = readSkillIcons();
  const renderedContent = Object.fromEntries(
    projects.map((project) => [
      project.slug,
      <MDXRemote key={project.slug} source={project.content} components={{ img: MDXImage }} />,
    ]),
  );

  return (
    <SleekPortfolio
      profile={profile}
      experience={experience}
      projects={projects}
      renderedContent={renderedContent}
      skillCategories={skillCategories}
      skillIcons={skillIcons}
      skillDescriptions={skillDescriptions}
    />
  );
}
