import { Suspense } from "react";
import { LoginFormSkeleton } from "@/components/shared/templates";
import { LoginFormCard, LoginHeroPanel } from "@/features/auth";
import { AuthSplitTemplate } from "@/features/auth";

export default function LoginPage() {
  return (
    <AuthSplitTemplate
      heroPanel={<LoginHeroPanel />}
      formPanel={
        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginFormCard />
        </Suspense>
      }
    />
  );
}
