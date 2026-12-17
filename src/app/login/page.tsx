import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

async function LoginGate() {
  await connection();
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  return <AuthForm initialMode="login" />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading sign in...
        </div>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
