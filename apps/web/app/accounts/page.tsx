
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";

import { AccountList } from "@/components/accounts/account-list";

type Account = {
  id: string;
  name: string;
  type: string;
  currency: string;
  initialBalance: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
};

type AccountBalance = {
  accountId: string;
  accountName: string;
  currency: string;
  initialBalance: string;
  totalIncome: string;
  totalExpense: string;
  totalTransferOut: string;
  totalTransferIn: string;
  balance: string;
};

async function AccountsContent() {
  await io();
  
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

  const accountResponse = await fetch(`${apiUrl}/accounts`, {
    headers,
    cache: "no-store",
  });

  if (accountResponse.status === 401) {
    redirect("/login");
  }

  if (!accountResponse.ok) {
    throw new Error("Unable to load accounts.");
  }

  const accounts: Account[] = await accountResponse.json();

  const balanceResponses = await Promise.all(
    accounts.map((account) =>
      fetch(
        `${apiUrl}/transactions/account/${encodeURIComponent(account.id)}/balance`,
        {
          headers,
          cache: "no-store",
        },
      ),
    ),
  );

  if (balanceResponses.some((response) => response.status === 401)) {
    redirect("/login");
  }

  if (balanceResponses.some((response) => !response.ok)) {
    throw new Error("Unable to load account balances.");
  }

  const balances: AccountBalance[] = await Promise.all(
    balanceResponses.map((response) => response.json()),
  );

  const balanceMap = new Map(
    balances.map((balance) => [balance.accountId, balance]),
  );

  const accountsWithBalances = accounts.map((account) => ({
    ...account,
    balance: balanceMap.get(account.id)?.balance ?? account.initialBalance,
  }));

  return <AccountList accounts={accountsWithBalances} />;
}

export default function AccountsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--background)]">
          <p className="text-sm text-[var(--text-secondary)]">
            Loading accounts...
          </p>
        </main>
      }
    >
      <AccountsContent />
    </Suspense>
  );
}
