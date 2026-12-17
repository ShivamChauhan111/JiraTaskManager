import { NextResponse } from "next/server";
import { handleApiError, HttpError, parseJsonBody } from "@/lib/api";
import { hashPassword, setAuthCookie, signAuthToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const rawBody = await parseJsonBody(request);
    const parsed = registerSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      throw new HttpError(409, "An account with this email already exists");
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      // Link any unclaimed seeded starter projects to the first registered user
      await tx.project.updateMany({
        where: { userId: null },
        data: { userId: created.id },
      });

      return created;
    });

    const token = await signAuthToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
    await setAuthCookie(token);

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Failed to register user");
  }
}
