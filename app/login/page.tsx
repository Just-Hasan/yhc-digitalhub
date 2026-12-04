import { LoginFormCard, LoginHeroPanel } from "@/components/organisms";
import { AuthSplitTemplate } from "@/components/templates";

export default function LoginPage() {
    return (
        <AuthSplitTemplate
            heroPanel={<LoginHeroPanel />}
            formPanel={<LoginFormCard />}
        />
    );
}
