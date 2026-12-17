"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Plus,
  Search,
  X,
} from "lucide-react";
import BoardView from "@/components/BoardView";
import ListView from "@/components/ListView";
import {
  CreateProjectModal,
  CreateTaskModal,
  TaskDetailModal,
} from "@/components/Modals";
import Sidebar, { type SidebarUser } from "@/components/Sidebar";
import {
  BOARD_COLUMNS,
  type ProjectItem,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
  type TaskType,
} from "@/lib/task-meta";

type ViewMode = "board" | "list";

function applyOptimisticMove(
  tasks: TaskItem[],
  taskId: string,
  targetStatus: TaskStatus,
  targetPosition: number
): TaskItem[] {
  const moved = tasks.find((t) => t.id === taskId);
  if (!moved) return tasks;

  const sourceStatus = moved.status;
  const remaining = tasks.filter((t) => t.id !== taskId);

  const nextPositions = new Map<
    string,
    { status: TaskStatus; position: number }
  >();

  if (sourceStatus !== targetStatus) {
    const sourceCol = remaining
      .filter((t) => t.status === sourceStatus)
      .sort((a, b) => a.position - b.position);
    sourceCol.forEach((t, idx) => {
      nextPositions.set(t.id, { status: sourceStatus, position: idx });
    });
  }

  const targetCol = remaining
    .filter((t) => t.status === targetStatus)
    .sort((a, b) => a.position - b.position);

  const clampedIndex = Math.max(0, Math.min(targetPosition, targetCol.length));
  const updatedMoved: TaskItem = {
    ...moved,
    status: targetStatus,
    position: clampedIndex,
  };

  targetCol.splice(clampedIndex, 0, updatedMoved);
  targetCol.forEach((t, idx) => {
    nextPositions.set(t.id, { status: targetStatus, position: idx });
  });

  return tasks.map((task) => {
    const update = nextPositions.get(task.id);
    return update
      ? { ...task, status: update.status, position: update.position }
      : task;
  });
}

export default function TaskDashboard({
  initialProjects,
  currentUser,
}: {
  initialProjects: ProjectItem[];
  currentUser: SidebarUser;
}) {
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    initialProjects[0]?.id ?? ""
  );
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "ALL">(
    "ALL"
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState<TaskStatus | null>(
    null
  );
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleMobileLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.replace("/login");
    } catch {
      setLoggingOut(false);
    }
  }

  const activeProject = useMemo(
    () =>
      projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null,
    [projects, activeProjectId]
  );

  const editingTask = useMemo(
    () =>
      editingTaskId && activeProject
        ? activeProject.tasks.find((t) => t.id === editingTaskId) ?? null
        : null,
    [editingTaskId, activeProject]
  );

  const filteredTasks = useMemo(() => {
    if (!activeProject) return [];
    const query = searchQuery.trim().toLowerCase();

    return activeProject.tasks.filter((task) => {
      if (priorityFilter !== "ALL" && task.priority !== priorityFilter) {
        return false;
      }
      if (!query) return true;
      return (
        task.title.toLowerCase().includes(query) ||
        task.issueKey.toLowerCase().includes(query) ||
        (task.description?.toLowerCase().includes(query) ?? false) ||
        (task.assigneeName?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [activeProject, searchQuery, priorityFilter]);

  const tasksByColumn = useMemo(() => {
    const grouped: Record<TaskStatus, TaskItem[]> = {
      BACKLOG: [],
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      DONE: [],
    };
    for (const task of filteredTasks) {
      grouped[task.status].push(task);
    }
    for (const col of BOARD_COLUMNS) {
      grouped[col.id].sort((a, b) => a.position - b.position);
    }
    return grouped;
  }, [filteredTasks]);

  function updateProjectTasks(
    projectId: string,
    updater: (tasks: TaskItem[]) => TaskItem[]
  ) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? { ...project, tasks: updater(project.tasks) }
          : project
      )
    );
  }

  async function handleCreateProject(payload: {
    name: string;
    key: string;
    description: string;
  }) {
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as ProjectItem & { error?: string };
    if (!response.ok) {
      throw new Error(data.error || "Could not create project.");
    }

    const newProject: ProjectItem = {
      ...data,
      tasks: [],
    };
    setProjects((prev) => [...prev, newProject]);
    setActiveProjectId(newProject.id);
  }

  async function handleCreateTask(payload: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    type: TaskType;
    assigneeName: string;
  }) {
    if (!activeProject) return;

    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: activeProject.id,
        ...payload,
      }),
    });

    const data = (await response.json()) as TaskItem & { error?: string };
    if (!response.ok) {
      throw new Error(data.error || "Could not create task.");
    }

    updateProjectTasks(activeProject.id, (tasks) => [...tasks, data]);
  }

  async function handlePatchTask(
    taskId: string,
    patch: {
      title?: string;
      description?: string | null;
      status?: TaskStatus;
      priority?: TaskPriority;
      type?: TaskType;
      assigneeName?: string | null;
    }
  ) {
    if (!activeProject) return;
    const projectId = activeProject.id;

    const response = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });

    const data = (await response.json()) as TaskItem & { error?: string };
    if (!response.ok) {
      throw new Error(data.error || "Could not update task.");
    }

    updateProjectTasks(projectId, (tasks) => {
      const existing = tasks.find((t) => t.id === taskId);
      const statusChanged = existing && existing.status !== data.status;

      if (statusChanged) {
        const moved = applyOptimisticMove(
          tasks,
          taskId,
          data.status,
          data.position
        );
        return moved.map((t) => (t.id === data.id ? data : t));
      }

      return tasks.map((t) => (t.id === data.id ? data : t));
    });
  }

  async function handleDeleteTask(taskId: string) {
    if (!activeProject) return;

    const response = await fetch(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      throw new Error(data.error || "Could not delete task.");
    }

    updateProjectTasks(activeProject.id, (tasks) =>
      tasks.filter((t) => t.id !== taskId)
    );
    setEditingTaskId(null);
  }

  async function handleMoveTask(
    taskId: string,
    targetStatus: TaskStatus,
    targetPosition: number
  ) {
    if (!activeProject) return;
    const projectId = activeProject.id;
    const snapshot = projects;

    setErrorMessage(null);
    updateProjectTasks(projectId, (tasks) =>
      applyOptimisticMove(tasks, taskId, targetStatus, targetPosition)
    );

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          position: targetPosition,
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Failed to persist task move.");
      }
    } catch (err) {
      setProjects(snapshot);
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to move task."
      );
    }
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">
      <Sidebar
        projects={projects}
        activeProjectId={activeProject?.id ?? ""}
        currentUser={currentUser}
        onSelectProject={setActiveProjectId}
        onOpenNewProject={() => setIsNewProjectOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 shrink-0 border-b border-slate-200 bg-white">
          <div className="flex flex-col gap-3 px-4 py-3 sm:px-5 sm:py-4 lg:px-8">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
                  aria-label="Open projects sidebar"
                >
                  <Menu className="h-4 w-4" />
                </button>

                {activeProject ? (
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 sm:text-xs">
                        {activeProject.key}
                      </span>
                      <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-xl">
                        {activeProject.name}
                      </h1>
                    </div>
                    {activeProject.description && (
                      <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
                        {activeProject.description}
                      </p>
                    )}
                  </div>
                ) : (
                  <h1 className="truncate text-base font-semibold text-slate-900 sm:text-xl">
                    No Project Selected
                  </h1>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={!activeProject}
                  onClick={() => setCreateTaskStatus("TODO")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Task</span>
                </button>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void handleMobileLogout()}
                  title={`Logout (${currentUser.name})`}
                  aria-label="Logout"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 lg:hidden cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks, keys, or assignees..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <select
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as TaskPriority | "ALL")
                  }
                  aria-label="Filter by priority"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none sm:px-3 sm:text-sm cursor-pointer"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="URGENT">Urgent</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>

                <div
                  className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
                  role="group"
                  aria-label="View mode toggle"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("board")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer sm:px-3 ${
                      viewMode === "board"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Board</span>
                    <span className="hidden sm:inline">View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer sm:px-3 ${
                      viewMode === "list"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>List</span>
                    <span className="hidden sm:inline">View</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6">
          {errorMessage && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {errorMessage}
              </span>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="rounded p-1 text-rose-500 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {!activeProject ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h2 className="text-base font-semibold text-slate-900">
                No projects available
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Create your first project from the sidebar to get started.
              </p>
              <button
                type="button"
                onClick={() => setIsNewProjectOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                New Project
              </button>
            </div>
          ) : viewMode === "board" ? (
            <BoardView
              tasksByColumn={tasksByColumn}
              allTasks={activeProject.tasks}
              onMoveTask={handleMoveTask}
              onSelectTask={(task) => setEditingTaskId(task.id)}
              onCreateInColumn={(status) => setCreateTaskStatus(status)}
            />
          ) : (
            <ListView
              tasks={filteredTasks}
              onSelectTask={(task) => setEditingTaskId(task.id)}
            />
          )}
        </main>
      </div>

      {isNewProjectOpen && (
        <CreateProjectModal
          onClose={() => setIsNewProjectOpen(false)}
          onCreate={handleCreateProject}
        />
      )}

      {createTaskStatus && activeProject && (
        <CreateTaskModal
          projectKey={activeProject.key}
          initialStatus={createTaskStatus}
          onClose={() => setCreateTaskStatus(null)}
          onCreate={handleCreateTask}
        />
      )}

      {editingTask && (
        <TaskDetailModal
          key={editingTask.id}
          task={editingTask}
          onClose={() => setEditingTaskId(null)}
          onPatch={handlePatchTask}
          onDelete={handleDeleteTask}
        />
      )}
    </div>
  );
}
