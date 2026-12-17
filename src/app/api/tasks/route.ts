import { Prisma } from "@/generated/prisma";
import { NextResponse } from "next/server";
import {
  emptyToUndefined,
  handleApiError,
  HttpError,
  parseJsonBody,
} from "@/lib/api";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTaskSchema, taskQuerySchema } from "@/lib/validations";

export async function GET(request: Request) {
  try {
    const user = await requireCurrentUser();

    const { searchParams } = new URL(request.url);
    const parsed = taskQuerySchema.safeParse({
      projectId: emptyToUndefined(searchParams.get("projectId")),
      status: emptyToUndefined(searchParams.get("status")),
      priority: emptyToUndefined(searchParams.get("priority")),
      search: emptyToUndefined(searchParams.get("search")),
    });

    if (!parsed.success) {
      throw parsed.error;
    }

    const { projectId, status, priority, search } = parsed.data;

    const where: Prisma.TaskWhereInput = {
      project: { userId: user.id },
      ...(projectId ? { projectId } : {}),
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { description: { contains: search, mode: "insensitive" } },
              { issueKey: { contains: search, mode: "insensitive" } },
              { assigneeName: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ position: "asc" }, { issueKey: "asc" }],
    });

    return NextResponse.json(tasks);
  } catch (error) {
    return handleApiError(error, "Failed to load tasks");
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();

    const rawBody = await parseJsonBody(request);
    const parsed = createTaskSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const {
      projectId,
      title,
      description,
      status,
      priority,
      type,
      assigneeName,
      position,
    } = parsed.data;

    const createdTask = await prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({
        where: { id: projectId },
        include: {
          tasks: {
            select: { id: true, issueKey: true, status: true, position: true },
            orderBy: { position: "asc" },
          },
        },
      });

      if (!project) {
        throw new HttpError(404, "Project not found");
      }
      if (project.userId !== user.id) {
        throw new HttpError(403, "Forbidden");
      }

      const prefix = `${project.key}-`;
      const maxExistingNumber = project.tasks.reduce((max, task) => {
        if (!task.issueKey.startsWith(prefix)) return max;
        const num = Number.parseInt(task.issueKey.slice(prefix.length), 10);
        return Number.isFinite(num) && num > max ? num : max;
      }, 0);

      const nextNumber =
        Math.max(project.tasks.length, maxExistingNumber) + 1;
      const issueKey = `${project.key}-${nextNumber}`;

      const columnTasks = project.tasks.filter((t) => t.status === status);
      const targetPosition =
        position !== undefined
          ? Math.min(position, columnTasks.length)
          : columnTasks.length;

      if (targetPosition < columnTasks.length) {
        await tx.task.updateMany({
          where: {
            projectId,
            status,
            position: { gte: targetPosition },
          },
          data: {
            position: { increment: 1 },
          },
        });
      }

      return tx.task.create({
        data: {
          issueKey,
          title,
          description: description ?? null,
          status,
          priority,
          type,
          assigneeName: assigneeName ?? null,
          position: targetPosition,
          projectId: project.id,
        },
      });
    });

    return NextResponse.json(createdTask, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create task");
  }
}
