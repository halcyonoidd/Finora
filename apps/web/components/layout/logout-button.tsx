"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error("Unable to sign out. Please try again.");
      window.location.replace("/login?loggedOut=1");
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Unable to sign out. Please try again.",
      );
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LogOut size={14} aria-hidden="true" />
        {isLoggingOut ? "Signing out..." : "Log out"}
      </button>
      {error && (
        <p role="alert" className="text-right text-[11px] text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
