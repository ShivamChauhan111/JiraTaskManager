import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import TaskDashboard from "@/components/TaskDashboard";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ProjectItem } from "@/lib/task-meta";

async function DashboardLoader() {
  await connection();

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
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

  return (
    <TaskDashboard
      initialProjects={serializedProjects}
      currentUser={{
        id: user.id,
        name: user.name,
        email: user.email,
      }}
    />
  );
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
