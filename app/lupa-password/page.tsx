import { LoginHeroPanel, LupaPasswordForm } from "@/components/organisms";
import { AuthSplitTemplate } from "@/components/templates";

export default function LupaPasswordPage() {
  return (
    <AuthSplitTemplate
      heroPanel={<LoginHeroPanel />}
      formPanel={<LupaPasswordForm />}
    />
  );
}
