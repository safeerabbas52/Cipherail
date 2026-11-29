"use client";

import { memo } from "react";
import { Check, Circle, ExternalLink, Pencil } from "lucide-react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { NodeStatus, RoadmapNode } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface RoadmapNodeData extends Record<string, unknown> {
  roadmapNode: RoadmapNode;
  status: NodeStatus;
  highlighted: boolean;
  dimmed: boolean;
  compact?: boolean;
  isAdmin?: boolean;
  onOpen: (id: string) => void;
  onStatus: (id: string, status: NodeStatus) => void;
}

const statusDot: Record<NodeStatus, string> = {
  pending: "#cbd5e1",
  "in-progress": "#60a5fa",
  done: "#34d399",
  skip: "#94a3b8",
};

function RoadmapNodeCardInner({ data }: NodeProps) {
  const { data: d } = { data: data as RoadmapNodeData };
  const { roadmapNode: node, status, highlighted, dimmed, onOpen, onStatus } = d;
  const isAdmin = d.isAdmin ?? false;

  if (d.compact) {
    return (
      <div
        className={cn(
          "group relative w-[210px] cursor-pointer rounded-lg border-2 bg-white px-2.5 py-2 shadow-sm transition-colors duration-150 hover:shadow-md dark:bg-[#0f172a]",
          node.tier === "core"
            ? "border-amber-400"
            : node.tier === "optional"
            ? "border-dashed border-slate-300 dark:border-slate-600"
            : "border-slate-300 dark:border-slate-600",
          node.tier === "sub" && "bg-[#FEFCF5] dark:bg-[#1E293B]",
          status === "done" && "border-emerald-400 dark:border-emerald-500/60",
          status === "in-progress" && "border-blue-400 dark:border-blue-500/60",
          highlighted && "ring-2 ring-sky-400/60",
          dimmed && "opacity-25"
        )}
        onClick={() => onOpen(node.id)}
      >
        <Handle id="left" type="target" position={Position.Left} className="!h-1 !w-1 !border-0 !bg-transparent" />
        <Handle id="top" type="target" position={Position.Top} className="!h-1 !w-1 !border-0 !bg-transparent" />
        <Handle id="right" type="source" position={Position.Right} className="!h-1 !w-1 !border-0 !bg-transparent" />
        <Handle id="bottom" type="source" position={Position.Bottom} className="!h-1 !w-1 !border-0 !bg-transparent" />
        <p
          className={cn(
            "line-clamp-2 pr-5 text-[12px] font-semibold leading-tight text-slate-900 dark:text-white",
            status === "done" && "text-slate-400 line-through dark:text-slate-500"
          )}
        >
          {node.title}
        </p>
        <select
          value={status}
          onChange={(e) => onStatus(node.id, e.target.value as NodeStatus)}
          onClick={(e) => e.stopPropagation()}
          title="Change node status"
          style={{ background: statusDot[status] }}
          className="absolute right-1.5 top-1.5 h-3.5 w-3.5 cursor-pointer appearance-none rounded-full border border-white/60 text-transparent outline-none dark:border-slate-900"
        >
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
          <option value="skip">Skip</option>
        </select>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group relative w-[230px] rounded-xl border-2 bg-white/70 p-3 shadow-sm backdrop-blur-md transition-all duration-200 hover:shadow-lg dark:bg-[#0d1828]/70",
        node.tier === "core"
          ? "border-amber-400 shadow-amber-400/10"
          : node.tier === "optional"
          ? "border-dashed border-slate-300 dark:border-slate-600"
          : "border-slate-200 dark:border-slate-700",
        node.tier === "sub" && "bg-[#FEFCF5] dark:bg-[#1E293B]",
        status === "done" && "border-emerald-400 dark:border-emerald-500/60",
        status === "in-progress" && "border-blue-400 dark:border-blue-500/60",
        highlighted && "ring-2 ring-sky-400/60 ring-offset-2 ring-offset-slate-50 dark:ring-offset-[#090D16]",
        dimmed && "opacity-30 grayscale",
        "cursor-pointer"
      )}
      onClick={() => onOpen(node.id)}
    >
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />

      <div className="flex items-start gap-2">
        <span className={cn(
          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold",
          node.tier === "core" ? "bg-amber-400 text-slate-900" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
        )}>
          {node.tier === "core" ? "★" : node.tier === "optional" ? "+" : "•"}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn(
            "text-[13px] font-semibold leading-snug text-slate-900 dark:text-white",
            status === "done" && "text-slate-400 line-through dark:text-slate-500"
          )}>
            {node.title}
          </p>
          <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-500 dark:text-slate-400">{node.summary}</p>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-1 border-t border-slate-100 pt-2 dark:border-slate-700/60">
        <div className="flex items-center gap-1">
          {status === "done" && <span className="chip bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><Check className="h-3 w-3" /> Done</span>}
          {status === "in-progress" && <span className="chip bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"><Circle className="h-3 w-3 fill-current" /> In progress</span>}
          {status === "skip" && <span className="chip bg-slate-100 text-slate-500 dark:bg-slate-800">Skipped</span>}
          {status === "pending" && <span className="text-[10px] text-slate-400">Not started</span>}
        </div>
        <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
          {isAdmin && <Pencil className="mr-1 h-3 w-3 text-amber-500" />}
          <select
            value={status}
            onChange={(e) => onStatus(node.id, e.target.value as NodeStatus)}
            className="h-5 w-5 cursor-pointer rounded bg-transparent text-[10px] text-transparent outline-none"
            title="Change node status"
          >
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
            <option value="skip">Skip</option>
          </select>
          <ExternalLink className="h-3 w-3 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </div>
    </div>
  );
}

export const RoadmapNodeCard = memo(RoadmapNodeCardInner);
