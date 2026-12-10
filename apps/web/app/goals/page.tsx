import { Suspense } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { SavingsGoals } from "@/components/goals/savings-goals";

export const metadata = { title: "Savings Goals" };

export type SavingsGoal = {
  id: string;
  name: string;
  description: string | null;
  targetAmount: string;
  currentAmount: string;
  remainingAmount: string;
  excessAmount: string;
  currency: string;
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
  targetDate: string | null;
  progressPercentage: number;
  contributionCount: number;
  createdAt: string;
  updatedAt: string;
};

async function GoalsContent() {
  await io();
  const token = (await cookies()).get("finora_access_token")?.value;
  if (!token) redirect("/login");

  const apiUrl = process.env.FINORA_API_URL;
  if (!apiUrl) throw new Error("FINORA_API_URL is not configured.");

  const response = await fetch(apiUrl + "/savings-goals", {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Unable to load savings goals.");

  const goals = (await response.json()) as SavingsGoal[];
  return <SavingsGoals initialGoals={goals} />;
}

export default function GoalsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--background)]">
          <p className="text-sm text-[var(--text-secondary)]">
            Loading savings goals...
          </p>
        </main>
      }
    >
      <GoalsContent />
    </Suspense>
  );
}
