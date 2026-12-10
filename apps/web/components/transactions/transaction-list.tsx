
"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { TransactionForm } from "./transaction-form";
import { TransactionActions } from "./transaction-actions";

type Transaction = {
  id: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: string;
  currency: string;
  description: string | null;
  occurredAt: string;
  account: {
    id: string;
    name: string;
    currency: string;
  };
  destinationAccount: {
    id: string;
    name: string;
    currency: string;
  } | null;
  category: {
    id: string;
    name: string;
    type: string;
  } | null;
};

type FilterType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER";

const filters: { label: string; value: FilterType }[] = [
  { label: "All transactions", value: "ALL" },
  { label: "Income", value: "INCOME" },
  { label: "Expenses", value: "EXPENSE" },
  { label: "Transfers", value: "TRANSFER" },
];

function formatMoney(amount: string, currency: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}


type AccountOption = {
  id: string;
  name: string;
  currency: string;
};

type CategoryOption = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};


function getTransactionLabel(type: FilterType) {
  switch (type) {
    case "INCOME":
      return "Income";
    case "EXPENSE":
      return "Expense";
    case "TRANSFER":
      return "Transfer";
    default:
      return "All transactions";
  }
}

export function TransactionList({
  transactions,
  accounts,
  categories,
}: {
  transactions: Transaction[];
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesType =
        activeFilter === "ALL" || transaction.type === activeFilter;

      const searchableText = [
        transaction.description ?? "",
        transaction.account.name,
        transaction.destinationAccount?.name ?? "",
        transaction.category?.name ?? "",
        transaction.type,
      ]
        .join(" ")
        .toLowerCase();

      return matchesType && searchableText.includes(query);
    });
  }, [transactions, activeFilter, search]);

  const summaries = useMemo(() => {
    return transactions.reduce(
      (result, transaction) => {
        const amount = Number(transaction.amount);

        if (transaction.type === "INCOME") {
          result.income += amount;
        }

        if (transaction.type === "EXPENSE") {
          result.expense += amount;
        }

        return result;
      },
      { income: 0, expense: 0 },
    );
  }, [transactions]);

  const currency = transactions[0]?.currency ?? "IDR";

  return (
    <AppShell
        title="Transactions"
        description="Track and manage your financial activity."
        currentPage="transactions"
    >
      {showForm && (
        <TransactionForm
          accounts={accounts}
          categories={categories}
          onClose={() => setShowForm(false)}
        />
      )}
      <div className="space-y-8">
        <section>
          <h2 className="text-2xl font-semibold tracking-[-0.8px]">
            Transactions
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            A complete record of your income, expenses, and transfers.
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Total Income · All time
            </p>
            <p className="mt-4 text-2xl font-semibold tracking-[-0.6px] text-[var(--success)]">
              {formatMoney(String(summaries.income), currency)}
            </p>
          </div>

          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Total Expenses · All time
            </p>
            <p className="mt-4 text-2xl font-semibold tracking-[-0.6px]">
              {formatMoney(String(summaries.expense), currency)}
            </p>
          </div>
        </section>

        <section>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h3 className="text-sm font-semibold">
                Transaction history
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {filteredTransactions.length} of {transactions.length} transactions
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transactions..."
                aria-label="Search transactions"
                className="h-10 min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm outline-none focus:border-[var(--primary)] sm:w-64"
              />

              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="h-10 rounded-md border border-[var(--border)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                + Add transaction
              </button>
            </div>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto border-b border-[var(--border)]">
            {filters.map((filter) => {
              const active = activeFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActiveFilter(filter.value)}
                  aria-pressed={active}
                  className={`shrink-0 border-b-2 px-3 py-3 text-xs font-medium transition ${
                    active
                      ? "border-[var(--primary)] text-[var(--text-primary)]"
                      : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--border)] text-[10px] font-semibold uppercase tracking-[1px] text-[var(--text-muted)]">
                  <th className="py-4 pr-4">Description</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Account</th>
                  <th className="px-4 py-4">Date</th>
                  <th className="py-4 pl-4 text-right">Amount</th>
                  <th className="py-4 pl-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border)]">
                {filteredTransactions.map((transaction) => {
                  const isIncome = transaction.type === "INCOME";
                  const isTransfer = transaction.type === "TRANSFER";

                  return (
                    <tr
                      key={transaction.id}
                      className="transition hover:bg-[var(--surface)]"
                    >
                      <td className="py-4 pr-4">
                        <p className="text-sm font-medium">
                          {transaction.description || getTransactionLabel(transaction.type)}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {getTransactionLabel(transaction.type)}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-[var(--text-secondary)]">
                        {transaction.category?.name ?? "—"}
                      </td>

                      <td className="px-4 py-4 text-sm text-[var(--text-secondary)]">
                        <p>{transaction.account.name}</p>
                        {isTransfer && transaction.destinationAccount && (
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            To {transaction.destinationAccount.name}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 text-sm text-[var(--text-secondary)]">
                        {formatDate(transaction.occurredAt)}
                      </td>

                      <td className="py-4 pl-4 text-right">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            isIncome
                              ? "text-[var(--success)]"
                              : "text-[var(--text-primary)]"
                          }`}
                        >
                          {isIncome ? "+" : isTransfer ? "↔ " : "−"}
                          {formatMoney(transaction.amount, transaction.currency)}
                        </span>
                      </td>
                      <td className="py-4 pl-4 text-right">
                        <TransactionActions
                          transaction={transaction}
                          categories={categories}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredTransactions.length === 0 && (
              <div className="border-b border-[var(--border)] py-12 text-center">
                <p className="text-sm font-medium">
                  No transactions found
                </p>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Try another search term or transaction filter.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
