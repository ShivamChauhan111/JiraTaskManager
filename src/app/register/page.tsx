import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AuthForm from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

async function RegisterGate() {
  await connection();
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  return <AuthForm initialMode="register" />;
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading sign up...
        </div>
      }
    >
      <RegisterGate />
    </Suspense>
  );
}
