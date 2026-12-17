"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2, Trash2, X } from "lucide-react";
import {
  BOARD_COLUMNS,
  getAvatarColor,
  getInitials,
  PRIORITY_META,
  TASK_TYPE_META,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
} from "@/lib/task-meta";

interface CreateProjectModalProps {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    key: string;
    description: string;
  }) => Promise<void>;
}

export function CreateProjectModal({
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: name.trim(),
        key: key.trim().toUpperCase(),
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create project."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="create-project-title"
            className="text-lg font-semibold text-slate-900"
          >
            Create New Project
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Project Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (!key) {
                  const auto = nextName
                    .replace(/[^a-zA-Z0-9\s]/g, "")
                    .split(/\s+/)
                    .filter(Boolean)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 4);
                  if (auto.length >= 2) setKey(auto);
                }
              }}
              placeholder="e.g. Mobile Checkout"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Project Key * (2–10 uppercase letters/numbers)
            </label>
            <input
              type="text"
              required
              maxLength={10}
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="e.g. MOB"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of goals and scope"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateTaskModalProps {
  projectKey: string;
  initialStatus?: TaskStatus;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    type: TaskType;
    assigneeName: string;
  }) => Promise<void>;
}

export function CreateTaskModal({
  projectKey,
  initialStatus = "TODO",
  onClose,
  onCreate,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TaskType>("TASK");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [assigneeName, setAssigneeName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        type,
        priority,
        status,
        assigneeName: assigneeName.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-blue-700">
              {projectKey}
            </span>
            <h2
              id="create-task-title"
              className="text-lg font-semibold text-slate-900"
            >
              Create Task
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short, actionable summary"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Acceptance criteria, reproduction steps, or context"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="TASK">Task</option>
                <option value="STORY">Story</option>
                <option value="BUG">Bug</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {BOARD_COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Assignee
            </label>
            <input
              type="text"
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              placeholder="e.g. Maya Lin"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface TaskDetailModalProps {
  task: TaskItem;
  onClose: () => void;
  onPatch: (
    taskId: string,
    patch: {
      title?: string;
      description?: string | null;
      status?: TaskStatus;
      priority?: TaskPriority;
      type?: TaskType;
      assigneeName?: string | null;
    }
  ) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}

export function TaskDetailModal({
  task,
  onClose,
  onPatch,
  onDelete,
}: TaskDetailModalProps) {
  const [title, setTitle] = useState(task.title);
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const [description, setDescription] = useState(task.description ?? "");
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  const [assigneeInput, setAssigneeInput] = useState(task.assigneeName ?? "");
  const [isEditingAssignee, setIsEditingAssignee] = useState(false);

  const [savingField, setSavingField] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (confirmingDelete) {
          setConfirmingDelete(false);
          return;
        }
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmingDelete, onClose]);

  async function savePatch(
    fieldLabel: string,
    patch: Parameters<TaskDetailModalProps["onPatch"]>[1]
  ) {
    setSavingField(fieldLabel);
    setError(null);
    setSavedNotice(null);
    try {
      await onPatch(task.id, patch);
      setSavedNotice(`${fieldLabel} saved`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task.");
      throw err;
    } finally {
      setSavingField(null);
    }
  }

  async function commitTitle() {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(task.title);
      setIsEditingTitle(false);
      return;
    }
    if (trimmed === task.title) {
      setIsEditingTitle(false);
      return;
    }
    try {
      await savePatch("Title", { title: trimmed });
      setIsEditingTitle(false);
    } catch {
      setTitle(task.title);
    }
  }

  async function commitDescription() {
    const trimmed = description.trim();
    const current = (task.description ?? "").trim();
    if (trimmed === current) {
      setIsEditingDescription(false);
      return;
    }
    try {
      await savePatch("Description", { description: trimmed || null });
      setIsEditingDescription(false);
    } catch {
      setDescription(task.description ?? "");
    }
  }

  async function commitAssignee() {
    const trimmed = assigneeInput.trim();
    const current = (task.assigneeName ?? "").trim();
    if (trimmed === current) {
      setIsEditingAssignee(false);
      return;
    }
    try {
      await savePatch("Assignee", { assigneeName: trimmed || null });
      setIsEditingAssignee(false);
    } catch {
      setAssigneeInput(task.assigneeName ?? "");
    }
  }

  async function handleConfirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(task.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete task.");
      setDeleting(false);
    }
  }

  const typeMeta = TASK_TYPE_META[task.type];
  const TypeIcon = typeMeta.icon;
  const priorityMeta = PRIORITY_META[task.priority];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-detail-key"
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${typeMeta.chipClass}`}
            >
              <TypeIcon className="h-3.5 w-3.5" />
              {typeMeta.label}
            </span>
            <span
              id="task-detail-key"
              className="font-mono text-sm font-bold text-slate-700"
            >
              {task.issueKey}
            </span>

            {savingField && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving {savingField}...
              </span>
            )}
            {!savingField && savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Check className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="space-y-5 md:col-span-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Title
                </label>
                {isEditingTitle ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      autoFocus
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void commitTitle();
                        } else if (e.key === "Escape") {
                          e.stopPropagation();
                          setTitle(task.title);
                          setIsEditingTitle(false);
                        }
                      }}
                      className="w-full rounded-lg border border-blue-500 px-3 py-2 text-lg font-semibold text-slate-900 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void commitTitle()}
                        className="rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(task.title);
                          setIsEditingTitle(false);
                        }}
                        className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(task.title);
                      setIsEditingTitle(true);
                    }}
                    className="w-full rounded-lg border border-transparent px-2 py-1.5 -mx-2 text-left text-lg font-semibold text-slate-900 transition hover:border-slate-200 hover:bg-slate-50 cursor-text"
                  >
                    {task.title}
                  </button>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </label>
                {isEditingDescription ? (
                  <div className="space-y-2">
                    <textarea
                      rows={5}
                      autoFocus
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add detailed context, acceptance criteria, or notes..."
                      className="w-full rounded-lg border border-blue-500 px-3 py-2 text-sm text-slate-800 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void commitDescription()}
                        className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDescription(task.description ?? "");
                          setIsEditingDescription(false);
                        }}
                        className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDescription(task.description ?? "");
                      setIsEditingDescription(true);
                    }}
                    className="min-h-[110px] w-full rounded-lg border border-slate-200/70 bg-slate-50/70 p-3 text-left text-sm leading-relaxed text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-text"
                  >
                    {task.description ? (
                      <span className="whitespace-pre-wrap">
                        {task.description}
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        Click to add a description...
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            <aside className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Status
                </label>
                <select
                  value={task.status}
                  disabled={savingField !== null}
                  onChange={(e) =>
                    void savePatch("Status", {
                      status: e.target.value as TaskStatus,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  {BOARD_COLUMNS.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Priority
                </label>
                <select
                  value={task.priority}
                  disabled={savingField !== null}
                  onChange={(e) =>
                    void savePatch("Priority", {
                      priority: e.target.value as TaskPriority,
                    })
                  }
                  className={`w-full rounded-lg border px-2.5 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none cursor-pointer ${priorityMeta.badgeClass}`}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Type
                </label>
                <select
                  value={task.type}
                  disabled={savingField !== null}
                  onChange={(e) =>
                    void savePatch("Type", { type: e.target.value as TaskType })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="TASK">Task</option>
                  <option value="STORY">Story</option>
                  <option value="BUG">Bug</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Assignee
                </label>
                {isEditingAssignee ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      autoFocus
                      value={assigneeInput}
                      onChange={(e) => setAssigneeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void commitAssignee();
                        } else if (e.key === "Escape") {
                          e.stopPropagation();
                          setAssigneeInput(task.assigneeName ?? "");
                          setIsEditingAssignee(false);
                        }
                      }}
                      placeholder="Enter assignee name"
                      className="w-full rounded-lg border border-blue-500 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:outline-none"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void commitAssignee()}
                        className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAssigneeInput(task.assigneeName ?? "");
                          setIsEditingAssignee(false);
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAssigneeInput(task.assigneeName ?? "");
                      setIsEditingAssignee(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-sm text-slate-800 transition hover:border-slate-300 cursor-text"
                  >
                    {task.assigneeName ? (
                      <>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${getAvatarColor(
                            task.assigneeName
                          )}`}
                        >
                          {getInitials(task.assigneeName)}
                        </span>
                        <span className="truncate font-medium">
                          {task.assigneeName}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400">
                        Unassigned (click to set)
                      </span>
                    )}
                  </button>
                )}
              </div>
            </aside>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6 sm:py-3.5">
          {confirmingDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  Delete <strong className="font-mono">{task.issueKey}</strong>?
                  This cannot be undone.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
