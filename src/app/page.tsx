import { Suspense } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import Hero from "@/components/landing/Hero";
import Categories from "@/components/landing/Categories";
import FeaturedTemplates from "@/components/landing/FeaturedTemplates";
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
        <Suspense fallback={null}>
          <FeaturedTemplates />
        </Suspense>
        <HowItWorks />
        <Features />
        <FAQ />
        <CallToAction />
      </main>

      <Footer />
    </>
  );
}
