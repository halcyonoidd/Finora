"use client";

import { Car, House, ShoppingBag, Tag, Utensils, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";

type Budget = {
  id: string;
  categoryId: string;
  month: string;
  amount: string;
  currency: string;
  spent: string;
  remaining: string;
  percentageUsed: number;
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
  };
};

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};

type Props = {
  budgets: Budget[];
  categories: Category[];
  currencies: string[];
  initialMonth: string;
};

const CATEGORY_ICONS = {
  briefcase: Wallet,
  wallet: Wallet,
  utensils: Utensils,
  house: House,
  home: House,
  "shopping-bag": ShoppingBag,
  car: Car,
} as const;

function formatMoney(value: string | number, currency: string) {
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(value));
  } catch {
    return currency + " " + String(value);
  }
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(month + "-01T00:00:00.000Z"));
}

function compareBudgets(left: Budget, right: Budget) {
  return (
    left.category.name.localeCompare(right.category.name) ||
    left.currency.localeCompare(right.currency)
  );
}

function CategoryIcon({
  name,
  color,
}: {
  name: string | null;
  color: string | null;
}) {
  const normalized = name?.toLowerCase().trim() ?? "";
  const Icon = CATEGORY_ICONS[normalized as keyof typeof CATEGORY_ICONS] ?? Tag;

  return (
    <Icon
      size={19}
      strokeWidth={1.8}
      aria-hidden="true"
      style={{ color: color || "var(--text-secondary)" }}
    />
  );
}

export function BudgetList({
  budgets: initialBudgets,
  categories,
  currencies,
  initialMonth,
}: Props) {
  const [budgets, setBudgets] = useState(initialBudgets);
  const [month, setMonth] = useState(initialMonth);
  const [isLoading, setIsLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);
  const [formError, setFormError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBudgets() {
      setIsLoading(true);
      setPageError("");

      try {
        const response = await fetch(
          "/api/budgets?month=" + encodeURIComponent(month),
          { signal: controller.signal },
        );
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.message ?? "Unable to load budgets.");
        }
        setBudgets((data as Budget[]).sort(compareBudgets));
      } catch (error) {
        if (controller.signal.aborted) return;
        setPageError(
          error instanceof Error ? error.message : "Unable to load budgets.",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadBudgets();
    return () => controller.abort();
  }, [month]);

  const summaries = useMemo(() => {
    const totals = new Map<
      string,
      { count: number; amount: number; spent: number; remaining: number }
    >();

    for (const budget of budgets) {
      const current = totals.get(budget.currency) ?? {
        count: 0,
        amount: 0,
        spent: 0,
        remaining: 0,
      };
      current.count += 1;
      current.amount += Number(budget.amount);
      current.spent += Number(budget.spent);
      current.remaining += Number(budget.remaining);
      totals.set(budget.currency, current);
    }

    return Array.from(totals.entries()).sort(([left], [right]) =>
      left.localeCompare(right),
    );
  }, [budgets]);

  function openCreateForm() {
    setEditingBudget(null);
    setFormError("");
    setIsFormOpen(true);
  }

  function openEditForm(budget: Budget) {
    setEditingBudget(budget);
    setFormError("");
    setIsFormOpen(true);
  }

  function closeForm() {
    if (isSubmitting) return;
    setIsFormOpen(false);
    setEditingBudget(null);
    setFormError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const formData = new FormData(event.currentTarget);
    const categoryId = String(formData.get("categoryId") ?? "");
    const periodMonth = String(formData.get("month") ?? "");
    const amount = String(formData.get("amount") ?? "").trim();
    const currency = String(formData.get("currency") ?? "");

    if (!categories.some((category) => category.id === categoryId)) {
      setFormError("Choose an expense category.");
      return;
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodMonth)) {
      setFormError("Choose a valid budget month.");
      return;
    }
    if (
      !/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      setFormError("Enter a positive amount with up to 4 decimal places.");
      return;
    }
    if (!currencies.includes(currency)) {
      setFormError("Choose a supported currency.");
      return;
    }

    setIsSubmitting(true);

    try {
      const isEditing = editingBudget !== null;
      const response = await fetch(
        isEditing
          ? "/api/budgets/" + encodeURIComponent(editingBudget.id)
          : "/api/budgets",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId,
            month: periodMonth,
            amount,
            currency,
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message ?? "Unable to save budget.");
      }

      const savedBudget = data as Budget;
      setBudgets((current) => {
        const withoutSaved = current.filter(
          (budget) => budget.id !== savedBudget.id,
        );
        return savedBudget.month === month
          ? [...withoutSaved, savedBudget].sort(compareBudgets)
          : withoutSaved;
      });
      setIsFormOpen(false);
      setEditingBudget(null);
      setFormError("");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to save budget.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deletingBudget) return;
    setIsDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch(
        "/api/budgets/" + encodeURIComponent(deletingBudget.id),
        { method: "DELETE" },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message ?? "Unable to delete budget.");
      }

      setBudgets((current) =>
        current.filter((budget) => budget.id !== deletingBudget.id),
      );
      setDeletingBudget(null);
      setDeleteError("");
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Unable to delete budget.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell
      title="Budgets"
      description="Plan monthly spending by category and currency."
      currentPage="budgets"
    >
      <div className="space-y-8">
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Financial planning
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
              Your monthly budgets.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
              Track expenses against each category limit. Spending is matched by
              currency and is not converted between currencies.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--surface)]"
          >
            + Add Budget
          </button>
        </section>

        <section className="flex flex-col justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-end">
          <div>
            <label
              htmlFor="budget-month"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Budget period
            </label>
            <input
              id="budget-month"
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
            />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Showing budgets for {formatMonth(month)}.
          </p>
        </section>

        {pageError && (
          <p
            role="alert"
            className="border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
          >
            {pageError}
          </p>
        )}

        {summaries.length > 0 && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {summaries.map(([currency, summary]) => (
              <div
                key={currency}
                className="border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-[1.2px] text-[var(--text-muted)]">
                    {currency} overview
                  </h3>
                  <span className="text-xs text-[var(--text-muted)]">
                    {summary.count}{" "}
                    {summary.count === 1 ? "category" : "categories"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Budgeted
                    </p>
                    <p className="mt-2 text-base font-semibold tabular-nums">
                      {formatMoney(summary.amount, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Spent
                    </p>
                    <p className="mt-2 text-base font-semibold tabular-nums">
                      {formatMoney(summary.spent, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Remaining
                    </p>
                    <p
                      className={
                        "mt-2 text-base font-semibold tabular-nums " +
                        (summary.remaining < 0
                          ? "text-[var(--danger)]"
                          : "text-[var(--success)]")
                      }
                    >
                      {formatMoney(summary.remaining, currency)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        <section>
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold">Category budgets</h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Monthly limits compared with recorded expenses.
              </p>
            </div>
            {isLoading && (
              <p className="text-xs text-[var(--text-muted)]" role="status">
                Loading budgets...
              </p>
            )}
          </div>

          {budgets.length === 0 ? (
            <div className="border-y border-[var(--border)] py-12 text-center">
              <h3 className="text-sm font-medium">No budgets for this month</h3>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Set a category limit to start tracking monthly spending.
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-4 text-sm font-medium text-[var(--primary)] hover:opacity-80"
              >
                + Create a budget
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {budgets.map((budget) => {
                const isOverBudget = Number(budget.remaining) < 0;
                const progress = Math.max(
                  0,
                  Math.min(budget.percentageUsed, 100),
                );
                const categoryColor = isOverBudget
                  ? "var(--danger)"
                  : "var(--primary)";

                return (
                  <article
                    key={budget.id}
                    className="flex flex-col gap-5 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface)]">
                        <CategoryIcon
                          name={budget.category.icon}
                          color={budget.category.color}
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-medium">
                          {budget.category.name}
                        </h4>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {budget.currency} Â· {formatMonth(budget.month)}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 sm:max-w-lg">
                      <div className="mb-2 flex items-baseline justify-between gap-3">
                        <p className="text-sm font-medium tabular-nums">
                          {formatMoney(budget.spent, budget.currency)}
                          <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                            of {formatMoney(budget.amount, budget.currency)}
                          </span>
                        </p>
                        <p
                          className={
                            "shrink-0 text-xs font-medium " +
                            (isOverBudget
                              ? "text-[var(--danger)]"
                              : "text-[var(--text-secondary)]")
                          }
                        >
                          {new Intl.NumberFormat("id-ID", {
                            maximumFractionDigits: 1,
                          }).format(budget.percentageUsed)}
                          %
                        </p>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={budget.category.name + " budget progress"}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(progress)}
                        className="h-2 overflow-hidden bg-[var(--surface-raised)]"
                      >
                        <div
                          className="h-full transition-all"
                          style={{
                            width: progress + "%",
                            backgroundColor: categoryColor,
                          }}
                        />
                      </div>
                      <p
                        className={
                          "mt-2 text-xs " +
                          (isOverBudget
                            ? "text-[var(--danger)]"
                            : "text-[var(--text-muted)]")
                        }
                      >
                        {isOverBudget
                          ? "Over by " +
                            formatMoney(
                              String(Math.abs(Number(budget.remaining))),
                              budget.currency,
                            )
                          : formatMoney(budget.remaining, budget.currency) +
                            " remaining"}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 sm:pl-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(budget)}
                        aria-label={"Edit " + budget.category.name + " budget"}
                        className="border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setDeletingBudget(budget);
                        }}
                        aria-label={
                          "Delete " + budget.category.name + " budget"
                        }
                        className="border border-[var(--danger)]/30 px-3 py-2 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/10"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSubmitting)
              closeForm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-modal-title"
            className="my-auto w-full max-w-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3 id="budget-modal-title" className="text-lg font-semibold">
                  {editingBudget ? "Edit Budget" : "Create Budget"}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Set a monthly limit for an expense category.
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={closeForm}
                aria-label="Close budget form"
                className="text-xl text-[var(--text-muted)] hover:text-white disabled:opacity-50"
              >
                Ã—
              </button>
            </div>

            {categories.length === 0 ? (
              <div className="border border-[var(--border)] bg-[var(--background)] p-4">
                <p className="text-sm text-[var(--text-secondary)]">
                  Create an expense category before setting a budget.
                </p>
                <Link
                  href="/categories"
                  className="mt-3 inline-block text-sm font-medium text-[var(--primary)] hover:opacity-80"
                >
                  Open categories
                </Link>
              </div>
            ) : (
              <form
                key={editingBudget?.id ?? "new-budget"}
                onSubmit={handleSubmit}
                className="space-y-5"
              >
                <div>
                  <label
                    htmlFor="budget-category"
                    className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Expense category
                  </label>
                  <select
                    id="budget-category"
                    name="categoryId"
                    required
                    defaultValue={
                      editingBudget?.categoryId ?? categories[0]?.id
                    }
                    className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="budget-month-input"
                      className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Month
                    </label>
                    <input
                      id="budget-month-input"
                      name="month"
                      type="month"
                      required
                      defaultValue={editingBudget?.month ?? month}
                      className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="budget-currency"
                      className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Currency
                    </label>
                    <select
                      id="budget-currency"
                      name="currency"
                      required
                      defaultValue={
                        editingBudget?.currency ?? currencies[0] ?? "IDR"
                      }
                      className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                    >
                      {currencies.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="budget-amount"
                    className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Monthly limit
                  </label>
                  <input
                    id="budget-amount"
                    name="amount"
                    type="number"
                    required
                    min="0.0001"
                    step="0.0001"
                    defaultValue={editingBudget?.amount ?? ""}
                    placeholder="e.g. 2500000"
                    className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                  />
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    Expenses are counted only when the category and currency
                    match.
                  </p>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex justify-end gap-3 border-t border-[var(--border)] pt-5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={closeForm}
                    className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting
                      ? "Saving..."
                      : editingBudget
                        ? "Save Changes"
                        : "Create Budget"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {deletingBudget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isDeleting) {
              setDeletingBudget(null);
              setDeleteError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-budget-title"
            className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-5">
              <h3 id="delete-budget-title" className="text-lg font-semibold">
                Delete Budget
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Delete the {deletingBudget.category.name} budget for{" "}
                {formatMonth(deletingBudget.month)}?
              </p>
            </div>
            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs leading-5 text-[var(--text-muted)]">
                Only the budget is removed. Your transaction history remains
                unchanged.
              </p>
            </div>

            {deleteError && (
              <p
                role="alert"
                className="mt-4 border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
              >
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setDeletingBudget(null);
                  setDeleteError("");
                }}
                className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete Budget"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
