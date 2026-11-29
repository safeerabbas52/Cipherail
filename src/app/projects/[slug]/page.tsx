import { PROJECT_IDEAS } from "@/data/projects";
import { ProjectDetail } from "@/components/projects/ProjectDetail";

export function generateStaticParams() {
  return PROJECT_IDEAS.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = PROJECT_IDEAS.find((p) => p.slug === slug);
  return {
    title: project ? `${project.title} — CIPHERAIL Projects` : "Project — CIPHERAIL",
    description: project?.description,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProjectDetail slug={slug} />;
}
