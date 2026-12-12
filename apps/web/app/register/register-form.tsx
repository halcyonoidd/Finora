"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

function backendMessage(data: unknown) {
  if (typeof data !== "object" || data === null || !("message" in data)) {
    return null;
  }
  const message = (data as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === "string")
  ) {
    return message.join(", ");
  }
  return null;
}

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    const preferredCurrency = String(form.get("preferredCurrency") ?? "IDR");

    if (!name) {
      setError("Enter your full name.");
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError("Use a password between 8 and 72 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, preferredCurrency }),
      });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 409) {
          setError(
            "An account with this email already exists. Sign in or use another email.",
          );
        } else {
          setError(backendMessage(data) ?? "Unable to create your account.");
        }
        return;
      }

      window.location.replace("/");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="full-name"
          className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
        >
          Full name
        </label>
        <input
          id="full-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={100}
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)]"
          placeholder="Your name"
        />
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
        >
          Email address
        </label>
        <input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={255}
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)]"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label
          htmlFor="register-password"
          className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
        >
          Password
        </label>
        <input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)]"
          placeholder="At least 8 characters"
        />
      </div>

      <div>
        <label
          htmlFor="confirm-password"
          className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
        >
          Confirm password
        </label>
        <input
          id="confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)]"
          placeholder="Re-enter your password"
        />
      </div>

      <div>
        <label
          htmlFor="preferred-currency"
          className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
        >
          Preferred currency
        </label>
        <select
          id="preferred-currency"
          name="preferredCurrency"
          defaultValue="IDR"
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--primary)]"
        >
          <option value="IDR">IDR — Indonesian Rupiah</option>
          <option value="USD">USD â€” US Dollar</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="text-sm leading-5 text-[var(--danger)]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-2 h-11 w-full rounded-md bg-[var(--primary)] px-4 text-sm font-semibold text-[#06251b] transition hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
