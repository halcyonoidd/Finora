import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { AuthFrame } from "@/components/auth/auth-frame";
import { LoginForm } from "./login-form";
import { getAuthenticatedUser } from "@/lib/authentication";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Finora account.",
};

type LoginPageProps = {
  searchParams: Promise<{ loggedOut?: string | string[] }>;
};

async function LoginPageContent({ searchParams }: LoginPageProps) {
  await io();
  const [params, user] = await Promise.all([
    searchParams,
    getAuthenticatedUser(),
  ]);

  if (user) redirect("/");
  const notice = params.loggedOut === "1" ? "You have been signed out." : "";

  return (
    <AuthFrame
      title="Welcome back"
      description="Sign in to continue to your account."
      footer={
        <p className="text-center text-xs text-[var(--text-secondary)]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[var(--primary)] transition hover:text-[var(--primary-hover)]"
          >
            Sign up
          </Link>
        </p>
      }
    >
      <LoginForm successMessage={notice} />
    </AuthFrame>
  );
}

export default function LoginPage(props: LoginPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-sm text-[var(--text-muted)]">
          Loading sign in...
        </main>
      }
    >
      <LoginPageContent searchParams={props.searchParams} />
    </Suspense>
  );
}
