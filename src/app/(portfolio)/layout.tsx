import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteData } from "@/lib/content";
import Footer from "../components/Footer";
import Header from "../components/Header";
import PortfolioPageView from "../components/PortfolioPageView";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getSiteData();
  const icon = content["seo.favicon"];
  return {
    title: content["seo.title"],
    description: content["seo.description"],
    ...(icon && { icons: { icon, shortcut: icon, apple: icon } }),
  };
}

export default function PortfolioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}><PortfolioPageView /></Suspense>
      <Header />
      {children}
      <Footer />
    </>
  );
}
