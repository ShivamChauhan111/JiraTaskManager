import { jwtVerify, SignJWT } from "jose";

export const AUTH_COOKIE_NAME = "task_manager_token";
export const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const LOCAL_DEV_SECRET = "local-dev-jwt-secret-change-in-production";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  name: string;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "JWT_SECRET is not set; using local fallback secret. Set JWT_SECRET in production."
      );
    }
    return new TextEncoder().encode(LOCAL_DEV_SECRET);
  }
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(
  payload: AuthTokenPayload
): Promise<string> {
  return new SignJWT({ email: payload.email, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifyAuthToken(
  token: string
): Promise<AuthTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    return null;
  }
}
