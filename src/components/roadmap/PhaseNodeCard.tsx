"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";

export interface PhaseNodeData extends Record<string, unknown> {
  title: string;
  subtitle?: string;
  color?: string;
  root?: boolean;
}

export function PhaseNodeCard({ data }: NodeProps) {
  const d = data as PhaseNodeData;

  return (
    <div
      className={cn(
        "relative w-[230px] rounded-lg border-2 px-3 py-2.5 shadow-sm",
        d.root
          ? "border-blue-800 bg-blue-600 text-white"
          : "border-blue-500 bg-blue-100 text-slate-900 dark:border-blue-500/70 dark:bg-blue-500/20 dark:text-white"
      )}
    >
      <Handle type="target" position={Position.Left} className="!h-1 !w-1 !border-0 !bg-transparent" />
      <Handle type="source" position={Position.Right} className="!h-1 !w-1 !border-0 !bg-transparent" />
      <p className="text-[12px] font-bold uppercase leading-tight tracking-wide">{d.title}</p>
      {d.subtitle ? <p className="mt-0.5 text-[10px] opacity-70">{d.subtitle}</p> : null}
    </div>
  );
}
