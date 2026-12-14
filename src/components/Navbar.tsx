"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/Logo";

export interface NavbarUser {
  userId: string;
  steamId: string;
  personaName: string;
  avatarUrl: string;
}

interface NavbarProps {
  user: NavbarUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  function handleToggleTheme() {
    const root = document.documentElement;
    const isDark = root.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="font-display ui-link-transition flex items-center gap-2.5 text-[1.15rem] font-semibold tracking-[-0.02em] text-[var(--forest)] hover:text-[var(--crimson)] sm:text-[1.25rem]"
        >
          <Logo className="h-8 w-8 shrink-0" />
          <span>Steam Secret Santa</span>
        </Link>

        <nav aria-label="Navegación principal" className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Cambiar tema"
            className="ui-transition inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text)]"
          >
            <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
            <Moon className="block h-4 w-4 dark:hidden" aria-hidden="true" />
          </button>

          {user ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2.5">
                <img
                  src={user.avatarUrl}
                  alt={user.personaName}
                  className="h-8 w-8 rounded-full border border-[var(--border)] object-cover"
                />
                <span className="text-step-body hidden font-medium text-[var(--text)] sm:inline">
                  {user.personaName}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="text-step-meta ui-transition inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-medium text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{loggingOut ? "Saliendo..." : "Cerrar sesión"}</span>
              </button>
            </div>
          ) : (
            <a
              href="/api/auth/steam/login"
              className="text-step-meta ui-transition inline-flex items-center rounded-md bg-[var(--forest)] px-3.5 py-2 font-medium text-[var(--forest-ink)] hover:bg-[var(--crimson-surface)] hover:text-white"
            >
              Iniciar sesión con Steam
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
