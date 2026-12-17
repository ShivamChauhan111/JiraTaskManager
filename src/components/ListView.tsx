"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, User } from "lucide-react";
import {
  BOARD_COLUMNS,
  getAvatarColor,
  getInitials,
  PRIORITY_META,
  TASK_TYPE_META,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/task-meta";

type SortColumn =
  | "issueKey"
  | "title"
  | "type"
  | "status"
  | "priority"
  | "assignee";

type SortDirection = "asc" | "desc";

const STATUS_META_MAP = Object.fromEntries(
  BOARD_COLUMNS.map((col, index) => [col.id, { ...col, order: index }])
) as Record<
  TaskStatus,
  (typeof BOARD_COLUMNS)[number] & { order: number }
>;

const PRIORITY_ORDER: Record<TaskPriority, number> = {
  LOW: 0,
  MEDIUM: 1,
  HIGH: 2,
  URGENT: 3,
};

function parseIssueNumber(issueKey: string): number {
  const idx = issueKey.lastIndexOf("-");
  if (idx === -1) return 0;
  const num = Number.parseInt(issueKey.slice(idx + 1), 10);
  return Number.isFinite(num) ? num : 0;
}

interface ListViewProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
}

export default function ListView({ tasks, onSelectTask }: ListViewProps) {
  const [sortColumn, setSortColumn] = useState<SortColumn>("issueKey");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  function handleSort(column: SortColumn) {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  }

  const sortedTasks = useMemo(() => {
    const copy = [...tasks];
    const multiplier = sortDirection === "asc" ? 1 : -1;

    copy.sort((a, b) => {
      let cmp = 0;
      switch (sortColumn) {
        case "issueKey": {
          const numDiff =
            parseIssueNumber(a.issueKey) - parseIssueNumber(b.issueKey);
          cmp = numDiff !== 0 ? numDiff : a.issueKey.localeCompare(b.issueKey);
          break;
        }
        case "title":
          cmp = a.title.localeCompare(b.title);
          break;
        case "type":
          cmp = a.type.localeCompare(b.type);
          break;
        case "status":
          cmp =
            STATUS_META_MAP[a.status].order - STATUS_META_MAP[b.status].order;
          break;
        case "priority":
          cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
          break;
        case "assignee":
          cmp = (a.assigneeName ?? "zzz").localeCompare(
            b.assigneeName ?? "zzz"
          );
          break;
      }
      return cmp * multiplier;
    });

    return copy;
  }, [tasks, sortColumn, sortDirection]);

  if (tasks.length === 0) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">
        No tasks match your current filters.
      </div>
    );
  }

  const headers: { key: SortColumn; label: string }[] = [
    { key: "issueKey", label: "Issue Key" },
    { key: "title", label: "Title" },
    { key: "type", label: "Type" },
    { key: "status", label: "Status" },
    { key: "priority", label: "Priority" },
    { key: "assignee", label: "Assignee" },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              {headers.map((header) => {
                const isActive = sortColumn === header.key;
                const SortIcon = !isActive
                  ? ArrowUpDown
                  : sortDirection === "asc"
                    ? ArrowUp
                    : ArrowDown;

                return (
                  <th key={header.key} className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort(header.key)}
                      className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider transition cursor-pointer ${
                        isActive
                          ? "text-slate-900"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {header.label}
                      <SortIcon
                        className={`h-3.5 w-3.5 ${
                          isActive ? "text-blue-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {sortedTasks.map((task) => {
              const typeMeta = TASK_TYPE_META[task.type];
              const statusMeta = STATUS_META_MAP[task.status];
              const priorityMeta = PRIORITY_META[task.priority];
              const TypeIcon = typeMeta.icon;
              const PriorityIcon = priorityMeta.icon;

              return (
                <tr
                  key={task.id}
                  onClick={() => onSelectTask(task)}
                  className="cursor-pointer transition hover:bg-slate-50"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-600">
                    {task.issueKey}
                  </td>

                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{task.title}</p>
                    {task.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {task.description}
                      </p>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${typeMeta.chipClass}`}
                    >
                      <TypeIcon className="h-3.5 w-3.5" />
                      {typeMeta.label}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusMeta.accentClass}`}
                      />
                      {statusMeta.label}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${priorityMeta.badgeClass}`}
                    >
                      <PriorityIcon className="h-3 w-3" />
                      {priorityMeta.label}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3">
                    {task.assigneeName ? (
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${getAvatarColor(
                            task.assigneeName
                          )}`}
                        >
                          {getInitials(task.assigneeName)}
                        </span>
                        <span className="text-xs font-medium text-slate-700">
                          {task.assigneeName}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-300">
                          <User className="h-3 w-3" />
                        </span>
                        Unassigned
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
