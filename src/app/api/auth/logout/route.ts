import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, "Failed to sign out");
  }
}
