import { NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createProjectSchema } from "@/lib/validations";

export async function GET() {
  try {
    const user = await requireCurrentUser();

    const projects = await prisma.project.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return NextResponse.json(projects);
  } catch (error) {
    return handleApiError(error, "Failed to load projects");
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();
    const rawBody = await parseJsonBody(request);
    const parsed = createProjectSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name,
        key: parsed.data.key,
        description: parsed.data.description ?? null,
        userId: user.id,
      },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to create project");
  }
}
