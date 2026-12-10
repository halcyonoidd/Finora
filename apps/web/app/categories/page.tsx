
import { Suspense } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { CategoryList } from "@/components/categories/category-list";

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

async function CategoriesContent() {
  await io();

  const cookieStore = await cookies();
  const token = cookieStore.get("finora_access_token")?.value;

  if (!token) {
    redirect("/login");
  }

  const apiUrl = process.env.FINORA_API_URL;

  if (!apiUrl) {
    throw new Error("FINORA_API_URL is not configured");
  }

  const response = await fetch(`${apiUrl}/categories`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }

  if (!response.ok) {
    throw new Error("Failed to fetch categories");
  }

  const categories: Category[] = await response.json();

  return <CategoryList categories={categories} />;
}

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[var(--text-muted)]">
          Loading categories...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
