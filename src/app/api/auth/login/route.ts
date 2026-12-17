import { NextResponse } from "next/server";
import { handleApiError, HttpError, parseJsonBody } from "@/lib/api";
import { setAuthCookie, signAuthToken, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const rawBody = await parseJsonBody(request);
    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { email, password } = parsed.data;

    const userRecord = await prisma.user.findUnique({
      where: { email },
    });

    if (!userRecord) {
      throw new HttpError(401, "Invalid email or password");
    }

    const valid = await verifyPassword(password, userRecord.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Invalid email or password");
    }

    const token = await signAuthToken({
      sub: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
    });
    await setAuthCookie(token);

    return NextResponse.json({
      user: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        createdAt: userRecord.createdAt,
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to sign in");
  }
}
