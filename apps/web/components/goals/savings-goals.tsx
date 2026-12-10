"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  HandCoins,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Target,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AppShell } from "@/components/layout/app-shell";
import type { SavingsGoal } from "@/app/goals/page";

type Entry = {
  id: string;
  type: "CONTRIBUTION" | "WITHDRAWAL";
  amount: string;
  currency: string;
  note: string | null;
  createdAt: string;
};

type Filter = "ALL" | "ACTIVE" | "COMPLETED" | "ARCHIVED";

function errorMessage(data: unknown, fallback: string) {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(" ");
  }
  return fallback;
}

function formatMoney(value: string, currency: string) {
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(Number(value));
  } catch {
    return currency + " " + value;
  }
}

function formatDate(value: string | null) {
  if (!value) return "No target date";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00.000Z"));
}

function formatEntryDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function decimalUnits(value: string) {
  const [whole, fraction = ""] = value.split(".");
  return (
    BigInt(whole) * BigInt(10000) + BigInt((fraction + "0000").slice(0, 4))
  );
}

function unitsDecimal(value: bigint) {
  const whole = value / BigInt(10000);
  const fraction = String(value % BigInt(10000))
    .padStart(4, "0")
    .replace(/0+$/, "");
  return fraction ? String(whole) + "." + fraction : String(whole);
}

function statusLabel(status: SavingsGoal["status"]) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function closeOnBackdrop(
  event: React.MouseEvent<HTMLDivElement>,
  close: () => void,
) {
  if (event.target === event.currentTarget) close();
}

export function SavingsGoals({
  initialGoals,
}: {
  initialGoals: SavingsGoal[];
}) {
  const [goals, setGoals] = useState(initialGoals);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [archiveGoal, setArchiveGoal] = useState<SavingsGoal | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  const selectedGoal = goals.find((goal) => goal.id === detailGoalId) ?? null;
  const visibleGoals = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return goals
      .filter((goal) => filter === "ALL" || goal.status === filter)
      .filter(
        (goal) =>
          !normalized ||
          goal.name.toLocaleLowerCase().includes(normalized) ||
          (goal.description ?? "").toLocaleLowerCase().includes(normalized),
      )
      .sort((left, right) => {
        const activeFirst =
          Number(left.status !== "ACTIVE") - Number(right.status !== "ACTIVE");
        return activeFirst || left.name.localeCompare(right.name);
      });
  }, [filter, goals, query]);

  const summaries = useMemo(() => {
    const totals = new Map<
      string,
      { count: number; target: bigint; saved: bigint }
    >();
    for (const goal of goals.filter((item) => item.status !== "ARCHIVED")) {
      const total = totals.get(goal.currency) ?? {
        count: 0,
        target: BigInt(0),
        saved: BigInt(0),
      };
      total.count += 1;
      total.target += decimalUnits(goal.targetAmount);
      total.saved += decimalUnits(goal.currentAmount);
      totals.set(goal.currency, total);
    }
    return Array.from(totals.entries()).sort(([left], [right]) =>
      left.localeCompare(right),
    );
  }, [goals]);

  function openCreate() {
    setEditingGoal(null);
    setFormError("");
    setIsFormOpen(true);
  }

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const targetAmount = String(form.get("targetAmount") ?? "").trim();
    const currency = String(form.get("currency") ?? "")
      .trim()
      .toUpperCase();
    const targetDate = String(form.get("targetDate") ?? "").trim();
    if (!name) return setFormError("Enter a name for this savings goal.");
    if (
      !/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(targetAmount) ||
      Number(targetAmount) <= 0
    ) {
      return setFormError(
        "Enter a positive target with up to 4 decimal places.",
      );
    }
    if (!/^[A-Z]{3}$/.test(currency))
      return setFormError("Enter a 3-letter currency code.");

    setIsSaving(true);
    try {
      const isEditing = editingGoal !== null;
      const response = await fetch(
        isEditing
          ? "/api/savings-goals/" + encodeURIComponent(editingGoal.id)
          : "/api/savings-goals",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            description: description || null,
            targetAmount,
            currency,
            targetDate: targetDate || null,
          }),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(errorMessage(data, "Unable to save this goal."));
      const saved = data as SavingsGoal;
      setGoals((current) => [
        saved,
        ...current.filter((goal) => goal.id !== saved.id),
      ]);
      setIsFormOpen(false);
      setEditingGoal(null);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to save this goal.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmArchive() {
    if (!archiveGoal) return;
    setIsArchiving(true);
    setPageError("");
    try {
      const response = await fetch(
        "/api/savings-goals/" + encodeURIComponent(archiveGoal.id),
        { method: "DELETE" },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(errorMessage(data, "Unable to archive this goal."));
      const archived = data as SavingsGoal;
      setGoals((current) =>
        current.map((goal) => (goal.id === archived.id ? archived : goal)),
      );
      setArchiveGoal(null);
      if (detailGoalId === archived.id) setDetailGoalId(null);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Unable to archive this goal.",
      );
    } finally {
      setIsArchiving(false);
    }
  }

  return (
    <AppShell
      title="Savings Goals"
      description="Build your savings with a clear target and steady progress."
      currentPage="goals"
    >
      <div className="space-y-8">
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Plan for what matters
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
              Make your next goal feel closer.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
              Set a target, record deposits and withdrawals, and see how far
              your savings have come.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 border border-[var(--border)] bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Plus size={16} aria-hidden="true" /> New Goal
          </button>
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
          <section
            aria-label="Savings overview"
            className="grid grid-cols-1 gap-4 xl:grid-cols-2"
          >
            {summaries.map(([currency, summary]) => {
              const target = unitsDecimal(summary.target);
              const saved = unitsDecimal(summary.saved);
              const progress =
                summary.target === BigInt(0)
                  ? 0
                  : Number((summary.saved * BigInt(1000)) / summary.target) /
                    10;
              return (
                <article
                  key={currency}
                  className="border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[1.2px] text-[var(--text-muted)]">
                        {currency} saved
                      </p>
                      <p className="mt-2 text-2xl font-semibold tabular-nums">
                        {formatMoney(saved, currency)}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        toward {formatMoney(target, currency)} across{" "}
                        {summary.count} {summary.count === 1 ? "goal" : "goals"}
                      </p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center border border-[var(--border)] bg-[var(--background)] text-[var(--primary)]">
                      <CircleDollarSign size={19} aria-hidden="true" />
                    </div>
                  </div>
                  <div
                    className="mt-5 h-2 overflow-hidden bg-[var(--surface-raised)]"
                    role="progressbar"
                    aria-label={currency + " savings progress"}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.min(100, Math.round(progress))}
                  >
                    <div
                      className="h-full bg-[var(--primary)] transition-all"
                      style={{ width: Math.min(100, progress) + "%" }}
                    />
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <section>
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h3 className="text-sm font-semibold">Your goals</h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Track each target and manage its savings activity.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="relative block">
                <span className="sr-only">Search goals</span>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search goals"
                  className="w-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--primary)] sm:w-56"
                />
              </label>
              <label>
                <span className="sr-only">Filter goals by status</span>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value as Filter)}
                  className="w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)] sm:w-44"
                >
                  <option value="ALL">All goals</option>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </label>
            </div>
          </div>

          {visibleGoals.length === 0 ? (
            <div className="border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[var(--border)] text-[var(--primary)]">
                <Target size={21} aria-hidden="true" />
              </div>
              <h4 className="mt-4 text-sm font-semibold">
                {goals.length === 0
                  ? "Start with a savings goal"
                  : "No goals match this filter"}
              </h4>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
                {goals.length === 0
                  ? "Choose something you want to save for and give it a target."
                  : "Try another status or search term."}
              </p>
              {goals.length === 0 && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 text-sm font-medium text-[var(--primary)] hover:opacity-80"
                >
                  + Create your first goal
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {visibleGoals.map((goal) => {
                const progress = Math.max(
                  0,
                  Math.min(goal.progressPercentage, 100),
                );
                return (
                  <article
                    key={goal.id}
                    className="border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--primary)]/50"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setDetailGoalId(goal.id)}
                        className="min-w-0 text-left"
                      >
                        <span className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[1.1px] text-[var(--text-muted)]">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor:
                                goal.status === "ACTIVE"
                                  ? "var(--primary)"
                                  : goal.status === "COMPLETED"
                                    ? "var(--success)"
                                    : "var(--text-muted)",
                            }}
                          />
                          {statusLabel(goal.status)}
                        </span>
                        <h4 className="truncate text-base font-semibold">
                          {goal.name}
                        </h4>
                        <p className="mt-1 line-clamp-2 min-h-5 text-xs text-[var(--text-muted)]">
                          {goal.description ||
                            "Keep moving toward your target."}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={"Open " + goal.name + " details"}
                        onClick={() => setDetailGoalId(goal.id)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]"
                      >
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-6 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Saved
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums">
                          {formatMoney(goal.currentAmount, goal.currency)}
                        </p>
                      </div>
                      <p className="text-right text-xs text-[var(--text-muted)]">
                        of {formatMoney(goal.targetAmount, goal.currency)}
                        <br />
                        <span className="font-medium text-[var(--text-secondary)]">
                          {goal.progressPercentage.toLocaleString("id-ID", {
                            maximumFractionDigits: 1,
                          })}
                          %
                        </span>
                      </p>
                    </div>
                    <div
                      className="mt-3 h-2 overflow-hidden bg-[var(--surface-raised)]"
                      role="progressbar"
                      aria-label={goal.name + " progress"}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress)}
                    >
                      <div
                        className="h-full bg-[var(--primary)] transition-all"
                        style={{ width: progress + "%" }}
                      />
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} aria-hidden="true" />
                        {formatDate(goal.targetDate)}
                      </span>
                      <span>
                        {goal.status === "COMPLETED"
                          ? "Target reached"
                          : goal.status === "ARCHIVED"
                            ? "Saved history kept"
                            : formatMoney(goal.remainingAmount, goal.currency) +
                              " to go"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {isFormOpen && (
        <GoalForm
          goal={editingGoal}
          error={formError}
          setError={setFormError}
          saving={isSaving}
          onClose={() => !isSaving && setIsFormOpen(false)}
          onSubmit={saveGoal}
        />
      )}
      {selectedGoal && (
        <GoalDetails
          key={selectedGoal.id}
          goal={selectedGoal}
          onClose={() => setDetailGoalId(null)}
          onEdit={() => {
            setEditingGoal(selectedGoal);
            setFormError("");
            setIsFormOpen(true);
          }}
          onArchive={() => setArchiveGoal(selectedGoal)}
          onGoalUpdate={(updated) =>
            setGoals((current) =>
              current.map((goal) => (goal.id === updated.id ? updated : goal)),
            )
          }
        />
      )}
      {archiveGoal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) =>
            closeOnBackdrop(event, () => !isArchiving && setArchiveGoal(null))
          }
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-goal-title"
            className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <h3 id="archive-goal-title" className="text-lg font-semibold">
              Archive this goal?
            </h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              â€œ{archiveGoal.name}â€ will move to your archived goals. Its
              saved balance and contribution history will remain available.
            </p>
            {pageError && (
              <p
                role="alert"
                className="mt-4 border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]"
              >
                {pageError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3 border-t border-[var(--border)] pt-5">
              <button
                type="button"
                disabled={isArchiving}
                onClick={() => setArchiveGoal(null)}
                className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isArchiving}
                onClick={confirmArchive}
                className="bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isArchiving ? "Archiving..." : "Archive Goal"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function GoalForm({
  goal,
  error,
  setError,
  saving,
  onClose,
  onSubmit,
}: {
  goal: SavingsGoal | null;
  error: string;
  setError: (error: string) => void;
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onMouseDown={(event) => closeOnBackdrop(event, onClose)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-form-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--border)] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[1.2px] text-[var(--text-muted)]">
              Savings plan
            </p>
            <h3 id="goal-form-title" className="mt-1 text-xl font-semibold">
              {goal ? "Edit goal" : "Create a goal"}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border border-[var(--border)] text-[var(--text-secondary)]"
          >
            <X size={16} />
          </button>
        </div>
        <form
          onSubmit={(event) => {
            setError("");
            onSubmit(event);
          }}
          className="space-y-5 p-6"
        >
          <div>
            <label
              htmlFor="goal-name"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Goal name
            </label>
            <input
              id="goal-name"
              name="name"
              required
              maxLength={100}
              defaultValue={goal?.name ?? ""}
              placeholder="e.g. Emergency fund"
              className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="goal-description"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Description{" "}
              <span className="font-normal text-[var(--text-muted)]">
                (optional)
              </span>
            </label>
            <textarea
              id="goal-description"
              name="description"
              maxLength={500}
              rows={3}
              defaultValue={goal?.description ?? ""}
              placeholder="What are you saving for?"
              className="w-full resize-y border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_130px]">
            <div>
              <label
                htmlFor="goal-target"
                className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Target amount
              </label>
              <input
                id="goal-target"
                name="targetAmount"
                type="number"
                required
                min="0.0001"
                max="999999999999999.9999"
                step="0.0001"
                defaultValue={goal?.targetAmount ?? ""}
                placeholder="e.g. 5000000"
                className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>
            <div>
              <label
                htmlFor="goal-currency"
                className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Currency
              </label>
              <input
                id="goal-currency"
                name="currency"
                required
                maxLength={3}
                minLength={3}
                pattern="[A-Za-z]{3}"
                defaultValue={goal?.currency ?? "IDR"}
                className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm uppercase outline-none focus:border-[var(--primary)]"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="goal-date"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Target date{" "}
              <span className="font-normal text-[var(--text-muted)]">
                (optional)
              </span>
            </label>
            <input
              id="goal-date"
              name="targetDate"
              type="date"
              defaultValue={goal?.targetDate ?? ""}
              className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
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
              disabled={saving}
              onClick={onClose}
              className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : goal ? "Save changes" : "Create goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function GoalDetails({
  goal,
  onClose,
  onEdit,
  onArchive,
  onGoalUpdate,
}: {
  goal: SavingsGoal;
  onClose: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onGoalUpdate: (goal: SavingsGoal) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadEntries() {
      setLoading(true);
      try {
        const response = await fetch(
          "/api/savings-goals/" +
            encodeURIComponent(goal.id) +
            "/contributions",
          { signal: controller.signal },
        );
        const data: unknown = await response.json().catch(() => null);
        if (!response.ok)
          throw new Error(
            errorMessage(data, "Unable to load savings history."),
          );
        setEntries(data as Entry[]);
        setError("");
      } catch (issue) {
        if (!controller.signal.aborted)
          setError(
            issue instanceof Error
              ? issue.message
              : "Unable to load savings history.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadEntries();
    return () => controller.abort();
  }, [goal.id]);

  async function recordEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    const form = new FormData(event.currentTarget);
    const amount = String(form.get("amount") ?? "").trim();
    const type = String(form.get("type") ?? "CONTRIBUTION");
    const note = String(form.get("note") ?? "").trim();
    if (
      !/^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      setError("Enter a positive amount with up to 4 decimal places.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(
        "/api/savings-goals/" + encodeURIComponent(goal.id) + "/contributions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, type, note: note || undefined }),
        },
      );
      const data: unknown = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          errorMessage(data, "Unable to record this savings activity."),
        );
      const result = data as { goal: SavingsGoal; contribution: Entry };
      onGoalUpdate(result.goal);
      setEntries((current) => [result.contribution, ...current]);
      formElement.reset();
      const typeField = document.getElementById(
        "entry-type",
      ) as HTMLSelectElement | null;
      if (typeField) typeField.value = "CONTRIBUTION";
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Unable to record this savings activity.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      onMouseDown={(event) => closeOnBackdrop(event, onClose)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-details-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[var(--border)] p-5 sm:p-7">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[1.1px] text-[var(--text-muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    goal.status === "ACTIVE"
                      ? "var(--primary)"
                      : goal.status === "COMPLETED"
                        ? "var(--success)"
                        : "var(--text-muted)",
                }}
              />
              {statusLabel(goal.status)}
            </span>
            <h3
              id="goal-details-title"
              className="mt-2 truncate text-xl font-semibold sm:text-2xl"
            >
              {goal.name}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {goal.description || "Your savings journey, one step at a time."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="ml-4 flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--border)] text-[var(--text-secondary)]"
          >
            <X size={17} />
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Saved so far</p>
              <p className="mt-2 text-lg font-semibold tabular-nums">
                {formatMoney(goal.currentAmount, goal.currency)}
              </p>
            </div>
            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Target</p>
              <p className="mt-2 text-lg font-semibold tabular-nums">
                {formatMoney(goal.targetAmount, goal.currency)}
              </p>
            </div>
            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs text-[var(--text-muted)]">Target date</p>
              <p className="mt-2 text-sm font-semibold">
                {formatDate(goal.targetDate)}
              </p>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Progress</span>
              <span className="font-medium">
                {goal.progressPercentage.toLocaleString("id-ID", {
                  maximumFractionDigits: 1,
                })}
                %
              </span>
            </div>
            <div className="h-2 overflow-hidden bg-[var(--surface-raised)]">
              <div
                className="h-full bg-[var(--primary)]"
                style={{
                  width:
                    Math.min(100, Math.max(0, goal.progressPercentage)) + "%",
                }}
              />
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {goal.status === "COMPLETED"
                ? "You reached your target."
                : goal.status === "ARCHIVED"
                  ? "This goal is archived."
                  : formatMoney(goal.remainingAmount, goal.currency) +
                    " left to reach your target."}
            </p>
          </div>
          <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border border-[var(--border)] p-5">
              <div className="flex items-center gap-2">
                <HandCoins size={17} className="text-[var(--primary)]" />
                <h4 className="text-sm font-semibold">Record activity</h4>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Add money to the goal or record a withdrawal.
              </p>
              {goal.status === "ARCHIVED" ||
              (goal.status === "COMPLETED" &&
                goal.progressPercentage >= 100) ? (
                <p className="mt-5 border border-[var(--border)] bg-[var(--background)] p-3 text-xs leading-5 text-[var(--text-muted)]">
                  {goal.status === "ARCHIVED"
                    ? "Archived goals are read-only."
                    : "This goal is complete. Withdrawals remain available if you need to adjust its balance."}
                </p>
              ) : null}
              {goal.status !== "ARCHIVED" && (
                <form onSubmit={recordEntry} className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="entry-type"
                      className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Activity
                    </label>
                    <select
                      id="entry-type"
                      name="type"
                      defaultValue="CONTRIBUTION"
                      className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                    >
                      <option
                        value="CONTRIBUTION"
                        disabled={goal.status === "COMPLETED"}
                      >
                        Contribution
                      </option>
                      <option value="WITHDRAWAL">Withdrawal</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="entry-amount"
                      className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Amount ({goal.currency})
                    </label>
                    <input
                      id="entry-amount"
                      name="amount"
                      type="number"
                      required
                      min="0.0001"
                      max="999999999999999.9999"
                      step="0.0001"
                      placeholder="0.00"
                      className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="entry-note"
                      className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Note{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="entry-note"
                      name="note"
                      maxLength={250}
                      placeholder="e.g. Monthly savings"
                      className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                    />
                  </div>
                  {error && (
                    <p
                      role="alert"
                      className="border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]"
                    >
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={
                      saving ||
                      (goal.status === "COMPLETED" &&
                        goal.progressPercentage >= 100 &&
                        false)
                    }
                    className="inline-flex w-full items-center justify-center gap-2 bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Check size={15} />
                    )}
                    {saving ? "Saving..." : "Record activity"}
                  </button>
                </form>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold">Activity history</h4>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {goal.contributionCount}{" "}
                    {goal.contributionCount === 1 ? "entry" : "entries"}
                  </p>
                </div>
                <Clock3 size={17} className="text-[var(--text-muted)]" />
              </div>
              {loading ? (
                <div className="flex justify-center py-12 text-[var(--text-muted)]">
                  <LoaderCircle size={20} className="animate-spin" />
                </div>
              ) : entries.length === 0 ? (
                <div className="mt-4 border border-dashed border-[var(--border)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                  No activity recorded yet.
                </div>
              ) : (
                <div className="mt-4 max-h-72 divide-y divide-[var(--border)] overflow-y-auto border-y border-[var(--border)]">
                  {entries.map((entry) => {
                    const isContribution = entry.type === "CONTRIBUTION";
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--background)]"
                            style={{
                              color: isContribution
                                ? "var(--success)"
                                : "var(--danger)",
                            }}
                          >
                            {isContribution ? (
                              <ArrowDownLeft size={15} />
                            ) : (
                              <ArrowUpRight size={15} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium">
                              {isContribution ? "Contribution" : "Withdrawal"}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {entry.note || formatEntryDate(entry.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={
                            "shrink-0 text-xs font-semibold tabular-nums " +
                            (isContribution
                              ? "text-[var(--success)]"
                              : "text-[var(--danger)]")
                          }
                        >
                          {isContribution ? "+" : "âˆ’"}
                          {formatMoney(entry.amount, entry.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={onArchive}
            disabled={goal.status === "ARCHIVED"}
            className="text-xs font-medium text-[var(--danger)] hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Archive goal
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-secondary)]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={onEdit}
              disabled={goal.status === "ARCHIVED"}
              className="inline-flex items-center gap-2 bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Pencil size={14} />
              Edit goal
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
