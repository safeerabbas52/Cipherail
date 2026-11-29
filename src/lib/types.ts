/**
 * Shared domain types for CyberPath.
 * All timestamps are stored as ISO-8601 strings so documents serialize cleanly
 * through API routes and JSON backup/restore.
 */

export type UserRole = "user" | "admin" | "suspended";
export type Tier = "core" | "sub" | "optional";
export type CareerRole = "red" | "blue" | "cloud" | "grc";
export type NodeStatus = "pending" | "in-progress" | "done" | "skip";
export type ResourceType = "article" | "video" | "docs" | "lab";
export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type Background = "beginner" | "it-pro";
export type Goal = "generalist" | "red" | "blue" | "cloud" | "grc";

export interface Resource {
  id: string;
  type: ResourceType;
  title: string;
  url: string;
}

export interface CommandExample {
  id?: string;
  command: string;
  description: string;
}

export interface StudyGuide {
  overview: string;
  realWorld: string;
  keyConcepts: string[];
  commands: CommandExample[];
  resources: Resource[];
}

export interface RoadmapNode {
  id: string;
  title: string;
  phaseId: string;
  tier: Tier;
  roles: CareerRole[];
  order: number;
  position: { x: number; y: number };
  /** Concise TL;DR (max ~140 chars). Optional for backward compatibility. */
  shortDescription?: string;
  /** Legacy field – may contain full description; keep for compatibility. */
  summary: string;
  /** Structured deep dive – shown in Study Guide → Overview. */
  studyGuide: StudyGuide;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoadmapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface Project {
  id: string;
  title: string;
  difficulty: Difficulty;
  description: string;
  tags: string[];
  /** Full project brief as sanitized HTML. */
  content: string;
  /** Extra reference links attached to the project. */
  resources: Resource[];
  published: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoadmapPhase {
  id: string;
  title: string;
  subtitle: string;
  order: number;
  color: string;
  icon: string;
}

export interface CheatCommand {
  id: string;
  command: string;
  description: string;
  example?: string;
}

export interface Cheatsheet {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  icon: string;
  commands: CheatCommand[];
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CtfTask {
  id: string;
  text: string;
}

export interface CtfChallenge {
  id: string;
  title: string;
  difficulty: Difficulty;
  linkedTopicId: string | null;
  /** Optional CTF domain label (Web, Networking, Forensics…). */
  domain?: string;
  scenario: string;
  tasks: CtfTask[];
  hints: string[];
  points: number;
  /** Never stored on the public challenge doc. Kept in challengeFlags/{id}. */
  flag?: string;
  published: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Briefing {
  id: string;
  title: string;
  summary: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  cve?: string;
  url?: string;
  linkedTopicId: string | null;
  date: string;
  createdAt?: string;
}

export interface BrokenLinkReport {
  id: string;
  nodeId: string;
  nodeTitle: string;
  resourceId: string;
  resourceUrl: string;
  reason: string;
  reporterUid: string;
  reporterEmail: string;
  status: "open" | "resolved";
  createdAt: string;
  resolvedAt?: string;
}

export interface Announcement {
  id: string;
  text: string;
  active: boolean;
  createdAt: string;
}

export interface AiConfig {
  id: "singleton";
  systemInstruction: string;
  suggestedPrompts: string[];
  dailyMessageLimit: number;
  dailyQuizLimit: number;
  model: string;
  updatedAt?: string;
}

export interface SiteSettings {
  id: "singleton";
  maintenanceMode: boolean;
  headerText: string;
  headerBadge: string;
  communityLinks: Resource[];
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  role: UserRole;
  createdAt: string;
  lastActiveAt: string;
  streak: number;
  longestStreak: number;
  lastStudyDate: string | null;
  rank: string;
  badges: string[];
  totalPoints: number;
  onboarding: {
    completed: boolean;
    background: Background | null;
    goal: Goal | null;
  };
  aiUsage: {
    date: string;
    messages: number;
    quizzes: number;
  };
}

export interface TopicProgress {
  id: string;
  status: NodeStatus;
  updatedAt: string;
}

export interface UserNote {
  id: string;
  content: string;
  updatedAt: string;
}

export interface ActivityDay {
  id: string; // YYYY-MM-DD
  topicsDone: number;
  quizzesTaken: number;
  challengesSolved: number;
  points: number;
}

export interface SolvedChallenge {
  id: string;
  points: number;
  solvedAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface QuizResult {
  questions: QuizQuestion[];
  generatedAt: string;
}

export interface AdminRoleTag {
  value: CareerRole;
  label: string;
}

export const ROLE_LABELS: Record<CareerRole, string> = {
  red: "Red Team",
  blue: "Blue Team",
  cloud: "Cloud Security",
  grc: "GRC",
};

export const TIER_LABELS: Record<Tier, string> = {
  core: "Core Milestone",
  sub: "Sub-topic / Tool",
  optional: "Optional / Recommended",
};

export const STATUS_LABELS: Record<NodeStatus, string> = {
  pending: "Pending",
  "in-progress": "In Progress",
  done: "Done",
  skip: "Skip",
};

export const RANKS = [
  { name: "Script Kiddie", minPoints: 0 },
  { name: "Junior Analyst", minPoints: 150 },
  { name: "Security Researcher", minPoints: 500 },
  { name: "Cyber Architect", minPoints: 1200 },
] as const;

export const BADGES = [
  { id: "network-ninja", name: "Network Ninja", description: "Completed 5 networking topics" },
  { id: "owasp-defender", name: "OWASP Defender", description: "Completed the OWASP Top 10 track" },
  { id: "flag-hunter", name: "Flag Hunter", description: "Solved your first CTF challenge" },
  { id: "streak-7", name: "Week Warrior", description: "Maintained a 7-day study streak" },
  { id: "quiz-master", name: "Quiz Master", description: "Passed 10 AI knowledge checks" },
] as const;
