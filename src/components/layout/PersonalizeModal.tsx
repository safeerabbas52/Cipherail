"use client";

import { ArrowRight, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { Modal } from "@/components/ui/Modal";
import type { Background, Goal } from "@/lib/types";
import { ROLE_LABELS, type CareerRole } from "@/lib/types";
import { cn } from "@/lib/utils";

const backgrounds: Array<{ value: Background; label: string; description: string }> = [
  { value: "beginner", label: "Complete Beginner", description: "Start from the absolute basics" },
  { value: "it-pro", label: "IT / Networking Pro", description: "Skip the fundamentals you know" },
];

const goals: Array<{ value: Goal; label: string; description: string }> = [
  { value: "generalist", label: "Generalist", description: "A broad, balanced path" },
  { value: "red", label: "Red Team / Pentester", description: "Offensive security & ethical hacking" },
  { value: "blue", label: "Blue Team / SOC Analyst", description: "Defense, detection & response" },
  { value: "cloud", label: "Cloud Security", description: "Cloud, containers & DevSecOps" },
  { value: "grc", label: "GRC", description: "Governance, risk & compliance" },
];

export function PersonalizeModal() {
  const { onboardingOpen, setOnboardingOpen, setGoal, goal, setRoleFilter } = useData();
  const { profile, patchProfile } = useAuth();
  const [background, setBackground] = useState<Background>(
    profile?.onboarding?.background ?? "beginner"
  );
  const [selectedGoal, setSelectedGoal] = useState<Goal>(goal ?? "generalist");
  const [saving, setSaving] = useState(false);

  const apply = async () => {
    setSaving(true);
    if (profile) {
      await patchProfile({
        onboarding: { completed: true, background, goal: selectedGoal },
      });
    }
    await setGoal(selectedGoal);
    if (selectedGoal !== "generalist") setRoleFilter(selectedGoal as CareerRole);
    setSaving(false);
    setOnboardingOpen(false);
  };

  return (
    <Modal
      open={onboardingOpen}
      onClose={() => setOnboardingOpen(false)}
      title="Personalize your path"
      description="We'll highlight the nodes that matter most for your goals."
      className="max-w-2xl"
    >
      <div className="space-y-6 p-6">
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-xs text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">1</span>
            Where are you starting from?
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {backgrounds.map((b) => (
              <button
                key={b.value}
                onClick={() => setBackground(b.value)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  background === b.value
                    ? "border-sky-400 bg-sky-50 ring-2 ring-sky-400/20 dark:bg-sky-500/10"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">{b.label}</span>
                  {background === b.value && <Check className="h-4 w-4 text-sky-500" />}
                </div>
                <p className="mt-1 text-xs text-slate-500">{b.description}</p>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-xs text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">2</span>
            What is your career goal?
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {goals.map((g) => (
              <button
                key={g.value}
                onClick={() => setSelectedGoal(g.value)}
                className={cn(
                  "rounded-xl border p-4 text-left transition-all",
                  selectedGoal === g.value
                    ? "border-amber-400 bg-amber-50 ring-2 ring-amber-400/20 dark:bg-amber-400/10"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">{g.label}</span>
                  {selectedGoal === g.value && <Check className="h-4 w-4 text-amber-500" />}
                </div>
                <p className="mt-1 text-xs text-slate-500">{g.description}</p>
              </button>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
          <p className="flex items-center gap-2 text-xs text-slate-500">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Highlighted nodes are recommended; dimmed ones are optional for your path.
          </p>
          <button onClick={apply} disabled={saving} className="btn-primary shrink-0">
            {saving ? "Saving..." : "Personalize"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
}

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS) as Array<[CareerRole, string]>;
