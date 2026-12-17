import { Prisma } from "@/generated/prisma";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Invalid JSON request body");
  }
}

export function formatZodError(error: ZodError) {
  return NextResponse.json(
    {
      error: "Validation failed",
      details: error.issues.map((issue) => ({
        path: issue.path.join(".") || "body",
        message: issue.message,
      })),
    },
    { status: 400 }
  );
}

export function handleApiError(error: unknown, fallbackMessage: string) {
  unstable_rethrow(error);

  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return formatZodError(error);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "A record with that unique value already exists" },
        { status: 409 }
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Requested record was not found" },
        { status: 404 }
      );
    }
    if (error.code === "P2003") {
      return NextResponse.json(
        { error: "Referenced record does not exist" },
        { status: 400 }
      );
    }
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientValidationError
  ) {
    console.error(fallbackMessage, error);
    return NextResponse.json(
      {
        error:
          "Database connection or configuration error. Check DATABASE_URL in .env / hosting environment variables and run `npx prisma db push`.",
      },
      { status: 503 }
    );
  }

  console.error(fallbackMessage, error);
  const message =
    process.env.NODE_ENV !== "production" && error instanceof Error
      ? `${fallbackMessage}: ${error.message}`
      : fallbackMessage;
  return NextResponse.json({ error: message }, { status: 500 });
}

export function emptyToUndefined(value: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
