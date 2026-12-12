import { LogoutButton } from "./logout-button";

type HeaderProps = {
  title: string;
  description?: string;
};

export function Header({ title, description }: HeaderProps) {
  return (
    <header className="flex min-h-[72px] items-center justify-between border-b border-[var(--border)] px-8">
      <div>
        <h1 className="text-[17px] font-semibold tracking-[-0.4px] text-[var(--text-primary)]">
          {title}
        </h1>

        {description && (
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {description}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span className="hidden text-xs text-[var(--text-muted)] sm:block">
          Personal Finance
        </span>
        <LogoutButton />
      </div>
    </header>
  );
}
