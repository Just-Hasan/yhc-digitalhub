import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/shared/atoms";

export interface AuthSplitTemplateProps {
    heroPanel: ReactNode;
    formPanel: ReactNode;
}

/**
 * Template: Tata letak split-screen untuk desktop dan tampilan terpusat
 * yang ringkas & proporsional untuk mobile (mendukung mode terang & gelap).
 */
export function AuthSplitTemplate({
    heroPanel,
    formPanel,
}: AuthSplitTemplateProps) {
    return (
        <div className="min-h-dvh flex flex-col lg:flex-row bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 text-slate-900 dark:from-[#070d1a] dark:via-[#0b1326] dark:to-[#0f1a33] dark:text-slate-100">
            {heroPanel}
            <main className="relative flex-1 flex flex-col justify-center items-center px-4 py-8 sm:p-10 lg:p-16 overflow-hidden">
                {/* Tombol pengalih mode terang/gelap di pojok kanan atas */}
                <div className="absolute top-3.5 right-3.5 z-20 sm:top-5 sm:right-5">
                    <ThemeToggle />
                </div>

                {/* Dekorasi pendaran cahaya biru lembut di belakang kartu form */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[22rem] w-[22rem] sm:h-[26rem] sm:w-[26rem] rounded-full bg-blue-600/[0.07] dark:bg-blue-500/[0.12] blur-3xl"
                />

                <div className="relative z-10 w-full flex flex-col items-center justify-center">
                    {formPanel}

                    {/* Identitas ringkas yayasan khusus layar mobile (menggantikan hero panjang) */}
                    <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 lg:hidden">
                        Yayasan Hasnur Centre &mdash; Bakti untuk Banua, Bakti untuk Bangsa
                        <br />
                        Barito Kuala &bull; Jakarta
                    </p>
                </div>
            </main>
        </div>
    );
}
