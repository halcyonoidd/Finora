import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { AuthFrame } from "@/components/auth/auth-frame";
import { RegisterForm } from "./register-form";
import { getAuthenticatedUser } from "@/lib/authentication";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Finora account.",
};

async function RegisterPageContent() {
  await io();
  if (await getAuthenticatedUser()) redirect("/");

  return (
    <AuthFrame
      title="Create your account"
      description="A clearer view of your finances starts here."
      footer={
        <p className="text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--primary)] transition hover:text-[var(--primary-hover)]"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthFrame>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-sm text-[var(--text-muted)]">
          Loading registration...
        </main>
      }
    >
      <RegisterPageContent />
    </Suspense>
  );
}
