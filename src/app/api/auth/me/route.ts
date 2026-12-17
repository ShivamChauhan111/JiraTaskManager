import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error, "Failed to load current user");
  }
}
