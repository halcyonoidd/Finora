
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";

type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  initialBalance: string;
  balance: string;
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

function formatAccountType(type: string) {
  return (
    ACCOUNT_TYPES.find((item) => item.value === type)?.label ?? type
  );
}

export function AccountList({
  accounts: initialAccounts,
}: {
  accounts: Account[];
}) {
  const router = useRouter();

  const [accounts, setAccounts] = useState(initialAccounts);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [archivingAccount, setArchivingAccount] = useState<Account | null>(
    null,
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setAccounts(initialAccounts);
  }, [initialAccounts]);

  const groupedBalances = accounts.reduce<Record<string, number>>(
    (result, account) => {
      result[account.currency] =
        (result[account.currency] ?? 0) + Number(account.balance);

      return result;
    },
    {},
  );

  // CREATE ACCOUNT
  async function handleCreateAccount(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);

    const name = String(formData.get("name") ?? "").trim();
    const type = String(formData.get("type") ?? "");
    const currency = String(formData.get("currency") ?? "")
      .trim()
      .toUpperCase();
    const initialBalance = String(
      formData.get("initialBalance") ?? "0",
    ).trim();

    if (!name) {
      setError("Account name is required.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      setError("Currency must be a valid three-letter code, such as IDR.");
      return;
    }

    if (!/^-?\d{1,15}(\.\d{1,4})?$/.test(initialBalance)) {
      setError("Please enter a valid initial balance.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          type,
          currency,
          initialBalance,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to create account.",
        );
      }

      setIsModalOpen(false);
      setError("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // UPDATE ACCOUNT
  async function handleUpdateAccount(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!editingAccount) return;

    setError("");

    const formData = new FormData(event.currentTarget);

    const name = String(formData.get("name") ?? "").trim();
    const type = String(formData.get("type") ?? "");
    const initialBalance = String(
      formData.get("initialBalance") ?? "",
    ).trim();

    if (!name) {
      setError("Account name is required.");
      return;
    }

    if (!/^-?\d{1,15}(\.\d{1,4})?$/.test(initialBalance)) {
      setError("Please enter a valid initial balance.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/accounts/${encodeURIComponent(editingAccount.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            type,
            initialBalance,
          }),
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to update account.",
        );
      }

      setEditingAccount(null);
      setError("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ARCHIVE ACCOUNT
  async function handleArchiveAccount() {
    if (!archivingAccount) return;

    setIsArchiving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/accounts/${encodeURIComponent(archivingAccount.id)}/archive`,
        {
          method: "PATCH",
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to archive account.",
        );
      }

      setAccounts((currentAccounts) =>
        currentAccounts.filter(
          (account) => account.id !== archivingAccount.id,
        ),
      );

      setArchivingAccount(null);
      setError("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setIsArchiving(false);
    }
  }

  return (
    <AppShell
      title="Accounts"
      description="Manage your financial accounts and balances."
      currentPage="accounts"
    >
      <div className="space-y-8">
        {/* PAGE HEADER */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Financial management
            </p>

            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
              Your accounts.
            </h2>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Monitor and manage all your financial accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setError("");
              setIsModalOpen(true);
            }}
            className="border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--surface)]"
          >
            + Add Account
          </button>
        </section>

        {/* ACCOUNT SUMMARY */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Active Accounts
            </p>

            <p className="mt-4 text-2xl font-semibold tracking-[-0.8px] tabular-nums">
              {accounts.length}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Accounts currently in use
            </p>
          </div>

          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Total Balance
            </p>

            <div className="mt-3 space-y-1">
              {Object.entries(groupedBalances).length > 0 ? (
                Object.entries(groupedBalances).map(
                  ([currency, amount]) => (
                    <p
                      key={currency}
                      className="text-xl font-semibold tracking-[-0.6px] tabular-nums"
                    >
                      {formatMoney(String(amount), currency)}
                    </p>
                  ),
                )
              ) : (
                <p className="text-2xl font-semibold">—</p>
              )}
            </div>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Across your active accounts, grouped by currency
            </p>
          </div>
        </section>

        {/* ACCOUNT LIST */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">All Accounts</h3>

              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Your current account overview
              </p>
            </div>

            <span className="text-xs text-[var(--text-muted)]">
              {accounts.length} accounts
            </span>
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
                    <p className="truncate text-sm font-medium">
                      {account.name}
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {formatAccountType(account.type)}
                      {" · "}
                      {account.currency}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 sm:justify-end">
                  <div className="sm:text-right">
                    <p className="text-base font-semibold tabular-nums">
                      {formatMoney(account.balance, account.currency)}
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Current balance
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setEditingAccount(account);
                      }}
                      className="border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-white"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setArchivingAccount(account);
                      }}
                      className="border border-[var(--danger)]/30 px-3 py-2 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/10"
                    >
                      Archive
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {accounts.length === 0 && (
              <div className="py-12 text-center">
                <h3 className="text-sm font-medium">
                  No accounts yet
                </h3>

                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Create your first account to start tracking your finances.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ARCHIVE ACCOUNT MODAL */}
      {archivingAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isArchiving
            ) {
              setArchivingAccount(null);
              setError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-account-title"
            className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-5">
              <h3
                id="archive-account-title"
                className="text-lg font-semibold"
              >
                Archive Account
              </h3>

              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Are you sure you want to archive{" "}
                <span className="font-semibold text-white">
                  {archivingAccount.name}
                </span>
                ?
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs leading-5 text-[var(--text-muted)]">
                This account will be removed from your active accounts.
                Its existing transaction history will be preserved.
                You cannot use this account for new transactions while
                it is archived.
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
                disabled={isArchiving}
                onClick={() => {
                  setArchivingAccount(null);
                  setError("");
                }}
                className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isArchiving}
                onClick={handleArchiveAccount}
                className="bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isArchiving ? "Archiving..." : "Archive Account"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ACCOUNT MODAL */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isSubmitting
            ) {
              setEditingAccount(null);
              setError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-account-title"
            className="w-full max-w-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3
                  id="edit-account-title"
                  className="text-lg font-semibold"
                >
                  Edit Account
                </h3>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Update your account information.
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setEditingAccount(null);
                  setError("");
                }}
                className="text-xl text-[var(--text-muted)] hover:text-white"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form
              key={editingAccount.id}
              onSubmit={handleUpdateAccount}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="edit-account-name"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Account Name
                </label>

                <input
                  id="edit-account-name"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  defaultValue={editingAccount.name}
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-account-type"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Account Type
                </label>

                <select
                  id="edit-account-type"
                  name="type"
                  required
                  defaultValue={editingAccount.type}
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  {ACCOUNT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-account-currency"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Currency
                </label>

                <input
                  id="edit-account-currency"
                  type="text"
                  value={editingAccount.currency}
                  readOnly
                  className="w-full cursor-not-allowed border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-3 text-sm text-[var(--text-muted)]"
                />

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Currency cannot be changed after account creation.
                </p>
              </div>

              <div>
                <label
                  htmlFor="edit-account-balance"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Initial Balance
                </label>

                <input
                  id="edit-account-balance"
                  name="initialBalance"
                  type="number"
                  required
                  step="0.0001"
                  defaultValue={editingAccount.initialBalance}
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm tabular-nums outline-none focus:border-[var(--primary)]"
                />

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Updating this value will recalculate the current balance.
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
                >
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[var(--border)] pt-5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setEditingAccount(null);
                    setError("");
                  }}
                  className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD ACCOUNT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isSubmitting
            ) {
              setIsModalOpen(false);
              setError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-modal-title"
            className="w-full max-w-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3
                  id="account-modal-title"
                  className="text-lg font-semibold"
                >
                  Add Account
                </h3>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Create a new financial account.
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setIsModalOpen(false);
                  setError("");
                }}
                className="text-xl text-[var(--text-muted)] hover:text-white"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleCreateAccount}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="account-name"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Account Name
                </label>

                <input
                  id="account-name"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g. Personal Savings"
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none transition focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="account-type"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Account Type
                </label>

                <select
                  id="account-type"
                  name="type"
                  required
                  defaultValue="CHECKING"
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  {ACCOUNT_TYPES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="account-currency"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Currency
                </label>

                <input
                  id="account-currency"
                  name="currency"
                  type="text"
                  required
                  minLength={3}
                  maxLength={3}
                  pattern="[A-Za-z]{3}"
                  defaultValue="IDR"
                  placeholder="IDR"
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm uppercase outline-none focus:border-[var(--primary)]"
                />

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Enter a three-letter currency code, e.g. IDR, USD, CNY.
                </p>
              </div>

              <div>
                <label
                  htmlFor="account-balance"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Initial Balance
                </label>

                <input
                  id="account-balance"
                  name="initialBalance"
                  type="number"
                  required
                  step="0.0001"
                  defaultValue="0"
                  placeholder="0"
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm tabular-nums outline-none focus:border-[var(--primary)]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
                >
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[var(--border)] pt-5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setIsModalOpen(false);
                    setError("");
                  }}
                  className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
