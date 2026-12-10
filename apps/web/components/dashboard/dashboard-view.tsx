
import { AppShell } from "@/components/layout/app-shell";

type DashboardData = {
  period: {
    start: string;
    end: string;
    timezone: string;
  };
  accounts: {
    accountId: string;
    accountName: string;
    currency: string;
    initialBalance: string;
    totalIncome: string;
    totalExpense: string;
    balance: string;
  }[];
  currencies: {
    currency: string;
    totalBalance: string;
    monthlyIncome: string;
    monthlyExpense: string;
    netCashFlow: string;
  }[];
  recentTransactions: {
    id: string;
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    amount: string;
    currency: string;
    description: string | null;
    occurredAt: string;
    account: {
      name: string;
    };
    category: {
      name: string;
    } | null;
  }[];
};

function formatMoney(amount: string, currency: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function DashboardView({
  data,
}: {
  data: DashboardData;
}) {
  return (
    <AppShell
      title="Overview"
      description="A clear view of your financial position."
    >
      <div className="space-y-8">
        <section>
          <p className="text-sm text-[var(--text-secondary)]">
            Welcome back
          </p>

          <h2 className="mt-1 text-2xl font-semibold tracking-[-0.8px]">
            Your financial overview.
          </h2>

          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Here is what is happening with your money.
          </p>
        </section>

        {data.currencies.length === 0 ? (
          <section className="border border-[var(--border)] bg-[var(--surface)] p-8">
            <h3 className="font-medium">No financial data yet</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Create your first account and transaction to see
              your financial overview.
            </p>
          </section>
        ) : (
          <section className="space-y-5">
            {data.currencies.map((item) => (
              <div key={item.currency}>
                <p className="mb-3 text-xs font-medium text-[var(--text-muted)]">
                  {item.currency} OVERVIEW
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Total Balance
                    </p>

                    <p className="mt-4 text-2xl font-semibold tracking-[-0.8px]">
                      {formatMoney(item.totalBalance, item.currency)}
                    </p>

                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Across your active accounts
                    </p>
                  </div>

                  <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Monthly Income
                    </p>

                    <p className="mt-4 text-2xl font-semibold tracking-[-0.8px] text-[var(--success)]">
                      {formatMoney(item.monthlyIncome, item.currency)}
                    </p>

                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Income received this month
                    </p>
                  </div>

                  <div className="border border-[var(--border)] bg-[var(--surface)] p-5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Monthly Expenses
                    </p>

                    <p className="mt-4 text-2xl font-semibold tracking-[-0.8px]">
                      {formatMoney(item.monthlyExpense, item.currency)}
                    </p>

                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Expenses recorded this month
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-b border-[var(--border)] pb-4">
                  <span className="text-sm text-[var(--text-secondary)]">
                    Net cash flow
                  </span>

                  <span
                    className={`text-sm font-semibold ${
                      Number(item.netCashFlow) >= 0
                        ? "text-[var(--success)]"
                        : "text-[var(--danger)]"
                    }`}
                  >
                    {Number(item.netCashFlow) > 0 ? "+" : ""}
                    {formatMoney(item.netCashFlow, item.currency)}
                  </span>
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="grid grid-cols-1 gap-8 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Your Accounts</h3>
              <span className="text-xs text-[var(--text-muted)]">
                {data.accounts.length} accounts
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {data.accounts.map((account) => (
                <div
                  key={account.accountId}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {account.accountName}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {account.currency}
                    </p>
                  </div>

                  <p className="text-sm font-semibold tabular-nums">
                    {formatMoney(account.balance, account.currency)}
                  </p>
                </div>
              ))}

              {data.accounts.length === 0 && (
                <p className="py-5 text-sm text-[var(--text-muted)]">
                  No accounts available.
                </p>
              )}
            </div>
          </div>

          <div className="xl:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Recent Transactions
              </h3>

              <span className="text-xs text-[var(--text-muted)]">
                Latest activity
              </span>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {data.recentTransactions.map((transaction) => {
                const isIncome = transaction.type === "INCOME";

                return (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {transaction.description || transaction.type}
                      </p>

                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {transaction.category?.name ?? transaction.type}
                        {" · "}
                        {transaction.account.name}
                        {" · "}
                        {formatDate(transaction.occurredAt)}
                      </p>
                    </div>

                    <p
                      className={`shrink-0 text-sm font-semibold tabular-nums ${
                        isIncome
                          ? "text-[var(--success)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatMoney(
                        transaction.amount,
                        transaction.currency,
                      )}
                    </p>
                  </div>
                );
              })}

              {data.recentTransactions.length === 0 && (
                <p className="py-5 text-sm text-[var(--text-muted)]">
                  No recent transactions.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
