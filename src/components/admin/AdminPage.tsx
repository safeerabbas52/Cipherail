"use client";

import { AlertTriangle, LayoutGrid, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { OverviewManager } from "./OverviewManager";
import { RoadmapManager } from "./RoadmapManager";
import { StudyGuideEditor } from "./StudyGuideEditor";
import { ChallengeManager } from "./ChallengeManager";
import { ContentManager } from "./ContentManager";
import { ProjectsManager } from "./ProjectsManager";
import { ReportsManager } from "./ReportsManager";
import { SettingsManager } from "./SettingsManager";
import { UsersManager } from "./UsersManager";
import { AiConfigManager } from "./AiConfigManager";
import { BackupManager } from "./BackupManager";
import { cn } from "@/lib/utils";

type Tab =
  | "overview"
  | "nodes"
  | "guides"
  | "challenges"
  | "content"
  | "projects"
  | "reports"
  | "settings"
  | "users"
  | "ai"
  | "backup";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "nodes", label: "Roadmap & Nodes" },
  { id: "guides", label: "Study Guides" },
  { id: "challenges", label: "CTF Challenges" },
  { id: "content", label: "Cheatsheets & Briefings" },
  { id: "projects", label: "Practice Projects" },
  { id: "reports", label: "Broken Links" },
  { id: "settings", label: "Site Settings" },
  { id: "users", label: "Users & Roles" },
  { id: "ai", label: "AI Controls" },
  { id: "backup", label: "Backup & Restore" },
];

export function AdminPage() {
  const { loading, isAdmin, profile, configError } = useAuth();
  const { nodes, challenges, cheatsheets, reports } = useData();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>("overview");
  const [editId, setEditId] = useState<string | null>(null);

  useEffect(() => {
    const requested = params.get("tab") as Tab | null;
    if (requested && tabs.some((t) => t.id === requested)) setTab(requested);
    const edit = params.get("edit");
    if (edit) {
      setEditId(edit);
      setTab("guides");
    }
  }, [params]);

  const selectTab = (next: Tab) => {
    setTab(next);
    setEditId(null);
    router.replace(`/admin?tab=${next}`, { scroll: false });
  };

  if (loading) {
    return <div className="flex h-[70vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sky-500" /></div>;
  }

  if (configError) {
    return (
      <div className="mx-auto max-w-xl p-10">
        <div className="panel p-6 text-center">
          <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-amber-500" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Firebase is not configured</h1>
          <p className="mt-2 text-sm text-slate-500">Add your Firebase credentials to .env.local to use the admin center.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl p-6 pt-16">
        <div className="panel p-8 text-center">
          <ShieldCheck className="mx-auto mb-4 h-10 w-10 text-slate-300 dark:text-slate-600" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Administrator access required</h1>
          <p className="mt-2 text-sm text-slate-500">
            {profile
              ? `You are signed in as ${profile.email} with role "${profile.role}". Ask an existing admin to promote you, or set your role to "admin" in Firestore → users → ${profile.uid}.`
              : "Sign in with an account that has the admin role."}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/" className="btn-outline">Back to roadmap</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300"><ShieldCheck className="h-3 w-3" /> Super Admin</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Control Center</h1>
          <p className="mt-1 text-sm text-slate-500">Manage every part of CIPHERAIL from one place.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{nodes.length} nodes</span>
          <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{challenges.length} challenges</span>
          <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{cheatsheets.length} cheatsheets</span>
          <span className="chip bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-300">{reports.filter((r) => r.status === "open").length} open reports</span>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <nav className="flex shrink-0 gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/60 bg-white/50 p-2 backdrop-blur-xl dark:border-white/[0.06] dark:bg-white/[0.03] lg:w-64 lg:flex-col lg:overflow-visible">
          {tabs.map((t, index) => (
            <button
              key={t.id}
              onClick={() => selectTab(t.id)}
              className={cn(
                "tab-pill w-full justify-start",
                tab === t.id && "tab-pill-active"
              )}
            >
              <span className="text-[11px] font-bold tabular-nums opacity-60">{index + 1}.</span>
              {t.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0 flex-1">
          {tab === "overview" && <OverviewManager onNavigate={selectTab} />}
          {tab === "nodes" && <RoadmapManager onEditGuide={(id) => { setEditId(id); setTab("guides"); }} />}
          {tab === "guides" && <StudyGuideEditor initialEditId={editId} />}
          {tab === "challenges" && <ChallengeManager />}
          {tab === "content" && <ContentManager />}
          {tab === "projects" && <ProjectsManager />}
          {tab === "reports" && <ReportsManager />}
          {tab === "settings" && <SettingsManager />}
          {tab === "users" && <UsersManager />}
          {tab === "ai" && <AiConfigManager />}
          {tab === "backup" && <BackupManager />}
        </div>
      </div>

      <div className="mt-10 flex items-center gap-2 text-[11px] text-slate-400">
        <LayoutGrid className="h-3.5 w-3.5" /> All changes are written directly to Cloud Firestore and apply instantly.
      </div>
    </div>
  );
}
