
import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Finora account.",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-10">
          <p className="text-[22px] font-semibold tracking-[-1px]">
            finora<span className="text-[var(--primary)]">.</span>
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Personal finance, thoughtfully managed.
          </p>
        </div>

        <div className="border border-[var(--border)] bg-[var(--surface)] p-7">
          <h1 className="text-xl font-semibold tracking-[-0.5px]">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in to continue to your account.
          </p>

          <div className="mt-8">
            <LoginForm />
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
          Your finances. One clear picture.
        </p>
      </div>
    </main>
  );
}
