import { CaseProvider, CaseSwitch } from "@/components/case";
import { Market, MyPacts } from "@/components/pacts";
import { QuickDemo } from "@/components/quick-demo";
import { AppFooter, DemoPanel, Header, OfferForm, Onboarding, SpotCard } from "@/components/sections";

export default function Home() {
  return (
    <CaseProvider>
      <Header />
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
        <QuickDemo />
        <Onboarding />
        <MyPacts slot="active" />
        <CaseSwitch />
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
            <SpotCard />
            <Market />
          </div>
          <OfferForm />
        </div>
        <MyPacts slot="empty" />
        <DemoPanel />
      </main>
      <AppFooter />
    </CaseProvider>
  );
}
