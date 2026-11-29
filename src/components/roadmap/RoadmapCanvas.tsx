"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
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
import { effectiveNodeRoles } from "@/lib/roadmap-roles";
import type { CareerRole, NodeStatus, RoadmapNode } from "@/lib/types";
import { PhaseNodeCard, type PhaseNodeData } from "./PhaseNodeCard";
import { RoadmapNodeCard, type RoadmapNodeData } from "./RoadmapNodeCard";
import { SeedCurriculumButton } from "./SeedCurriculumButton";

const nodeTypes: NodeTypes = { roadmap: RoadmapNodeCard, phase: PhaseNodeCard };

/* Left-to-right tree geometry (root → phases → topics). */
const ROOT_X = 40;
const PHASE_X = 340;
const TOPIC_X = 630;
const COL_WIDTH = 248;
const ROW_HEIGHT = 80;
const ROWS_PER_COLUMN = 12;
const PHASE_GAP = 96;

interface PhaseGroup {
  id: string;
  title: string;
  color?: string;
  nodes: RoadmapNode[];
}

interface Layout {
  groups: PhaseGroup[];
  topics: Map<string, { x: number; y: number }>;
  phases: Map<string, { x: number; y: number }>;
  root: { x: number; y: number };
  height: number;
}

/**
 * Builds a left-to-right tree layout: one root on the left, ordered phases in
 * the next column, and each phase's topics arranged in columns of at most
 * ROWS_PER_COLUMN nodes.
 */
function buildTree(
  phases: Array<{ id: string; title: string; order: number; color?: string }>,
  items: RoadmapNode[]
): Layout {
  const byPhase = new Map<string, RoadmapNode[]>();
  for (const node of items) {
    const list = byPhase.get(node.phaseId);
    if (list) list.push(node);
    else byPhase.set(node.phaseId, [node]);
  }

  const orderedPhases = [...phases].sort((a, b) => a.order - b.order);
  const known = new Set(orderedPhases.map((p) => p.id));
  const orphanGroups = [...byPhase.keys()].filter((id) => !known.has(id));

  const groups: PhaseGroup[] = [
    ...orderedPhases.map((p) => ({
      id: p.id,
      title: p.title,
      color: p.color,
      nodes: [...(byPhase.get(p.id) ?? [])].sort(
        (a, b) => a.order - b.order || a.title.localeCompare(b.title)
      ),
    })),
    ...orphanGroups.map((id) => ({
      id,
      title: "Other topics",
      nodes: [...(byPhase.get(id) ?? [])].sort(
        (a, b) => a.order - b.order || a.title.localeCompare(b.title)
      ),
    })),
  ].filter((g) => g.nodes.length > 0);

  const topicPositions = new Map<string, { x: number; y: number }>();
  const phasePositions = new Map<string, { x: number; y: number }>();

  let y = 0;
  for (const group of groups) {
    const rows = Math.min(group.nodes.length, ROWS_PER_COLUMN);
    const blockHeight = rows * ROW_HEIGHT;

    phasePositions.set(group.id, {
      x: PHASE_X,
      y: y + blockHeight / 2 - 40,
    });

    group.nodes.forEach((topic, index) => {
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
    groups,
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
    edges: curriculumEdges,
    progress,
    roleFilter,
    goal,
    openNode,
    requireAuth,
  } = useData();
  const { user, isAdmin } = useAuth();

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

  const nodeRolesMap = useMemo(() => {
    const map = new Map<string, CareerRole[]>();
    for (const n of curriculumNodes) {
      map.set(n.id, effectiveNodeRoles(n));
    }
    return map;
  }, [curriculumNodes]);

  const matchingNodeIds = useMemo(() => {
    const matched = new Set<string>();
    const hasGoal = Boolean(goal && goal !== "generalist");
    for (const n of curriculumNodes) {
      const roles = nodeRolesMap.get(n.id) ?? n.roles;
      const matchesRole = roleFilter === "all" || roles.includes(roleFilter);
      const recommended = hasGoal ? roles.includes(goal as CareerRole) : true;
      const dimmed = !matchesRole || (hasGoal && n.tier === "optional" && !recommended);
      if (!dimmed) matched.add(n.id);
    }
    return matched;
  }, [curriculumNodes, nodeRolesMap, roleFilter, goal]);

  const nodes = useMemo<Node[]>(() => {
    if (curriculumNodes.length === 0) return [];

    const hasGoal = Boolean(goal && goal !== "generalist");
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

    layout.groups.forEach((group, index) => {
      const position = layout.phases.get(group.id);
      if (!position) return;
      tree.push({
        id: `__phase_${group.id}`,
        type: "phase",
        position,
        data: {
          title: group.title,
          subtitle: `${group.nodes.length} topics`,
          color: group.color,
          step: index + 1,
        } satisfies PhaseNodeData,
        draggable: false,
        selectable: false,
      });
    });

    for (const n of curriculumNodes) {
      const roles = nodeRolesMap.get(n.id) ?? n.roles;
      const matchesRole = roleFilter === "all" || roles.includes(roleFilter);
      const recommended = hasGoal ? roles.includes(goal as CareerRole) : true;
      const dimmed = !matchingNodeIds.has(n.id);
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
  }, [curriculumNodes, layout, nodeRolesMap, matchingNodeIds, progress, roleFilter, goal, openNode, changeStatus, isAdmin]);

  const edges = useMemo<Edge[]>(() => {
    const list: Edge[] = [];
    const seenPairs = new Set<string>();
    const nodePhase = new Map(curriculumNodes.map((n) => [n.id, n.phaseId]));
    const filterActive = roleFilter !== "all" || Boolean(goal && goal !== "generalist");

    const arrow = (color: string) => ({
      type: MarkerType.ArrowClosed,
      width: 12,
      height: 12,
      color,
    });

    // Connect root → every phase, and chain phases vertically in sequence (Step 1 → Step 8).
    layout.groups.forEach((group, index) => {
      const phaseActive = group.nodes.some((n) => matchingNodeIds.has(n.id));
      const trunkColor = phaseActive ? "#64748b" : "#94a3b8";

      list.push({
        id: `__root-${group.id}`,
        source: "__root",
        sourceHandle: "right",
        target: `__phase_${group.id}`,
        targetHandle: "left",
        type: "smoothstep",
        style: {
          stroke: trunkColor,
          strokeWidth: 1.75,
          opacity: phaseActive ? 0.65 : 0.15,
        },
      });

      if (index > 0) {
        const prev = layout.groups[index - 1];
        list.push({
          id: `__phase-seq-${prev.id}-${group.id}`,
          source: `__phase_${prev.id}`,
          sourceHandle: "bottom",
          target: `__phase_${group.id}`,
          targetHandle: "top",
          type: "straight",
          markerEnd: arrow("#38bdf8"),
          style: {
            stroke: "#38bdf8",
            strokeWidth: 2,
            opacity: 0.75,
          },
        });
      }

      // Connect phase → first topic, then connect every topic sequentially across columns.
      const first = group.nodes[0];
      if (first) {
        const firstActive = matchingNodeIds.has(first.id);
        const entryColor = filterActive && firstActive ? "#38bdf8" : "#64748b";
        list.push({
          id: `__phase-entry-${group.id}`,
          source: `__phase_${group.id}`,
          sourceHandle: "right",
          target: first.id,
          targetHandle: "left",
          type: "smoothstep",
          markerEnd: arrow(entryColor),
          style: {
            stroke: entryColor,
            strokeWidth: 1.75,
            opacity: firstActive ? 0.75 : 0.15,
          },
        });
      }

      for (let i = 0; i < group.nodes.length - 1; i++) {
        const a = group.nodes[i];
        const b = group.nodes[i + 1];
        seenPairs.add(`${a.id}->${b.id}`);

        const colA = Math.floor(i / ROWS_PER_COLUMN);
        const colB = Math.floor((i + 1) / ROWS_PER_COLUMN);
        const sameColumn = colA === colB;
        const activeEdge = matchingNodeIds.has(a.id) && matchingNodeIds.has(b.id);
        const strokeColor = filterActive && activeEdge ? "#38bdf8" : "#64748b";

        list.push({
          id: `__seq-${a.id}-${b.id}`,
          source: a.id,
          sourceHandle: sameColumn ? "bottom" : "right",
          target: b.id,
          targetHandle: sameColumn ? "top" : "left",
          type: sameColumn ? "straight" : "smoothstep",
          markerEnd: arrow(strokeColor),
          style: {
            stroke: strokeColor,
            strokeWidth: activeEdge && filterActive ? 1.75 : 1.25,
            opacity: activeEdge ? (filterActive ? 0.85 : 0.45) : 0.12,
          },
        });
      }
    });

    // Also render non-sequential parent-child topic relationships within the same phase.
    for (const e of curriculumEdges) {
      if (!layout.topics.has(e.source) || !layout.topics.has(e.target)) continue;
      if (seenPairs.has(`${e.source}->${e.target}`)) continue;
      if (nodePhase.get(e.source) !== nodePhase.get(e.target)) continue;

      const activeEdge = matchingNodeIds.has(e.source) && matchingNodeIds.has(e.target);
      const color = activeEdge ? "#f59e0b" : "#94a3b8";
      list.push({
        id: e.id,
        source: e.source,
        sourceHandle: "right",
        target: e.target,
        targetHandle: "left",
        type: "smoothstep",
        markerEnd: arrow(color),
        style: {
          stroke: color,
          strokeWidth: 1.25,
          strokeDasharray: "4 3",
          opacity: activeEdge ? 0.55 : 0.1,
        },
      });
    }

    return list;
  }, [curriculumNodes, curriculumEdges, layout, matchingNodeIds, roleFilter, goal]);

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
