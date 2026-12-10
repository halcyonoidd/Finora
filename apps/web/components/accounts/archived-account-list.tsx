
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";

type ArchivedAccount = {
  id: string;
  name: string;
  type: string;
  currency: string;
  initialBalance: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

const ACCOUNT_TYPES = [
  { value: "CHECKING", label: "Checking Account" },
  { value: "SAVINGS", label: "Savings Account" },
  { value: "CASH", label: "Cash" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "OTHER", label: "Other" },
];

function formatAccountType(type: string) {
  return (
    ACCOUNT_TYPES.find((item) => item.value === type)?.label ?? type
  );
}

function formatMoney(amount: string, currency: string) {
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toLocaleString("id-ID")}`;
  }
}

export function ArchivedAccountList({
  accounts: initialAccounts,
}: {
  accounts: ArchivedAccount[];
}) {
  const router = useRouter();

  const [accounts, setAccounts] = useState(initialAccounts);
  const [restoringAccount, setRestoringAccount] =
    useState<ArchivedAccount | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState("");

  async function handleRestoreAccount() {
    if (!restoringAccount) return;

    setIsRestoring(true);
    setError("");

    try {
      const response = await fetch(
        `/api/accounts/${encodeURIComponent(restoringAccount.id)}/restore`,
        {
          method: "PATCH",
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to restore account.",
        );
      }

      setAccounts((currentAccounts) =>
        currentAccounts.filter(
          (account) => account.id !== restoringAccount.id,
        ),
      );

      setRestoringAccount(null);
      setError("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setIsRestoring(false);
    }
  }

  return (
    <AppShell
      title="Archived Accounts"
      description="View and restore your archived financial accounts."
      currentPage="archived-accounts"
    >
      <div className="space-y-8">
        {/* PAGE HEADER */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Account management
            </p>

            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
              Archived accounts.
            </h2>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Manage accounts that are no longer active.
            </p>
          </div>

          <Link
            href="/accounts"
            className="inline-flex items-center justify-center border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-white"
          >
            Back to Accounts
          </Link>
        </section>

        {/* SUMMARY */}
        <section className="border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">
            Archived Accounts
          </p>

          <p className="mt-4 text-2xl font-semibold tabular-nums">
            {accounts.length}
          </p>

          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Accounts currently archived
          </p>
        </section>

        {/* ARCHIVED ACCOUNT LIST */}
        <section>
          <div className="mb-4">
            <h3 className="text-sm font-semibold">
              Archived Account List
            </h3>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Restore an account to make it available again.
            </p>
          </div>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-secondary)]">
                    {account.name.slice(0, 2).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {account.name}
                      </p>

                      <span className="border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                        Archived
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {formatAccountType(account.type)}
                      {" · "}
                      {account.currency}
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Initial balance:{" "}
                      {formatMoney(
                        account.initialBalance,
                        account.currency,
                      )}
                    </p>

                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Updated: {account.updatedAt.slice(0, 10)}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setRestoringAccount(account);
                    }}
                    className="border border-[var(--primary)]/30 px-4 py-2 text-xs font-medium text-[var(--primary)] transition hover:bg-[var(--primary)]/10"
                  >
                    Restore
                  </button>
                </div>
              </div>
            ))}

            {accounts.length === 0 && (
              <div className="py-14 text-center">
                <h3 className="text-sm font-medium">
                  No archived accounts
                </h3>

                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Accounts you archive will appear here.
                </p>

                <Link
                  href="/accounts"
                  className="mt-5 inline-block text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Return to Accounts
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* RESTORE CONFIRMATION MODAL */}
      {restoringAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isRestoring
            ) {
              setRestoringAccount(null);
              setError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="restore-account-title"
            className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-5">
              <h3
                id="restore-account-title"
                className="text-lg font-semibold"
              >
                Restore Account
              </h3>

              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Are you sure you want to restore{" "}
                <span className="font-semibold text-white">
                  {restoringAccount.name}
                </span>
                ?
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs leading-5 text-[var(--text-muted)]">
                This account will become active again and will be
                available for new transactions. Its existing
                transaction history will remain preserved.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
              >
                {error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => {
                  setRestoringAccount(null);
                  setError("");
                }}
                className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isRestoring}
                onClick={handleRestoreAccount}
                className="bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRestoring ? "Restoring..." : "Restore Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
