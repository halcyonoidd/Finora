
"use client";

import {
  Briefcase,
  Wallet,
  Utensils,
  House,
  ShoppingBag,
  Car,
  Tag,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
  _count: {
    transactions: number;
    budgets: number;
  };
};

type CategoryFilter = "ALL" | "INCOME" | "EXPENSE";

const FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "INCOME", label: "Income" },
  { value: "EXPENSE", label: "Expense" },
];

const CATEGORY_ICONS = {
  briefcase: Briefcase,
  wallet: Wallet,
  utensils: Utensils,
  house: House,
  "shopping-bag": ShoppingBag,
  car: Car,
} as const;

function CategoryIcon({
  name,
  color,
}: {
  name: string | null;
  color: string | null;
}) {
  const normalizedName = name?.toLowerCase().trim() ?? "";

  const Icon =
    CATEGORY_ICONS[
      normalizedName as keyof typeof CATEGORY_ICONS
    ] ?? Tag;

  return (
    <Icon
      size={19}
      strokeWidth={1.8}
      aria-hidden="true"
      style={{
        color: color || "var(--text-secondary)",
      }}
    />
  );
}

export function CategoryList({
  categories: initialCategories,
}: {
  categories: Category[];
}) {
  const router = useRouter();

  const [categories, setCategories] = useState(initialCategories);
  const [filter, setFilter] = useState<CategoryFilter>("ALL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] =
    useState<Category | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  const filteredCategories = useMemo(() => {
    if (filter === "ALL") return categories;

    return categories.filter(
      (category) => category.type === filter,
    );
  }, [categories, filter]);

  const incomeCount = categories.filter(
    (category) => category.type === "INCOME",
  ).length;

  const expenseCount = categories.filter(
    (category) => category.type === "EXPENSE",
  ).length;

  function openCreateModal() {
    setEditingCategory(null);
    setError("");
    setIsModalOpen(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setError("");
    setIsModalOpen(true);
  }

  function closeFormModal() {
    if (isSubmitting) return;

    setIsModalOpen(false);
    setEditingCategory(null);
    setError("");
  }

  async function handleSubmitCategory(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);

    const name = String(formData.get("name") ?? "").trim();
    const type = String(formData.get("type") ?? "") as
      | "INCOME"
      | "EXPENSE";
    const icon = String(formData.get("icon") ?? "").trim();
    const color = String(formData.get("color") ?? "").trim();

    if (!name) {
      setError("Category name is required.");
      return;
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      setError("Please select a valid category type.");
      return;
    }

    setIsSubmitting(true);

    try {
      const isEditing = editingCategory !== null;

      const response = await fetch(
        isEditing
          ? `/api/categories/${encodeURIComponent(editingCategory.id)}`
          : "/api/categories",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            type,
            icon: icon || undefined,
            color: color || undefined,
          }),
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to save category.",
        );
      }

      setIsModalOpen(false);
      setEditingCategory(null);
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

  async function handleDeleteCategory() {
    if (!deletingCategory) return;

    setIsDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/categories/${encodeURIComponent(deletingCategory.id)}`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ?? "Unable to delete category.",
        );
      }

      setCategories((current) =>
        current.filter(
          (category) => category.id !== deletingCategory.id,
        ),
      );

      setDeletingCategory(null);
      setError("");

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AppShell
      title="Categories"
      description="Organize your income and expenses."
      currentPage="categories"
    >
      <div className="space-y-8">
        {/* PAGE HEADER */}
        <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Financial management
            </p>

            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
              Your categories.
            </h2>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Manage how your financial activity is organized.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--surface)]"
          >
            + Add Category
          </button>
        </section>

        {/* SUMMARY */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Total Categories
            </p>

            <p className="mt-4 text-2xl font-semibold tracking-[-0.8px] tabular-nums">
              {categories.length}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              All available categories
            </p>
          </div>

          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Income Categories
            </p>

            <p className="mt-4 text-2xl font-semibold tracking-[-0.8px] tabular-nums">
              {incomeCount}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Categories for incoming money
            </p>
          </div>

          <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Expense Categories
            </p>

            <p className="mt-4 text-2xl font-semibold tracking-[-0.8px] tabular-nums">
              {expenseCount}
            </p>

            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Categories for outgoing money
            </p>
          </div>
        </section>

        {/* CATEGORY LIST */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold">
                All Categories
              </h3>

              <p className="mt-1 text-xs text-[var(--text-muted)]">
                View and manage your category list.
              </p>
            </div>

            <div className="flex w-fit border border-[var(--border)] bg-[var(--surface)] p-1">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                  className={`px-4 py-2 text-xs font-medium transition ${
                    filter === item.value
                      ? "bg-[var(--surface-raised)] text-white"
                      : "text-[var(--text-muted)] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {filteredCategories.map((category) => {
              const transactionCount =
                category._count?.transactions ?? 0;

              const budgetCount = category._count?.budgets ?? 0;
              const isUsed = transactionCount > 0 || budgetCount > 0;

              return (
                <div
                  key={category.id}
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--border)] bg-[var(--surface)]">
                      <CategoryIcon
                        name={category.icon}
                        color={category.color}
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {category.name}
                      </p>

                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`text-xs ${
                            category.type === "INCOME"
                              ? "text-[var(--primary)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {category.type === "INCOME"
                            ? "Income"
                            : "Expense"}
                        </span>

                        {isUsed && (
                          <>
                            <span className="text-xs text-[var(--text-muted)]">
                              ·
                            </span>

                            <span className="text-xs text-[var(--text-muted)]">
                              In use
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-sm font-medium tabular-nums">
                        {transactionCount}
                      </p>

                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Transactions
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(category)}
                        className="border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-raised)] hover:text-white"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={isUsed}
                        title={
                          isUsed
                            ? "This category is used by transactions or budgets and cannot be deleted."
                            : "Delete category"
                        }
                        onClick={() => {
                          setError("");
                          setDeletingCategory(category);
                        }}
                        className="border border-[var(--danger)]/30 px-3 py-2 text-xs font-medium text-[var(--danger)] transition hover:bg-[var(--danger)]/10 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredCategories.length === 0 && (
              <div className="py-12 text-center">
                <h3 className="text-sm font-medium">
                  No categories found
                </h3>

                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  {filter === "ALL"
                    ? "Create your first category to organize your finances."
                    : `You do not have any ${
                        filter === "INCOME" ? "income" : "expense"
                      } categories yet.`}
                </p>

                {filter === "ALL" && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-4 text-sm font-medium text-[var(--primary)] hover:opacity-80"
                  >
                    + Create Category
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="mt-3 text-xs text-[var(--text-muted)]">
            {filteredCategories.length}{" "}
            {filteredCategories.length === 1
              ? "category"
              : "categories"}
            {" shown"}
          </p>
        </section>
      </div>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isSubmitting
            ) {
              closeFormModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-modal-title"
            className="w-full max-w-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h3
                  id="category-modal-title"
                  className="text-lg font-semibold"
                >
                  {editingCategory ? "Edit Category" : "Add Category"}
                </h3>

                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {editingCategory
                    ? "Update your category information."
                    : "Create a category for your financial activity."}
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={closeFormModal}
                className="text-xl text-[var(--text-muted)] hover:text-white disabled:opacity-50"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form
              key={editingCategory?.id ?? "new-category"}
              onSubmit={handleSubmitCategory}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="category-name"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Category Name
                </label>

                <input
                  id="category-name"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  defaultValue={editingCategory?.name ?? ""}
                  placeholder="e.g. Groceries, Freelance"
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none transition focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="category-type"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Category Type
                </label>

                <select
                  id="category-type"
                  name="type"
                  required
                  defaultValue={editingCategory?.type ?? "EXPENSE"}
                  disabled={
                    !!editingCategory &&
                    (editingCategory._count.transactions > 0 || editingCategory._count.budgets > 0)
                  }
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="INCOME">Income</option>
                  <option value="EXPENSE">Expense</option>
                </select>

                {editingCategory &&
                  (editingCategory._count.transactions > 0 || editingCategory._count.budgets > 0) && (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Type cannot be changed because this category is
                      already used by transactions or budgets.
                    </p>
                  )}
              </div>

              <div>
                <label
                  htmlFor="category-icon"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Icon
                </label>

                <select
                  id="category-icon"
                  name="icon"
                  defaultValue={editingCategory?.icon ?? "tag"}
                  className="w-full border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-sm outline-none focus:border-[var(--primary)]"
                >
                  <option value="briefcase">Briefcase</option>
                  <option value="wallet">Wallet</option>
                  <option value="utensils">Food / Restaurant</option>
                  <option value="house">Housing</option>
                  <option value="shopping-bag">Shopping</option>
                  <option value="car">Transportation</option>
                  <option value="tag">General</option>
                </select>

                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Choose an icon to represent this category.
                </p>
              </div>

              <div>
                <label
                  htmlFor="category-color"
                  className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Category Color
                </label>

                <div className="flex items-center gap-3">
                  <input
                    id="category-color"
                    name="color"
                    type="color"
                    defaultValue={editingCategory?.color || "#10B981"}
                    className="h-11 w-14 cursor-pointer border border-[var(--border)] bg-[var(--background)] p-1"
                  />

                  <span className="text-xs text-[var(--text-muted)]">
                    Used to visually identify this category.
                  </span>
                </div>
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
                  onClick={closeFormModal}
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
                    : editingCategory
                      ? "Save Changes"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isDeleting
            ) {
              setDeletingCategory(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
          >
            <div className="mb-5">
              <h3
                id="delete-category-title"
                className="text-lg font-semibold"
              >
                Delete Category
              </h3>

              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-white">
                  {deletingCategory.name}
                </span>
                ?
              </p>
            </div>

            <div className="border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-xs leading-5 text-[var(--text-muted)]">
                This action cannot be undone. Only categories that
                are not used by transactions or budgets can be deleted.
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
                disabled={isDeleting}
                onClick={() => {
                  setDeletingCategory(null);
                  setError("");
                }}
                className="border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteCategory}
                className="bg-[var(--danger)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
