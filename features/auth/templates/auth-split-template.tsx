import type { ReactNode } from "react";

export interface AuthSplitTemplateProps {
    heroPanel: ReactNode;
    formPanel: ReactNode;
}

/**
 * Template: Tata letak split-screen untuk halaman autentikasi.
 */
export function AuthSplitTemplate({
    heroPanel,
    formPanel,
}: AuthSplitTemplateProps) {
    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 text-slate-900">
            {heroPanel}
            <main className="relative flex-1 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16 overflow-hidden">
                {/* Dekorasi pendaran cahaya biru lembut di belakang kartu form */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[26rem] w-[26rem] rounded-full bg-blue-600/[0.06] blur-3xl"
                />
                <div className="relative z-10 w-full flex justify-center">
                    {formPanel}
                </div>
            </main>
        </div>
    );
}
