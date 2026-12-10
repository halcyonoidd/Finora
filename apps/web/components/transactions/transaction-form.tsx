
"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Account = {
  id: string;
  name: string;
  currency: string;
};

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};

type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

type Props = {
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
};

export function TransactionForm({
  accounts,
  categories,
  onClose,
}: Props) {
  const router = useRouter();

  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [destinationAccountId, setDestinationAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const selectedAccount = accounts.find(
    (account) => account.id === accountId,
  );

  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  );

  const destinationAccounts = accounts.filter(
    (account) =>
      account.id !== accountId &&
      account.currency === selectedAccount?.currency,
  );

  function changeType(nextType: TransactionType) {
    setType(nextType);
    setCategoryId("");
    setDestinationAccountId("");
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!accountId) {
      setError("Please select an account.");
      return;
    }

    if (type !== "TRANSFER" && !categoryId) {
      setError("Please select a category.");
      return;
    }

    if (type === "TRANSFER" && !destinationAccountId) {
      setError("Please select a destination account.");
      return;
    }

    if (!/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(amount) || Number(amount) <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        type,
        accountId,
        ...(type === "TRANSFER"
          ? { destinationAccountId }
          : { categoryId }),
        amount,
        description: description.trim(),
        occurredAt: new Date(`${date}T12:00:00`).toISOString(),
      };

      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message ?? "Unable to create transaction.",
        );
        return;
      }

      router.refresh();
      onClose();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 h-11 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]";

  const labelClass =
    "block text-xs font-medium text-[var(--text-secondary)]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2
              id="transaction-form-title"
              className="text-lg font-semibold"
            >
              Add transaction
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Record a financial activity in your account.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close form"
            className="text-lg text-[var(--text-muted)] hover:text-white"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className={labelClass}>Transaction type</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["INCOME", "EXPENSE", "TRANSFER"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => changeType(item)}
                  className={`h-10 border text-xs font-medium transition ${
                    type === item
                      ? "border-[var(--primary)] bg-[var(--surface-raised)] text-[var(--text-primary)]"
                      : "border-[var(--border)] text-[var(--text-muted)] hover:text-white"
                  }`}
                >
                  {item === "INCOME"
                    ? "Income"
                    : item === "EXPENSE"
                      ? "Expense"
                      : "Transfer"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="transaction-account" className={labelClass}>
              {type === "TRANSFER" ? "From account" : "Account"}
            </label>
            <select
              id="transaction-account"
              required
              value={accountId}
              onChange={(event) => {
                setAccountId(event.target.value);
                setDestinationAccountId("");
              }}
              className={inputClass}
            >
              <option value="">Select account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.currency})
                </option>
              ))}
            </select>
          </div>

          {type === "TRANSFER" ? (
            <div>
              <label htmlFor="destination-account" className={labelClass}>
                To account
              </label>
              <select
                id="destination-account"
                required
                value={destinationAccountId}
                onChange={(event) =>
                  setDestinationAccountId(event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select destination account</option>
                {destinationAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.currency})
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Transfers are virtual ledger entries. Both accounts must
                use the same currency.
              </p>
            </div>
          ) : (
            <div>
              <label htmlFor="transaction-category" className={labelClass}>
                Category
              </label>
              <select
                id="transaction-category"
                required
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">Select category</option>
                {availableCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="transaction-amount" className={labelClass}>
              Amount ({selectedAccount?.currency ?? "Currency"})
            </label>
            <input
              id="transaction-amount"
              type="number"
              min="0.0001"
              step="0.0001"
              max="999999999999999"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="transaction-description" className={labelClass}>
              Description
            </label>
            <input
              id="transaction-description"
              type="text"
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. Monthly groceries"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="transaction-date" className={labelClass}>
              Transaction date
            </label>
            <input
              id="transaction-date"
              type="date"
              required
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={inputClass}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[var(--border)] pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="h-10 border border-[var(--border)] px-4 text-sm text-[var(--text-secondary)] hover:text-white"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || accounts.length === 0}
              className="h-10 bg-[var(--primary)] px-5 text-sm font-semibold text-[#06251b] hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {loading ? "Saving..." : "Save transaction"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
