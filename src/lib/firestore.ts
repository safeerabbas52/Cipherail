"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
} from "firebase/firestore";
import type { User as FirebaseUser } from "firebase/auth";
import { db } from "./firebase/client";
import type {
  ActivityDay,
  AiConfig,
  Announcement,
  Briefing,
  BrokenLinkReport,
  Cheatsheet,
  CtfChallenge,
  NodeStatus,
  Project,
  RoadmapEdge,
  RoadmapNode,
  RoadmapPhase,
  SiteSettings,
  SolvedChallenge,
  TopicProgress,
  UserNote,
  UserProfile,
} from "./types";
import { rankForPoints, todayKey, uid } from "./utils";

/* -------------------------------------------------------------------------- */
/* Generic helpers                                                            */
/* -------------------------------------------------------------------------- */

function fromDoc<T>(snapshot: { data(): DocumentData | undefined; id: string }): T {
  return { ...(snapshot.data() ?? {}), id: snapshot.id } as T;
}

function subscribeCollection<T>(
  path: string,
  callback: (items: T[]) => void,
  constraints: QueryConstraint[] = []
): Unsubscribe {
  return onSnapshot(
    query(collection(db, path), ...constraints),
    (snap) => callback(snap.docs.map((d) => fromDoc<T>(d))),
    (error) => {
      console.error(`[firestore] subscription error on ${path}`, error);
      callback([]);
    }
  );
}

export async function listCollection<T>(
  path: string,
  constraints: QueryConstraint[] = []
): Promise<T[]> {
  const snap = await getDocs(query(collection(db, path), ...constraints));
  return snap.docs.map((d) => fromDoc<T>(d));
}

/* -------------------------------------------------------------------------- */
/* User profile                                                               */
/* -------------------------------------------------------------------------- */

export function defaultProfile(user: FirebaseUser): UserProfile {
  const now = new Date().toISOString();
  return {
    uid: user.uid,
    email: user.email ?? "",
    displayName: user.displayName ?? user.email?.split("@")[0] ?? "Anonymous",
    photoURL: user.photoURL,
    role: "user",
    createdAt: now,
    lastActiveAt: now,
    streak: 0,
    longestStreak: 0,
    lastStudyDate: null,
    rank: "Script Kiddie",
    badges: [],
    totalPoints: 0,
    onboarding: { completed: false, background: null, goal: null },
    aiUsage: { date: todayKey(), messages: 0, quizzes: 0 },
  };
}

export async function ensureUserProfile(user: FirebaseUser): Promise<UserProfile> {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const profile = defaultProfile(user);
    await setDoc(ref, profile);
    return profile;
  }
  return snap.data() as UserProfile;
}

export function subscribeProfile(
  uid: string,
  callback: (profile: UserProfile | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, "users", uid), (snap) => {
    callback(snap.exists() ? (snap.data() as UserProfile) : null);
  });
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<UserProfile>
): Promise<void> {
  await updateDoc(doc(db, "users", uid), patch);
}

export async function touchLastActive(uid: string): Promise<void> {
  await updateDoc(doc(db, "users", uid), {
    lastActiveAt: new Date().toISOString(),
  }).catch(() => undefined);
}

/* -------------------------------------------------------------------------- */
/* Personal progress, notes, activity, solved challenges                      */
/* -------------------------------------------------------------------------- */

export function subscribeProgress(
  uid: string,
  callback: (items: TopicProgress[]) => void
): Unsubscribe {
  return subscribeCollection<TopicProgress>(`users/${uid}/progress`, callback);
}

export async function setNodeStatus(
  uid: string,
  topicId: string,
  status: NodeStatus,
  pointsDelta: number
): Promise<void> {
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid, "progress", topicId), {
    id: topicId,
    status,
    updatedAt: now,
  });

  const profileSnap = await getDoc(doc(db, "users", uid));
  const profile = profileSnap.data() as UserProfile | undefined;
  if (profile) {
    const today = todayKey();
    const prevTotal = profile.totalPoints ?? 0;
    const totalPoints = Math.max(0, prevTotal + pointsDelta);
    const last = profile.lastStudyDate;
    let streak = profile.streak ?? 0;
    if (last !== today) {
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      streak = last === yesterday.toISOString().slice(0, 10) ? streak + 1 : 1;
    }

    batch.update(doc(db, "users", uid), {
      totalPoints,
      rank: rankForPoints(totalPoints),
      streak,
      longestStreak: Math.max(profile.longestStreak ?? 0, streak),
      lastStudyDate: today,
    });
    batch.set(
      doc(db, "users", uid, "activity", today),
      {
        id: today,
        topicsDone: status === "done" ? 1 : 0,
        quizzesTaken: 0,
        challengesSolved: 0,
        points: pointsDelta,
      },
      { merge: true }
    );
  }
  await batch.commit();
}

export function subscribeNotes(
  uid: string,
  callback: (items: UserNote[]) => void
): Unsubscribe {
  return subscribeCollection<UserNote>(`users/${uid}/notes`, callback);
}

export async function getNote(uid: string, topicId: string): Promise<UserNote | null> {
  const snap = await getDoc(doc(db, "users", uid, "notes", topicId));
  return snap.exists() ? (snap.data() as UserNote) : null;
}

export async function saveNote(
  uid: string,
  topicId: string,
  content: string
): Promise<void> {
  await setDoc(
    doc(db, "users", uid, "notes", topicId),
    { id: topicId, content, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export function subscribeActivity(
  uid: string,
  callback: (items: ActivityDay[]) => void
): Unsubscribe {
  return subscribeCollection<ActivityDay>(`users/${uid}/activity`, callback);
}

export function subscribeSolvedChallenges(
  uid: string,
  callback: (items: SolvedChallenge[]) => void
): Unsubscribe {
  return subscribeCollection<SolvedChallenge>(`users/${uid}/solvedChallenges`, callback);
}

export async function recordQuizTaken(uid: string): Promise<void> {
  const today = todayKey();
  const batch = writeBatch(db);
  batch.set(
    doc(db, "users", uid, "activity", today),
    {
      id: today,
      topicsDone: 0,
      quizzesTaken: 1,
      challengesSolved: 0,
      points: 10,
    },
    { merge: true }
  );
  const profileSnap = await getDoc(doc(db, "users", uid));
  const profile = profileSnap.data() as UserProfile | undefined;
  if (profile) {
    const totalPoints = (profile.totalPoints ?? 0) + 10;
    batch.update(doc(db, "users", uid), {
      totalPoints,
      rank: rankForPoints(totalPoints),
      badges: profile.badges?.includes("quiz-master")
        ? profile.badges
        : [...(profile.badges ?? []), ...(totalPoints >= 100 ? ["quiz-master"] : [])],
    });
  }
  await batch.commit();
}

export async function recordSolvedChallenge(
  uid: string,
  challengeId: string,
  points: number
): Promise<void> {
  const today = todayKey();
  const batch = writeBatch(db);
  batch.set(doc(db, "users", uid, "solvedChallenges", challengeId), {
    id: challengeId,
    points,
    solvedAt: new Date().toISOString(),
  });
  batch.set(
    doc(db, "users", uid, "activity", today),
    {
      id: today,
      topicsDone: 0,
      quizzesTaken: 0,
      challengesSolved: 1,
      points,
    },
    { merge: true }
  );
  const profileSnap = await getDoc(doc(db, "users", uid));
  const profile = profileSnap.data() as UserProfile | undefined;
  if (profile) {
    const totalPoints = (profile.totalPoints ?? 0) + points;
    const badges = new Set(profile.badges ?? []);
    badges.add("flag-hunter");
    batch.update(doc(db, "users", uid), {
      totalPoints,
      rank: rankForPoints(totalPoints),
      badges: [...badges],
    });
  }
  await batch.commit();
}

/* -------------------------------------------------------------------------- */
/* Curriculum (real-time)                                                     */
/* -------------------------------------------------------------------------- */

export function subscribePhases(cb: (items: RoadmapPhase[]) => void): Unsubscribe {
  return subscribeCollection<RoadmapPhase>("phases", cb, [orderBy("order")]);
}
export function subscribeNodes(cb: (items: RoadmapNode[]) => void): Unsubscribe {
  return subscribeCollection<RoadmapNode>("roadmapNodes", cb, [orderBy("phaseId")]);
}
export function subscribeEdges(cb: (items: RoadmapEdge[]) => void): Unsubscribe {
  return subscribeCollection<RoadmapEdge>("roadmapEdges", cb);
}
export function subscribeChallenges(cb: (items: CtfChallenge[]) => void): Unsubscribe {
  return subscribeCollection<CtfChallenge>("challenges", cb, [orderBy("order")]);
}
export function subscribeCheatsheets(cb: (items: Cheatsheet[]) => void): Unsubscribe {
  return subscribeCollection<Cheatsheet>("cheatsheets", cb, [orderBy("order")]);
}
export function subscribeProjects(cb: (items: Project[]) => void): Unsubscribe {
  return subscribeCollection<Project>("projects", cb, [orderBy("order")]);
}
export function subscribeBriefings(cb: (items: Briefing[]) => void): Unsubscribe {
  return subscribeCollection<Briefing>("briefings", cb, [orderBy("date", "desc")]);
}
export function subscribeReports(cb: (items: BrokenLinkReport[]) => void): Unsubscribe {
  return subscribeCollection<BrokenLinkReport>("reports", cb, [orderBy("createdAt", "desc")]);
}
export function subscribeAnnouncements(cb: (items: Announcement[]) => void): Unsubscribe {
  return subscribeCollection<Announcement>("announcements", cb, [orderBy("createdAt", "desc")]);
}

export async function getAiConfig(): Promise<AiConfig> {
  const snap = await getDoc(doc(db, "aiConfig", "singleton"));
  if (snap.exists()) return snap.data() as AiConfig;
  const fallback: AiConfig = {
    id: "singleton",
    systemInstruction:
      "You are Rail AI, a specialized Cyber Security & Ethical Hacking Tutor. Answer any legitimate question related to cybersecurity, ethical hacking, penetration testing, network defense, cryptography, digital forensics, malware analysis, security tools, or cybersecurity certifications. If a question is unrelated, politely refuse and redirect to security topics. Provide educational, defensive, authorized lab-based explanations only.",
    suggestedPrompts: [
      "Explain the OSI model with real-world examples",
      "How does SQL injection work and how do I prevent it?",
      "What is the incident response lifecycle?",
      "Compare symmetric and asymmetric encryption",
    ],
    dailyMessageLimit: 30,
    dailyQuizLimit: 10,
    model: "gemini-2.5-flash",
  };
  // Do not persist from the client: only admins may write this document.
  return fallback;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const snap = await getDoc(doc(db, "settings", "singleton"));
  if (snap.exists()) return snap.data() as SiteSettings;
  const fallback: SiteSettings = {
    id: "singleton",
    maintenanceMode: false,
    headerText: "Your journey to becoming a cybersecurity expert starts here.",
    headerBadge: "2026 Edition",
    communityLinks: [
      { id: uid("link"), type: "article", title: "OWASP", url: "https://owasp.org/" },
      { id: uid("link"), type: "article", title: "Reddit /r/netsec", url: "https://reddit.com/r/netsec" },
    ],
  };
  // Do not persist from the client: only admins may write this document.
  return fallback;
}

/* -------------------------------------------------------------------------- */
/* User-submitted reports                                                     */
/* -------------------------------------------------------------------------- */

export async function submitBrokenLinkReport(
  report: Omit<BrokenLinkReport, "id" | "status" | "createdAt">
): Promise<void> {
  const id = uid("report");
  await setDoc(doc(db, "reports", id), {
    ...report,
    id,
    status: "open",
    createdAt: new Date().toISOString(),
  });
}

/* -------------------------------------------------------------------------- */
/* Generic admin CRUD                                                         */
/* -------------------------------------------------------------------------- */

export async function upsertDoc<T extends { id: string }>(
  path: string,
  value: T
): Promise<void> {
  await setDoc(doc(db, path, value.id), { ...value, updatedAt: new Date().toISOString() });
}

export async function removeDoc(path: string, id: string): Promise<void> {
  await deleteDoc(doc(db, path, id));
}

export async function setDocField(
  path: string,
  id: string,
  field: string,
  value: unknown
): Promise<void> {
  await updateDoc(doc(db, path, id), { [field]: value });
}

export async function reorderDocs(
  path: string,
  orderedIds: string[]
): Promise<void> {
  const batch = writeBatch(db);
  orderedIds.forEach((id, order) => {
    batch.update(doc(db, path, id), { order });
  });
  await batch.commit();
}

/** Save a challenge, keeping its verification flag in an admin-only collection. */
export async function saveChallenge(challenge: CtfChallenge): Promise<void> {
  const { flag, ...publicChallenge } = challenge;
  await setDoc(doc(db, "challenges", challenge.id), {
    ...publicChallenge,
    updatedAt: new Date().toISOString(),
  });
  if (flag !== undefined) {
    await setDoc(doc(db, "challengeFlags", challenge.id), {
      id: challenge.id,
      flag,
    });
  }
}

export async function saveProject(project: Project): Promise<void> {
  await upsertDoc("projects", project);
}

export async function getChallengeFlags(): Promise<Record<string, string>> {
  const snaps = await getDocs(collection(db, "challengeFlags"));
  const result: Record<string, string> = {};
  snaps.docs.forEach((d) => {
    result[d.id] = (d.data() as { flag?: string }).flag ?? "";
  });
  return result;
}

export async function seedDatabase(): Promise<{
  nodes: number;
  edges: number;
  phases: number;
  cheatsheets: number;
  challenges: number;
  briefings: number;
}> {
  const {
    buildSeedPhases,
    buildSeedNodes,
    buildSeedEdges,
    buildSeedCheatsheets,
    buildSeedChallenges,
    buildSeedFlags,
    buildSeedBriefings,
  } = await import("./seed");
  const phases = buildSeedPhases();
  const nodes = buildSeedNodes();
  const edges = buildSeedEdges();
  const cheatsheets = buildSeedCheatsheets();
  const challenges = buildSeedChallenges();
  const briefings = buildSeedBriefings();
  const flags = buildSeedFlags();

  const writes: Array<{ path: string; data: Record<string, unknown> }> = [
    ...phases.map((item) => ({ path: `phases/${item.id}`, data: { ...item } })),
    ...nodes.map((item) => ({ path: `roadmapNodes/${item.id}`, data: { ...item } })),
    ...edges.map((item) => ({ path: `roadmapEdges/${item.id}`, data: { ...item } })),
    ...cheatsheets.map((item) => ({ path: `cheatsheets/${item.id}`, data: { ...item } })),
    ...challenges.flatMap((item) => {
      const { flag: _flag, ...publicChallenge } = item;
      const list: Array<{ path: string; data: Record<string, unknown> }> = [
        { path: `challenges/${item.id}`, data: { ...publicChallenge } },
      ];
      if (flags[item.id]) {
        list.push({
          path: `challengeFlags/${item.id}`,
          data: { id: item.id, flag: flags[item.id] },
        });
      }
      return list;
    }),
    ...briefings.map((item) => ({ path: `briefings/${item.id}`, data: { ...item } })),
  ];

  // Firestore allows at most 500 operations per batch.
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db);
    writes.slice(i, i + 400).forEach((w) => batch.set(doc(db, w.path), w.data));
    await batch.commit();
  }
  return {
    nodes: nodes.length,
    edges: edges.length,
    phases: phases.length,
    cheatsheets: cheatsheets.length,
    challenges: challenges.length,
    briefings: briefings.length,
  };
}

export async function exportBackup(): Promise<Record<string, unknown[]>> {
  const collections = [
    "phases",
    "roadmapNodes",
    "roadmapEdges",
    "cheatsheets",
    "challenges",
    "challengeFlags",
    "briefings",
    "reports",
    "announcements",
  ];
  const result: Record<string, unknown[]> = {};
  for (const name of collections) {
    result[name] = await listCollection(name);
  }
  result.aiConfig = [await getAiConfig()];
  result.settings = [await getSiteSettings()];
  return result;
}

export async function importBackup(data: Record<string, unknown[]>): Promise<void> {
  const writes: Array<{ path: string; data: Record<string, unknown> }> = [];
  for (const [name, docs] of Object.entries(data)) {
    if (!Array.isArray(docs) || ["users", "progress"].includes(name)) continue;
    for (const item of docs) {
      const record = item as { id?: string };
      if (!record.id) continue;
      writes.push({ path: `${name}/${record.id}`, data: item as Record<string, unknown> });
    }
  }
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db);
    writes.slice(i, i + 400).forEach((w) => batch.set(doc(db, w.path), w.data));
    await batch.commit();
  }
}

export { serverTimestamp };
