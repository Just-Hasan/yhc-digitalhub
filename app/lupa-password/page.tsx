import { LoginHeroPanel, LupaPasswordForm } from "@/features/auth";
import { AuthSplitTemplate } from "@/features/auth";

export default function LupaPasswordPage() {
  return (
    <AuthSplitTemplate
      heroPanel={<LoginHeroPanel />}
      formPanel={<LupaPasswordForm />}
    />
  );
}
