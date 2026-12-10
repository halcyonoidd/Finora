
import { AppShell } from "@/components/layout/app-shell";

export default function DashboardPage() {
  return (
    <AppShell
      title="Overview"
      description="A clear view of your financial position."
    >
      <section className="space-y-8">
        <div>
          <p className="text-sm text-[var(--text-secondary)]">
            Welcome to Finora
          </p>

          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.8px]">
            Your finances, clearly organized.
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
            Your financial overview will appear here once your account
            is connected.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {["Total Balance", "Monthly Income", "Monthly Expenses"].map(
            (item) => (
              <div
                key={item}
                className="min-h-[140px] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <p className="text-xs text-[var(--text-secondary)]">
                  {item}
                </p>

                <p className="mt-5 text-sm text-[var(--text-muted)]">
                  Awaiting account data
                </p>
              </div>
            ),
          )}
        </div>
      </section>
    </AppShell>
  );
}
