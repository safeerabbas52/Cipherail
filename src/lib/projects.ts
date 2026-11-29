import details from "@/data/project-details.json";
import { PROJECT_IDEAS } from "@/data/projects";
import type { Project } from "@/lib/types";

/**
 * Fallback catalogue used when Firestore has no projects yet (offline, first
 * run, or rules not deployed). Admin edits in Firestore always take priority.
 */
export const STATIC_PROJECTS: Project[] = PROJECT_IDEAS.map((project, index) => ({
  id: project.slug,
  title: project.title,
  difficulty: project.difficulty,
  description: project.description,
  tags: project.tags,
  content: (details as Record<string, string>)[project.slug] ?? "",
  resources: [],
  published: true,
  order: index,
}));

/** Published projects, live data first, static catalogue as a fallback. */
export function visibleProjects(live: Project[]): Project[] {
  const list = live.length ? live : STATIC_PROJECTS;
  return [...list]
    .filter((project) => project.published !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.title.localeCompare(b.title));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}
