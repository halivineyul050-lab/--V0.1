import type { LucideIcon } from "lucide-react";

export type Severity = "calm" | "notice" | "warning" | "critical";
export type FoxExpression =
  | "happy"
  | "curious"
  | "sleepy"
  | "proud"
  | "worried"
  | "alert"
  | "focused"
  | "dragged"
  | "fall"
  | "recover"
  | "upset"
  | "angry"
  | "smug"
  | "shy";

export type PetMotionState =
  | "idle"
  | "walk"
  | "run"
  | "wave"
  | "flip"
  | "curious"
  | "happy"
  | "sleepy"
  | "alert"
  | "angry"
  | "upset"
  | "smug"
  | "dragged"
  | "fall"
  | "recover";

export type SortKey = "cpu" | "memory" | "name" | "pid" | "ports";

export type ProcessItem = {
  pid: number;
  ppid: number;
  name: string;
  path: string;
  commandLine: string;
  createdAt: string | null;
  memoryMb: number;
  cpu: number;
  ports: number[];
};

export type ProcessEvent = {
  pid: number;
  name: string;
  path?: string;
};

export type AlertItem = {
  type: string;
  severity: Exclude<Severity, "calm">;
  title: string;
  pid: number;
  detail: string;
};

export type Snapshot = {
  timestamp: string;
  logicalProcessors: number;
  summary: {
    total: number;
    totalCpu: number;
    totalMemoryMb: number;
    listening: number;
    highCpu: number;
    highMemory: number;
    newCount: number;
    exitedCount: number;
    repeatedGroups: Array<{ name: string; count: number }>;
    severity: Severity;
  };
  alerts: AlertItem[];
  events: {
    newProcesses: ProcessEvent[];
    exitedProcesses: ProcessEvent[];
  };
  processes: ProcessItem[];
};

export type StatusMeta = {
  label: string;
  line: string;
  detail: string;
  icon: LucideIcon;
};

export type PetBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

declare global {
  interface Window {
    desktopPet?: {
      close: () => Promise<void>;
      getBounds: () => Promise<PetBounds | undefined>;
      getScreenBounds: () => Promise<PetBounds | undefined>;
      resumeAutoAfter: (cooldownMs: number) => Promise<void>;
      setBounds: (bounds: Partial<PetBounds> & { x: number; y: number }) => Promise<PetBounds | undefined>;
      setExpanded: (expanded: boolean) => Promise<boolean>;
      showContextMenu: () => Promise<void>;
      suspendAuto: (cooldownMs?: number) => Promise<void>;
      toggleExpanded: () => Promise<boolean>;
      triggerFall: (reason?: string) => Promise<void>;
      onAutoPaused: (callback: (paused: boolean) => void) => () => void;
      onExpanded: (callback: (expanded: boolean) => void) => () => void;
      onMotion: (callback: (motion: { state: PetMotionState; direction?: number; reason?: string }) => void) => () => void;
    };
  }
}
