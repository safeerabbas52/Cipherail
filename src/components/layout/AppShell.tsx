"use client";

import { AlertTriangle, Megaphone, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { Navbar, Footer } from "./Navbar";
import { CommandPalette } from "./CommandPalette";
import { AuthModal } from "./AuthModal";
import { PersonalizeModal } from "./PersonalizeModal";
import dynamic from "next/dynamic";

import { cn } from "@/lib/utils";

const AITutorPanel = dynamic(() => import("@/components/ai/AITutorPanel").then((m) => m.AITutorPanel), { ssr: false });
const TopicDrawer = dynamic(() => import("@/components/roadmap/TopicDrawer").then((m) => m.TopicDrawer), { ssr: false });

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, loading, configError } = useAuth();
  const { announcements, settings, onboardingOpen, setOnboardingOpen, aiPanelOpen } = useData();
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    if (!loading && profile && !profile.onboarding?.completed) {
      const key = `cyberpath-onboarded-${profile.uid}`;
      if (!localStorage.getItem(key)) setOnboardingOpen(true);
    }
  }, [loading, profile?.uid, profile?.onboarding?.completed]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (profile?.onboarding?.completed) {
      localStorage.setItem(`cyberpath-onboarded-${profile.uid}`, "1");
    }
  }, [profile?.onboarding?.completed, profile?.uid]);

  const activeAnnouncement = announcements.find((a) => a.active && !dismissed.includes(a.id));

  return (
    <div className={cn("flex min-h-screen flex-col", aiPanelOpen && "xl:pr-[420px]")}>
      {configError && (
        <div className="bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-amber-950">
          Firebase is not configured. Copy .env.example to .env.local and add your Firebase credentials to enable sign-in and sync.
        </div>
      )}
      {settings?.maintenanceMode && (
        <div className="flex items-center justify-center gap-2 bg-red-600 px-4 py-2 text-center text-xs font-semibold text-white">
          <AlertTriangle className="h-4 w-4" /> Maintenance mode is ON — admins can still access the platform.
        </div>
      )}
      {activeAnnouncement && (
        <div className="flex items-center gap-2 bg-sky-600 px-4 py-2 text-center text-xs font-medium text-white">
          <Megaphone className="h-4 w-4 shrink-0" />
          <span className="flex-1">{activeAnnouncement.text}</span>
          <button onClick={() => setDismissed((d) => [...d, activeAnnouncement.id])} aria-label="Dismiss announcement">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />

      <CommandPalette />
      <AuthModal />
      <PersonalizeModal />
      <AITutorPanel />
      <TopicDrawer />
    </div>
  );
}
