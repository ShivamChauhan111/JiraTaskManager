import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { HttpError } from "@/lib/api";
import {
  AUTH_COOKIE_NAME,
  signAuthToken,
  TOKEN_MAX_AGE_SECONDS,
  verifyAuthToken,
} from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export { AUTH_COOKIE_NAME, signAuthToken, verifyAuthToken };

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

async function shouldUseSecureCookie(): Promise<boolean> {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.VERCEL) return true;
  const headerStore = await headers();
  const proto = headerStore.get("x-forwarded-proto");
  return proto?.split(",")[0]?.trim() === "https";
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: TOKEN_MAX_AGE_SECONDS,
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();
  cookieStore.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifyAuthToken(token);
  if (!payload) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });
    return user;
  } catch {
    return null;
  }
}

export async function requireCurrentUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new HttpError(401, "Unauthorized");
  }
  return user;
}
