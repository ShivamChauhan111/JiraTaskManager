"use client";

import { useState } from "react";
import { GripVertical, Plus, User } from "lucide-react";
import {
  BOARD_COLUMNS,
  getAvatarColor,
  getInitials,
  PRIORITY_META,
  TASK_TYPE_META,
  type TaskItem,
  type TaskStatus,
} from "@/lib/task-meta";

interface BoardViewProps {
  tasksByColumn: Record<TaskStatus, TaskItem[]>;
  allTasks: TaskItem[];
  onMoveTask: (
    taskId: string,
    targetStatus: TaskStatus,
    targetPosition: number
  ) => void;
  onSelectTask: (task: TaskItem) => void;
  onCreateInColumn: (status: TaskStatus) => void;
}

interface DropTarget {
  status: TaskStatus;
  index: number;
}

export default function BoardView({
  tasksByColumn,
  allTasks,
  onMoveTask,
  onSelectTask,
  onCreateInColumn,
}: BoardViewProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  function clearDragState() {
    setDraggedTaskId(null);
    setDropTarget(null);
  }

  function handleCardDragStart(
    e: React.DragEvent<HTMLElement>,
    task: TaskItem
  ) {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    // Defer state update slightly so the browser captures the crisp card snapshot first
    requestAnimationFrame(() => {
      setDraggedTaskId(task.id);
    });
  }

  function handleCardDragOver(
    e: React.DragEvent<HTMLElement>,
    columnId: TaskStatus,
    cardIndex: number
  ) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";

    const rect = e.currentTarget.getBoundingClientRect();
    const isAfterMidpoint = e.clientY > rect.top + rect.height / 2;
    const nextIndex = isAfterMidpoint ? cardIndex + 1 : cardIndex;

    setDropTarget((prev) =>
      prev?.status === columnId && prev.index === nextIndex
        ? prev
        : { status: columnId, index: nextIndex }
    );
  }

  function handleColumnDragOver(
    e: React.DragEvent<HTMLElement>,
    columnId: TaskStatus,
    columnLength: number
  ) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    setDropTarget((prev) =>
      prev?.status === columnId && prev.index === columnLength
        ? prev
        : { status: columnId, index: columnLength }
    );
  }

  function handleDrop(e: React.DragEvent<HTMLElement>, columnId: TaskStatus) {
    e.preventDefault();
    const taskId = draggedTaskId || e.dataTransfer.getData("text/plain");
    if (!taskId) {
      clearDragState();
      return;
    }

    const sourceTask = allTasks.find((t) => t.id === taskId);
    if (!sourceTask) {
      clearDragState();
      return;
    }

    const visibleTargetTasks = tasksByColumn[columnId];
    const visualIndex =
      dropTarget?.status === columnId
        ? dropTarget.index
        : visibleTargetTasks.length;

    // Convert visual drop slot into final zero-based index in the target column
    const fullTargetTasks = allTasks
      .filter((t) => t.status === columnId && t.id !== taskId)
      .sort((a, b) => a.position - b.position);

    let targetPosition = fullTargetTasks.length;
    if (visualIndex < visibleTargetTasks.length) {
      const anchorTask = visibleTargetTasks[visualIndex];
      if (anchorTask && anchorTask.id !== taskId) {
        const anchorIndex = fullTargetTasks.findIndex(
          (t) => t.id === anchorTask.id
        );
        targetPosition =
          anchorIndex >= 0 ? anchorIndex : fullTargetTasks.length;
      } else if (anchorTask && anchorTask.id === taskId) {
        const currentIdx = fullTargetTasks.findIndex(
          (t) => t.position >= sourceTask.position
        );
        targetPosition = currentIdx >= 0 ? currentIdx : fullTargetTasks.length;
      }
    }

    clearDragState();

    if (
      sourceTask.status === columnId &&
      sourceTask.position === targetPosition
    ) {
      return;
    }

    onMoveTask(taskId, columnId, targetPosition);
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
      {BOARD_COLUMNS.map((column) => {
        const columnTasks = tasksByColumn[column.id];
        const isColumnTargeted = dropTarget?.status === column.id;

        return (
          <section
            key={column.id}
            onDragOver={(e) =>
              handleColumnDragOver(e, column.id, columnTasks.length)
            }
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDropTarget((prev) =>
                  prev?.status === column.id ? null : prev
                );
              }
            }}
            onDrop={(e) => handleDrop(e, column.id)}
            className={`flex min-h-[120px] flex-col rounded-xl border p-3 transition-colors duration-150 md:min-h-[420px] xl:min-h-[520px] ${
              isColumnTargeted
                ? "border-blue-400 bg-blue-50/60 ring-2 ring-blue-400/30"
                : "border-slate-200/90 bg-slate-100/80"
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${column.accentClass}`}
                />
                <h2 className="text-xs font-bold tracking-wider text-slate-700">
                  {column.label}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${column.badgeClass}`}
                >
                  {columnTasks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onCreateInColumn(column.id)}
                title={`Add task to ${column.label}`}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-2.5">
              {columnTasks.length === 0 ? (
                <div
                  className={`flex flex-1 items-center justify-center rounded-lg border-2 border-dashed p-4 text-center text-xs transition ${
                    isColumnTargeted
                      ? "border-blue-400 bg-blue-100/40 text-blue-700"
                      : "border-slate-200 text-slate-400"
                  }`}
                >
                  {isColumnTargeted ? "Drop task here" : "No tasks"}
                </div>
              ) : (
                columnTasks.map((task, idx) => {
                  const typeMeta = TASK_TYPE_META[task.type];
                  const priorityMeta = PRIORITY_META[task.priority];
                  const TypeIcon = typeMeta.icon;
                  const PriorityIcon = priorityMeta.icon;
                  const isDragging = draggedTaskId === task.id;
                  const showInsertBefore =
                    dropTarget?.status === column.id &&
                    dropTarget.index === idx;
                  const showInsertAfter =
                    dropTarget?.status === column.id &&
                    idx === columnTasks.length - 1 &&
                    dropTarget.index === columnTasks.length;

                  return (
                    <div key={task.id} className="space-y-2">
                      {showInsertBefore && (
                        <div className="h-1 rounded-full bg-blue-500 shadow-xs" />
                      )}

                      <article
                        draggable
                        onDragStart={(e) => handleCardDragStart(e, task)}
                        onDragOver={(e) =>
                          handleCardDragOver(e, column.id, idx)
                        }
                        onDragEnd={clearDragState}
                        onClick={() => onSelectTask(task)}
                        className={`group cursor-grab rounded-lg border bg-white p-3.5 shadow-xs transition-all duration-150 active:cursor-grabbing ${
                          isDragging
                            ? "scale-[0.98] border-blue-300 opacity-45 shadow-none"
                            : "border-slate-200/90 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              title={typeMeta.label}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded border ${typeMeta.chipClass}`}
                            >
                              <TypeIcon className="h-3 w-3" />
                            </span>
                            <span className="font-mono text-xs font-semibold text-slate-500">
                              {task.issueKey}
                            </span>
                          </div>

                          <GripVertical className="hidden h-3.5 w-3.5 text-slate-300 opacity-0 transition group-hover:opacity-100 sm:block" />
                        </div>

                        <h3 className="text-[13.5px] font-medium leading-snug text-slate-900">
                          {task.title}
                        </h3>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${priorityMeta.badgeClass}`}
                          >
                            <PriorityIcon className="h-3 w-3" />
                            {priorityMeta.label}
                          </span>

                          {task.assigneeName ? (
                            <span
                              title={task.assigneeName}
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-xs ring-2 ring-white ${getAvatarColor(
                                task.assigneeName
                              )}`}
                            >
                              {getInitials(task.assigneeName)}
                            </span>
                          ) : (
                            <span
                              title="Unassigned"
                              className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400"
                            >
                              <User className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </article>

                      {showInsertAfter && (
                        <div className="h-1 rounded-full bg-blue-500 shadow-xs" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
