
import type { ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";

type AppShellProps = {
  children: ReactNode;
  title: string;
  description?: string;
  currentPage?: string;
};

export function AppShell({
  children,
  title,
  description,
  currentPage = "overview",
}: AppShellProps) {
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar currentPage={currentPage} />

      <div className="min-w-0 flex-1">
        <Header title={title} description={description} />

        <main className="mx-auto w-full max-w-[1440px] px-8 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
