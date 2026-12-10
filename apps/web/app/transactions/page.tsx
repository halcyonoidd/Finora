
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TransactionList } from "@/components/transactions/transaction-list";

type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  isArchived: boolean;
};

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
};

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

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const [transactionResponse, accountResponse, categoryResponse] =
    await Promise.all([
      fetch(`${apiUrl}/transactions`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${apiUrl}/accounts`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${apiUrl}/categories`, {
        headers,
        cache: "no-store",
      }),
    ]);

  if (
    transactionResponse.status === 401 ||
    accountResponse.status === 401 ||
    categoryResponse.status === 401
  ) {
    redirect("/login");
  }

  if (
    !transactionResponse.ok ||
    !accountResponse.ok ||
    !categoryResponse.ok
  ) {
    throw new Error("Unable to load transaction form data.");
  }

  const [transactions, accounts, categories] = await Promise.all([
    transactionResponse.json(),
    accountResponse.json(),
    categoryResponse.json(),
  ]);

  const activeAccounts: Account[] = accounts.filter(
    (account: Account) => !account.isArchived,
  );

  return (
    <TransactionList
      transactions={transactions}
      accounts={activeAccounts}
      categories={categories as Category[]}
    />
  );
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
