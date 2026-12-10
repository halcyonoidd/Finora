
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type EditableTransaction = {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  description: string | null;
  occurredAt: string;
  category: {
    id: string;
    name: string;
  } | null;
};

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};

type Props = {
  transaction: EditableTransaction;
  categories: Category[];
  onClose: () => void;
};

export function EditTransactionForm({
  transaction,
  categories,
  onClose,
}: Props) {
  const router = useRouter();

  const [amount, setAmount] = useState(transaction.amount);
  const [description, setDescription] = useState(
    transaction.description ?? "",
  );
  const [categoryId, setCategoryId] = useState(
    transaction.category?.id ?? "",
  );
  const [date, setDate] = useState(
    new Date(transaction.occurredAt).toISOString().slice(0, 10),
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const availableCategories = categories.filter(
    (category) => category.type === transaction.type,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (
      !/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      setError("Enter a valid positive amount.");
      return;
    }

    if (description.trim().length === 0) {
      setError("Description cannot be empty when provided.");
      return;
    }

    if (
      transaction.type !== "TRANSFER" &&
      !categoryId
    ) {
      setError("Please select a category.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        amount,
        occurredAt: new Date(`${date}T12:00:00`).toISOString(),
        ...(description.trim()
          ? { description: description.trim() }
          : {}),
        ...(transaction.type !== "TRANSFER"
          ? { categoryId }
          : {}),
      };

      const response = await fetch(
        `/api/transactions/${transaction.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message ?? "Unable to update transaction.",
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-transaction-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 id="edit-transaction-title" className="text-lg font-semibold">
              Edit transaction
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Update the details of this transaction.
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

        <div className="mt-5 border border-[var(--border)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Transaction type</p>
          <p className="mt-1 text-sm font-medium">{transaction.type}</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Type and account cannot be changed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {transaction.type !== "TRANSFER" && (
            <div>
              <label htmlFor="edit-category" className={labelClass}>
                Category
              </label>
              <select
                id="edit-category"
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
            <label htmlFor="edit-amount" className={labelClass}>
              Amount
            </label>
            <input
              id="edit-amount"
              type="number"
              min="0.0001"
              step="0.0001"
              max="999999999999999"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-description" className={labelClass}>
              Description
            </label>
            <input
              id="edit-description"
              type="text"
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-date" className={labelClass}>
              Transaction date
            </label>
            <input
              id="edit-date"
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
              className="h-10 border border-[var(--border)] px-4 text-sm text-[var(--text-secondary)]"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="h-10 bg-[var(--primary)] px-5 text-sm font-semibold text-[#06251b] disabled:opacity-60"
            >
              {loading ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
