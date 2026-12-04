import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import TopBar from "@/components/layout/TopBar";
import FeeReminder from "@/components/payments/FeeReminder";
import RegistrationGate from "@/components/payments/RegistrationGate";
import ScrollReveal from "@/components/ui/ScrollReveal";
import AdCompanions from "@/components/ui/AdCompanions";
import SiteNotice from "@/components/layout/SiteNotice";

/**
 * Marketing and content pages: full chrome.
 *
 * The header is fixed at 112px tall (72px header + the top bar's 40px,
 * both visible at every screen size), so `main` reserves that height.
 * Full-bleed hero sections opt back out with a matching negative margin —
 * keep both in sync.
 */
export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <Header />
      {/* a turning decoration that pokes past the edge must not widen the page on a phone */}
      <main className="flex-1 overflow-x-clip pt-[112px]">
        <SiteNotice />
        <RegistrationGate>{children}</RegistrationGate>
      </main>
      <Footer />
      <FeeReminder />
      <ScrollReveal />
      <AdCompanions />
    </div>
  );
}
