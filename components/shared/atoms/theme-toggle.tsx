"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

/**
 * Atom: Tombol pengalih tema Terang / Gelap yang aman terhadap SSR hydration.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#11284b] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-amber-300",
        className,
      )}
    >
      {mounted ? (
        isDark ? (
          <Sun className="size-[18px] text-amber-400 transition-transform" />
        ) : (
          <Moon className="size-[18px] transition-transform" />
        )
      ) : (
        <Moon className="size-[18px] opacity-60" />
      )}
    </button>
  );
}
