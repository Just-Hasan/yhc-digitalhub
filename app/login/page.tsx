import { Suspense } from "react";
import { LoginFormCard, LoginHeroPanel } from "@/features/auth";
import { AuthSplitTemplate } from "@/features/auth";

export default function LoginPage() {
  return (
    <AuthSplitTemplate
      heroPanel={<LoginHeroPanel />}
      formPanel={
        <Suspense
          fallback={
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Memuat form autentikasi...
            </div>
          }
        >
          <LoginFormCard />
        </Suspense>
      }
    />
  );
}
