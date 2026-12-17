import { NextResponse } from "next/server";
import { handleApiError, parseJsonBody } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { createProjectSchema } from "@/lib/validations";

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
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
