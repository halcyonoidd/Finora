
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EditTransactionForm } from "./edit-transaction-form";

type Transaction = {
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

export function TransactionActions({
  transaction,
  categories,
}: {
  transaction: Transaction;
  categories: Category[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete "${transaction.description || transaction.type}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/transactions/${transaction.id}`,
        { method: "DELETE" },
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message ?? "Unable to delete transaction.",
        );
        return;
      }

      router.refresh();
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs text-[var(--text-secondary)] hover:text-[var(--primary)]"
        >
          Edit
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="text-xs text-[var(--text-muted)] hover:text-[var(--danger)] disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-right text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {editing && (
        <EditTransactionForm
          transaction={transaction}
          categories={categories}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
