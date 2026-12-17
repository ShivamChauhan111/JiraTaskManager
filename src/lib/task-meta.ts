import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Bug,
  CheckSquare,
  Flame,
  Minus,
  type LucideIcon,
} from "lucide-react";

export type TaskStatus =
  | "BACKLOG"
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "DONE";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskType = "TASK" | "BUG" | "STORY";

export interface TaskItem {
  id: string;
  issueKey: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  assigneeName: string | null;
  position: number;
  projectId: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  key: string;
  description: string | null;
  createdAt: string;
  tasks: TaskItem[];
}

export const BOARD_COLUMNS: {
  id: TaskStatus;
  label: string;
  accentClass: string;
  badgeClass: string;
}[] = [
  {
    id: "BACKLOG",
    label: "BACKLOG",
    accentClass: "bg-slate-400",
    badgeClass: "bg-slate-200/80 text-slate-700",
  },
  {
    id: "TODO",
    label: "TO DO",
    accentClass: "bg-sky-500",
    badgeClass: "bg-sky-100 text-sky-700",
  },
  {
    id: "IN_PROGRESS",
    label: "IN PROGRESS",
    accentClass: "bg-amber-500",
    badgeClass: "bg-amber-100 text-amber-800",
  },
  {
    id: "IN_REVIEW",
    label: "IN REVIEW",
    accentClass: "bg-violet-500",
    badgeClass: "bg-violet-100 text-violet-700",
  },
  {
    id: "DONE",
    label: "DONE",
    accentClass: "bg-emerald-500",
    badgeClass: "bg-emerald-100 text-emerald-700",
  },
];

export const TASK_TYPE_META: Record<
  TaskType,
  {
    label: string;
    icon: LucideIcon;
    iconClass: string;
    chipClass: string;
  }
> = {
  BUG: {
    label: "Bug",
    icon: Bug,
    iconClass: "text-rose-600",
    chipClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  TASK: {
    label: "Task",
    icon: CheckSquare,
    iconClass: "text-sky-600",
    chipClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  STORY: {
    label: "Story",
    icon: Bookmark,
    iconClass: "text-emerald-600",
    chipClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  {
    label: string;
    icon: LucideIcon;
    badgeClass: string;
  }
> = {
  URGENT: {
    label: "Urgent",
    icon: Flame,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  HIGH: {
    label: "High",
    icon: ArrowUp,
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  MEDIUM: {
    label: "Medium",
    icon: Minus,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  LOW: {
    label: "Low",
    icon: ArrowDown,
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-violet-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-teal-600",
];

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
