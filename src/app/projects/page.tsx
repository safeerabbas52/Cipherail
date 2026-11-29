import { Suspense } from "react";
import { ProjectsPage } from "@/components/projects/ProjectsPage";

export const metadata = {
  title: "Practice Projects — CIPHERAIL",
  description: "Hands-on cybersecurity projects for DNS, SSH, backups, monitoring and hardened deployments.",
};

export default function ProjectsRoute() {
  return (
    <Suspense
      fallback={<div className="mx-auto max-w-[1600px] px-4 py-16 text-sm text-slate-500">Loading projects…</div>}
    >
      <ProjectsPage />
    </Suspense>
  );
}
