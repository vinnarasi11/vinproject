import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import Hero from "@/components/landing/Hero";
import Categories from "@/components/landing/Categories";
import Feedback from "@/components/landing/Feedback";
import SiteInformation from "@/components/landing/SiteInformation";
import HowItWorks from "@/components/landing/HowItWorks";
import Features from "@/components/landing/Features";
import FAQ from "@/components/landing/FAQ";
import CallToAction from "@/components/landing/CallToAction";

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <Categories />
        <HowItWorks />
        <Features />
        <Feedback />
        <FAQ />
        <CallToAction />
        <SiteInformation />
      </main>

      <Footer />
    </>
  );
}
