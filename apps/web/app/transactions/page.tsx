
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TransactionList } from "@/components/transactions/transaction-list";

async function TransactionsContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get("finora_access_token")?.value;

  if (!token) {
    redirect("/login");
  }

  const apiUrl = process.env.FINORA_API_URL;

  if (!apiUrl) {
    throw new Error("FINORA_API_URL is not configured.");
  }

  const response = await fetch(`${apiUrl}/transactions`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }

  if (!response.ok) {
    throw new Error("Unable to load transactions.");
  }

  const transactions = await response.json();

  return <TransactionList transactions={transactions} />;
}

export default function TransactionsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--background)]">
          <p className="text-sm text-[var(--text-secondary)]">
            Loading transactions...
          </p>
        </main>
      }
    >
      <TransactionsContent />
    </Suspense>
  );
}
