"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./AuthProvider";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import {
  subscribeActivity,
  subscribeAnnouncements,
  subscribeBriefings,
  subscribeCheatsheets,
  subscribeChallenges,
  subscribeEdges,
  subscribeNodes,
  subscribeNotes,
  subscribePhases,
  subscribeProgress,
  subscribeProjects,
  subscribeReports,
  subscribeSolvedChallenges,
} from "@/lib/firestore";
import type {
  ActivityDay,
  AiConfig,
  Announcement,
  Briefing,
  BrokenLinkReport,
  CareerRole,
  Cheatsheet,
  CtfChallenge,
  Goal,
  NodeStatus,
  RoadmapEdge,
  Project,
  RoadmapNode,
  RoadmapPhase,
  SiteSettings,
  SolvedChallenge,
  TopicProgress,
  UserNote,
} from "@/lib/types";
import { getAiConfig, getSiteSettings } from "@/lib/firestore";
import { DEFAULT_SYSTEM_INSTRUCTION } from "@/lib/gemini-shared";
import { uid } from "@/lib/utils";

type RoleFilter = CareerRole | "all";

interface DataContextValue {
  phases: RoadmapPhase[];
  nodes: RoadmapNode[];
  edges: RoadmapEdge[];
  challenges: CtfChallenge[];
  cheatsheets: Cheatsheet[];
  projects: Project[];
  briefings: Briefing[];
  reports: BrokenLinkReport[];
  announcements: Announcement[];
  aiConfig: AiConfig | null;
  settings: SiteSettings | null;
  progress: Record<string, NodeStatus>;
  notes: Record<string, UserNote>;
  activity: ActivityDay[];
  solvedChallenges: Record<string, SolvedChallenge>;
  roleFilter: RoleFilter;
  setRoleFilter: (role: RoleFilter) => void;
  goal: Goal | "generalist" | null;
  setGoal: (goal: Goal | null) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  selectedNodeId: string | null;
  openNode: (id: string) => void;
  closeNode: () => void;
  aiPanelOpen: boolean;
  setAiPanelOpen: (open: boolean) => void;
  aiContextTopic: string | null;
  askAiAboutTopic: (title: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authReason: string;
  requireAuth: (reason?: string) => boolean;
  nodeMap: Record<string, RoadmapNode>;
  progressMap: Record<string, TopicProgress>;
  refreshAi: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, profile, configError, isAdmin } = useAuth();
  const [phases, setPhases] = useState<RoadmapPhase[]>([]);
  const [nodes, setNodes] = useState<RoadmapNode[]>([]);
  const [edges, setEdges] = useState<RoadmapEdge[]>([]);
  const [challenges, setChallenges] = useState<CtfChallenge[]>([]);
  const [cheatsheets, setCheatsheets] = useState<Cheatsheet[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [briefings, setBriefings] = useState<Briefing[]>([]);
  const [reports, setReports] = useState<BrokenLinkReport[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [progressList, setProgressList] = useState<TopicProgress[]>([]);
  const [notesList, setNotesList] = useState<UserNote[]>([]);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [solvedList, setSolvedList] = useState<SolvedChallenge[]>([]);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [goal, setGoalState] = useState<Goal | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiContextTopic, setAiContextTopic] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState("Sign in to save your progress and unlock all features.");
  const [aiRefresh, setAiRefresh] = useState(0);

  const enabled = isFirebaseConfigured && !configError;

  useEffect(() => {
    if (!enabled) return;
    const unsubs = [
      subscribePhases(setPhases),
      subscribeNodes(setNodes),
      subscribeEdges(setEdges),
      subscribeChallenges(setChallenges),
      subscribeCheatsheets(setCheatsheets),
      subscribeProjects(setProjects),
      subscribeBriefings(setBriefings),
      subscribeAnnouncements(setAnnouncements),
    ];
    // Reports are admin-only in Firestore rules, so don't subscribe as a guest.
    if (isAdmin) unsubs.push(subscribeReports(setReports));
    else setReports([]);
    return () => unsubs.forEach((u) => u());
  }, [enabled, isAdmin]);

  useEffect(() => {
    if (!enabled) return;
    // aiConfig requires an authenticated reader.
    if (user) getAiConfig().then(setAiConfig).catch(console.error);
    getSiteSettings().then(setSettings).catch(console.error);
  }, [enabled, aiRefresh, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!enabled || !user) {
      setProgressList([]);
      setNotesList([]);
      setActivity([]);
      setSolvedList([]);
      return;
    }
    const unsubs = [
      subscribeProgress(user.uid, setProgressList),
      subscribeNotes(user.uid, setNotesList),
      subscribeActivity(user.uid, setActivity),
      subscribeSolvedChallenges(user.uid, setSolvedList),
    ];
    return () => unsubs.forEach((u) => u());
  }, [enabled, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (profile?.onboarding?.goal) setGoalState(profile.onboarding.goal as Goal);
  }, [profile?.onboarding?.goal]);

  const setGoal = useCallback(async (next: Goal | null) => {
    setGoalState(next);
    if (next && profile) {
      const { updateUserProfile } = await import("@/lib/firestore");
      await updateUserProfile(profile.uid, {
        onboarding: { completed: true, background: profile.onboarding.background, goal: next },
      });
    }
  }, [profile]);

  const requireAuth = useCallback((reason?: string) => {
    if (user) return true;
    setAuthReason(reason ?? "Sign in to save your progress and unlock all features.");
    setAuthModalOpen(true);
    return false;
  }, [user]);

  const openNode = useCallback((id: string) => setSelectedNodeId(id), []);
  const closeNode = useCallback(() => setSelectedNodeId(null), []);
  const askAiAboutTopic = useCallback((title: string) => {
    setAiContextTopic(title);
    setAiPanelOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (event.key === "Escape") {
        setPaletteOpen(false);
        setSelectedNodeId(null);
        setAiPanelOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const progressMap = useMemo(
    () => Object.fromEntries(progressList.map((p) => [p.id, p])),
    [progressList]
  );
  const progress = useMemo(
    () => Object.fromEntries(progressList.map((p) => [p.id, p.status])),
    [progressList]
  );
  const notes = useMemo(
    () => Object.fromEntries(notesList.map((n) => [n.id, n])),
    [notesList]
  );
  const solvedChallenges = useMemo(
    () => Object.fromEntries(solvedList.map((s) => [s.id, s])),
    [solvedList]
  );
  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const value = useMemo<DataContextValue>(
    () => ({
      phases, nodes, edges, challenges, cheatsheets, projects, briefings, reports,
      announcements, aiConfig, settings, progress, notes, activity, solvedChallenges,
      roleFilter, setRoleFilter, goal, setGoal, onboardingOpen, setOnboardingOpen,
      selectedNodeId, openNode, closeNode, aiPanelOpen, setAiPanelOpen,
      aiContextTopic, askAiAboutTopic, paletteOpen, setPaletteOpen,
      authModalOpen, setAuthModalOpen, authReason, requireAuth,
      nodeMap, progressMap, refreshAi: () => setAiRefresh((v) => v + 1),
    }),
    [
      phases, nodes, edges, challenges, cheatsheets, projects, briefings, reports, announcements,
      aiConfig, settings, progress, notes, activity, solvedChallenges, roleFilter,
      goal, setGoal, onboardingOpen, selectedNodeId, openNode, closeNode,
      aiPanelOpen, aiContextTopic, askAiAboutTopic, paletteOpen, authModalOpen,
      authReason, requireAuth, nodeMap, progressMap,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
