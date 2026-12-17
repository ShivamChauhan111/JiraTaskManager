import { Suspense } from "react";
import { connection } from "next/server";
import TaskDashboard from "@/components/TaskDashboard";
import { prisma } from "@/lib/prisma";
import type { ProjectItem } from "@/lib/task-meta";

async function DashboardLoader() {
  await connection();

  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      tasks: {
        orderBy: [{ position: "asc" }, { issueKey: "asc" }],
      },
    },
  });

  const serializedProjects: ProjectItem[] = projects.map((project) => ({
    ...project,
    createdAt: project.createdAt.toISOString(),
  }));

  return <TaskDashboard initialProjects={serializedProjects} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
          Loading workspace...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
