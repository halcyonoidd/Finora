import Link from "next/link";

const navigation = [
  { label: "Overview", href: "/", active: "overview" },
  { label: "Transactions", href: "/transactions", active: "transactions" },
  { label: "Budgets", href: "/budgets", active: "budgets" },
  { label: "Savings Goals", href: "/goals", active: "goals" },
  { label: "Accounts", href: "/accounts", active: "accounts" },
  {
    label: "Archived Accounts",
    href: "/accounts/archived",
    active: "archived-accounts",
  },
  { label: "Categories", href: "/categories", active: "categories" },
];

const secondaryNavigation = [{ label: "Reports" }, { label: "Settings" }];

export function Sidebar({
  currentPage = "overview",
}: {
  currentPage?: string;
}) {
  return (
    <aside className="flex min-h-screen w-[248px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sidebar)]">
      <div className="flex h-[72px] items-center border-b border-[var(--border)] px-7">
        <Link href="/" className="text-[19px] font-semibold tracking-[-0.7px]">
          finora<span className="text-[var(--primary)]">.</span>
        </Link>
      </div>

      <div className="flex-1 px-4 py-8">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[1.5px] text-[var(--text-muted)]">
          Workspace
        </p>

        <nav className="space-y-1">
          {navigation.map((item) => {
            const isActive = item.active === currentPage;

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`block rounded-md border px-3 py-2.5 text-[13px] font-medium transition ${
                  isActive
                    ? "border-[var(--border-subtle)] bg-[var(--surface-raised)] text-white"
                    : "border-transparent text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[1.5px] text-[var(--text-muted)]">
          Manage
        </p>

        <nav className="space-y-1">
          {secondaryNavigation.map((item) => (
            <div
              key={item.label}
              aria-disabled="true"
              className="cursor-default rounded-md px-3 py-2.5 text-[13px] text-[var(--text-muted)]"
            >
              {item.label}
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-[var(--border)] px-6 py-5">
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Personal Workspace
        </p>
        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
          Finora Personal
        </p>
      </div>
    </aside>
  );
}
