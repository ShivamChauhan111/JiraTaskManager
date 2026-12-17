import { Prisma } from "@/generated/prisma";
import { NextResponse } from "next/server";
import { handleApiError, HttpError, parseJsonBody } from "@/lib/api";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateTaskSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function reindexColumnIds(
  tx: Prisma.TransactionClient,
  orderedIds: string[],
  skipId?: string
) {
  for (let i = 0; i < orderedIds.length; i += 1) {
    if (orderedIds[i] !== skipId) {
      await tx.task.update({
        where: { id: orderedIds[i] },
        data: { position: i },
      });
    }
  }
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          select: { id: true, name: true, key: true, userId: true },
        },
      },
    });

    if (!task) {
      throw new HttpError(404, "Task not found");
    }
    if (task.project.userId !== user.id) {
      throw new HttpError(403, "Forbidden");
    }

    return NextResponse.json({
      ...task,
      project: {
        id: task.project.id,
        name: task.project.name,
        key: task.project.key,
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to load task");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const parsed = updateTaskSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const input = parsed.data;

    const updatedTask = await prisma.$transaction(async (tx) => {
      const existing = await tx.task.findUnique({
        where: { id },
        include: { project: { select: { userId: true } } },
      });
      if (!existing) {
        throw new HttpError(404, "Task not found");
      }
      if (existing.project.userId !== user.id) {
        throw new HttpError(403, "Forbidden");
      }

      const nextStatus = input.status ?? existing.status;
      const statusChanged = nextStatus !== existing.status;
      const positionProvided = input.position !== undefined;

      let nextPosition = existing.position;

      if (statusChanged || positionProvided) {
        if (statusChanged) {
          const sourceRemaining = await tx.task.findMany({
            where: {
              projectId: existing.projectId,
              status: existing.status,
              id: { not: existing.id },
            },
            orderBy: [{ position: "asc" }, { issueKey: "asc" }],
            select: { id: true },
          });
          await reindexColumnIds(
            tx,
            sourceRemaining.map((t) => t.id)
          );
        }

        const targetOthers = await tx.task.findMany({
          where: {
            projectId: existing.projectId,
            status: nextStatus,
            id: { not: existing.id },
          },
          orderBy: [{ position: "asc" }, { issueKey: "asc" }],
          select: { id: true },
        });

        nextPosition = positionProvided
          ? Math.min(input.position!, targetOthers.length)
          : targetOthers.length;

        const targetOrder = targetOthers.map((t) => t.id);
        targetOrder.splice(nextPosition, 0, existing.id);
        await reindexColumnIds(tx, targetOrder, existing.id);
      }

      return tx.task.update({
        where: { id: existing.id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.priority !== undefined ? { priority: input.priority } : {}),
          ...(input.type !== undefined ? { type: input.type } : {}),
          ...(input.assigneeName !== undefined
            ? { assigneeName: input.assigneeName }
            : {}),
          ...(statusChanged || positionProvided
            ? { position: nextPosition }
            : {}),
        },
      });
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    return handleApiError(error, "Failed to update task");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;

    const deleted = await prisma.$transaction(async (tx) => {
      const existing = await tx.task.findUnique({
        where: { id },
        include: { project: { select: { userId: true } } },
      });
      if (!existing) {
        throw new HttpError(404, "Task not found");
      }
      if (existing.project.userId !== user.id) {
        throw new HttpError(403, "Forbidden");
      }

      await tx.task.delete({ where: { id: existing.id } });

      const remaining = await tx.task.findMany({
        where: {
          projectId: existing.projectId,
          status: existing.status,
        },
        orderBy: [{ position: "asc" }, { issueKey: "asc" }],
        select: { id: true },
      });

      await reindexColumnIds(
        tx,
        remaining.map((t) => t.id)
      );

      return existing;
    });

    return NextResponse.json({ deleted: true, id: deleted.id });
  } catch (error) {
    return handleApiError(error, "Failed to delete task");
  }
}
