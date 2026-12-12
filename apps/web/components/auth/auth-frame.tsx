import type { ReactNode } from "react";

export function AuthFrame({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-6 sm:py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 sm:mb-10">
          <p className="text-[22px] font-semibold tracking-[-1px]">
            finora<span className="text-[var(--primary)]">.</span>
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Personal finance, thoughtfully managed.
          </p>
        </div>

        <section className="border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7">
          <h1 className="text-xl font-semibold tracking-[-0.5px]">{title}</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {description}
          </p>
          <div className="mt-7">{children}</div>
          <div className="mt-6 border-t border-[var(--border)] pt-5">
            {footer}
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
          Your finances. One clear picture.
        </p>
      </div>
    </main>
  );
}
