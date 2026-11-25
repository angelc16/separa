import { CaseProvider, CaseSwitch } from "@/components/case";
import { Market, MyPacts } from "@/components/pacts";
import { AppFooter, DemoPanel, Header, OfferForm, Onboarding, SpotCard } from "@/components/sections";

export default function Home() {
  return (
    <CaseProvider>
      <Header />
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
        <Onboarding />
        <MyPacts />
        <CaseSwitch />
        <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5">
            <Market />
            <SpotCard />
          </div>
          <OfferForm />
        </div>
        <DemoPanel />
      </main>
      <AppFooter />
    </CaseProvider>
  );
}
