
import Link from "next/link";

const navigation = [
  { label: "Overview", active: true },
  { label: "Transactions", active: false },
  { label: "Accounts", active: false },
  { label: "Categories", active: false },
];

const secondaryNavigation = [
  { label: "Reports" },
  { label: "Settings" },
];

export function Sidebar() {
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
          {navigation.map((item) => (
            <div key={item.label}>
              {item.active ? (
                <Link
                  href="/"
                  className="flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3 py-2.5 text-[13px] font-medium text-white"
                  aria-current="page"
                >
                  {item.label}
                </Link>
              ) : (
                <div
                  aria-disabled="true"
                  className="cursor-default rounded-md px-3 py-2.5 text-[13px] text-[var(--text-muted)]"
                >
                  {item.label}
                </div>
              )}
            </div>
          ))}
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
