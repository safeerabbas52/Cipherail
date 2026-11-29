"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useMemo } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useData } from "@/components/providers/DataProvider";
import { setNodeStatus } from "@/lib/firestore";
import type { CareerRole, NodeStatus, RoadmapNode } from "@/lib/types";
import { PhaseNodeCard, type PhaseNodeData } from "./PhaseNodeCard";
import { RoadmapNodeCard, type RoadmapNodeData } from "./RoadmapNodeCard";
import { SeedCurriculumButton } from "./SeedCurriculumButton";

const nodeTypes: NodeTypes = { roadmap: RoadmapNodeCard, phase: PhaseNodeCard };

/* Left-to-right tree geometry (root → phases → topics). */
const ROOT_X = 40;
const PHASE_X = 340;
const TOPIC_X = 620;
const COL_WIDTH = 236;
const ROW_HEIGHT = 74;
const ROWS_PER_COLUMN = 12;
const PHASE_GAP = 90;

interface Layout {
  topics: Map<string, { x: number; y: number }>;
  phases: Map<string, { x: number; y: number }>;
  root: { x: number; y: number };
  height: number;
}

/**
 * Builds the classic tree layout: one root on the left, every phase in the
 * next column, and each phase's topics fanned out to its right in columns of
 * at most ROWS_PER_COLUMN nodes.
 */
function buildTree(
  phases: Array<{ id: string; title: string; order: number }>,
  items: RoadmapNode[]
): Layout {
  const byPhase = new Map<string, RoadmapNode[]>();
  for (const node of items) {
    const list = byPhase.get(node.phaseId) ?? [];
    list.push(node);
    byPhase.set(node.phaseId, list);
  }

  const orderedPhases = [...phases].sort((a, b) => a.order - b.order);
  const known = new Set(orderedPhases.map((p) => p.id));
  const orphanGroups = [...byPhase.keys()].filter((id) => !known.has(id));

  const groups = [
    ...orderedPhases.map((p) => ({ id: p.id, title: p.title, nodes: byPhase.get(p.id) ?? [] })),
    ...orphanGroups.map((id) => ({ id, title: "Other topics", nodes: byPhase.get(id) ?? [] })),
  ].filter((g) => g.nodes.length > 0);

  const topicPositions = new Map<string, { x: number; y: number }>();
  const phasePositions = new Map<string, { x: number; y: number }>();

  let y = 0;
  for (const group of groups) {
    const topics = [...group.nodes].sort(
      (a, b) => a.order - b.order || a.title.localeCompare(b.title)
    );
    const columns = Math.max(1, Math.ceil(topics.length / ROWS_PER_COLUMN));
    const rows = Math.min(topics.length, ROWS_PER_COLUMN);
    const blockHeight = rows * ROW_HEIGHT;

    phasePositions.set(group.id, {
      x: PHASE_X,
      y: y + blockHeight / 2 - 40,
    });

    topics.forEach((topic, index) => {
      const column = Math.floor(index / ROWS_PER_COLUMN);
      const row = index % ROWS_PER_COLUMN;
      topicPositions.set(topic.id, {
        x: TOPIC_X + column * COL_WIDTH,
        y: y + row * ROW_HEIGHT,
      });
    });

    y += blockHeight + PHASE_GAP;
  }

  const height = Math.max(y - PHASE_GAP, ROW_HEIGHT);
  return {
    topics: topicPositions,
    phases: phasePositions,
    root: { x: ROOT_X, y: height / 2 - 40 },
    height,
  };
}

export function RoadmapCanvas() {
  const {
    nodes: curriculumNodes,
    phases: curriculumPhases,
    progress,
    roleFilter,
    goal,
    openNode,
  } = useData();
  const { user, isAdmin } = useAuth();
  const { requireAuth } = useData();

  const changeStatus = useCallback(
    async (id: string, next: NodeStatus) => {
      if (!requireAuth("Sign in to save your progress.")) return;
      const current = progress[id];
      const delta = next === "done" && current !== "done" ? 25 : current === "done" && next !== "done" ? -25 : 0;
      await setNodeStatus(user!.uid, id, next, delta).catch(console.error);
    },
    [progress, requireAuth, user]
  );

  const layout = useMemo(
    () => buildTree(curriculumPhases, curriculumNodes),
    [curriculumPhases, curriculumNodes]
  );

  const nodes = useMemo<Node[]>(() => {
    if (curriculumNodes.length === 0) return [];

    const tree: Node[] = [
      {
        id: "__root",
        type: "phase",
        position: layout.root,
        data: {
          title: "Cyber Security",
          subtitle: `${curriculumNodes.length} topics`,
          root: true,
        } satisfies PhaseNodeData,
        draggable: false,
        selectable: false,
      },
    ];

    for (const phase of curriculumPhases) {
      const position = layout.phases.get(phase.id);
      if (!position) continue;
      tree.push({
        id: `__phase_${phase.id}`,
        type: "phase",
        position,
        data: {
          title: phase.title,
          subtitle: `${curriculumNodes.filter((n) => n.phaseId === phase.id).length} topics`,
          color: phase.color,
        } satisfies PhaseNodeData,
        draggable: false,
        selectable: false,
      });
    }

    for (const n of curriculumNodes) {
      const matchesRole = roleFilter === "all" || n.roles.includes(roleFilter);
      const hasGoal = Boolean(goal && goal !== "generalist");
      const recommended = hasGoal ? n.roles.includes(goal as CareerRole) : true;
      const dimmed = !matchesRole || (hasGoal && n.tier === "optional" && !recommended);
      const highlighted = matchesRole && recommended && (roleFilter !== "all" || (hasGoal && n.tier === "core"));
      tree.push({
        id: n.id,
        type: "roadmap",
        position: layout.topics.get(n.id) ?? n.position,
        data: {
          roadmapNode: n,
          status: progress[n.id] ?? "pending",
          highlighted,
          dimmed,
          compact: true,
          isAdmin,
          onOpen: openNode,
          onStatus: changeStatus,
        } satisfies RoadmapNodeData,
        draggable: false,
      });
    }

    return tree;
  }, [curriculumNodes, curriculumPhases, layout, progress, roleFilter, goal, openNode, changeStatus, isAdmin]);

  const edges = useMemo<Edge[]>(() => {
    const trunkStyle = { stroke: "#64748b", strokeWidth: 2, opacity: 0.8 };
    const branchStyle = { stroke: "#64748b", strokeWidth: 1, opacity: 0.3 };
    const list: Edge[] = [];

    for (const phase of curriculumPhases) {
      if (!layout.phases.has(phase.id)) continue;
      list.push({
        id: `__root-${phase.id}`,
        source: "__root",
        target: `__phase_${phase.id}`,
        type: "straight",
        style: trunkStyle,
      });
      const topics = curriculumNodes
        .filter((node) => node.phaseId === phase.id)
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
      // Only the first column gets connectors; later columns sit next to the
      // phase block, so long crossing lines would just add noise.
      topics.slice(0, ROWS_PER_COLUMN).forEach((node) => {
        list.push({
          id: `__phase-${node.id}`,
          source: `__phase_${phase.id}`,
          target: node.id,
          type: "straight",
          style: branchStyle,
        });
      });
    }

    return list;
  }, [curriculumNodes, curriculumPhases, layout]);

  if (curriculumNodes.length === 0) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-400 dark:border-slate-700">
        <p>No roadmap data yet.</p>
        <p className="mt-1 text-xs">Load the official roadmap.sh/cyber-security curriculum (338 topics).</p>
        <SeedCurriculumButton />
      </div>
    );
  }

  return (
    <div className="h-[75vh] min-h-[560px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] dark:border-slate-800 dark:bg-[#090D16]">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onInit={(instance) =>
          instance.setViewport({
            x: 24,
            y: 300 - layout.root.y * 0.6,
            zoom: 0.6,
          })
        }
        minZoom={0.04}
        maxZoom={1.6}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        onlyRenderVisibleElements
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="#94a3b8" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          style={{
            background: "rgba(15,23,42,0.9)",
            border: "1px solid rgba(148,163,184,0.25)",
            borderRadius: 12,
          }}
          nodeColor={(n) => {
            if (n.type === "phase") return "#3b82f6";
            const d = n.data as RoadmapNodeData;
            if (d.status === "done") return "#34d399";
            return d.roadmapNode.tier === "core" ? "#FACC15" : "#64748b";
          }}
          maskColor="rgba(2,6,23,0.55)"
        />
      </ReactFlow>
    </div>
  );
}
