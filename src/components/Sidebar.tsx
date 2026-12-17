"use client";

import { FolderKanban, Layers, Plus, X } from "lucide-react";
import type { ProjectItem } from "@/lib/task-meta";

interface SidebarProps {
  projects: ProjectItem[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onOpenNewProject: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  projects,
  activeProjectId,
  onSelectProject,
  onOpenNewProject,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Layers className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                Acme Workspace
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Software Engineering
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Projects
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              {projects.length}
            </span>
          </div>

          <nav className="space-y-1" aria-label="Projects">
            {projects.map((project) => {
              const isActive = project.id === activeProjectId;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    onSelectProject(project.id);
                    onCloseMobile();
                  }}
                  className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition cursor-pointer ${
                    isActive
                      ? "bg-blue-600/15 text-white ring-1 ring-inset ring-blue-500/40"
                      : "text-slate-300 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FolderKanban
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? "text-blue-400"
                          : "text-slate-500 group-hover:text-slate-300"
                      }`}
                    />
                    <span className="truncate font-medium">{project.name}</span>
                  </span>

                  <span
                    className={`ml-2 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      isActive
                        ? "bg-blue-500/20 text-blue-300"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {project.key}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={() => {
                onOpenNewProject();
                onCloseMobile();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-blue-500/60 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-blue-400" />
              New Project
            </button>
          </div>
        </div>

        <div className="border-t border-slate-800/80 px-4 py-3 text-[11px] text-slate-500">
          SQLite + Prisma Board
        </div>
      </aside>
    </>
  );
}
