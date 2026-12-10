
import { Suspense } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { ArchivedAccountList } from "@/components/accounts/archived-account-list";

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

async function ArchivedAccountsContent() {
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

  const response = await fetch(`${apiUrl}/accounts/archived`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }

  if (!response.ok) {
    throw new Error("Unable to load archived accounts.");
  }

  const accounts: Account[] = await response.json();

  return <ArchivedAccountList accounts={accounts} />;
}

export default function ArchivedAccountsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--background)]">
          <p className="text-sm text-[var(--text-secondary)]">
            Loading archived accounts...
          </p>
        </main>
      }
    >
      <ArchivedAccountsContent />
    </Suspense>
  );
}
