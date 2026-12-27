"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CookieNotice from "@/components/CookieNotice";
import Welcome from "@/components/landing/Welcome";

function ChromeContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      {pathname === "/" && <Welcome />}
      <a href="#content" className="fixed left-4 top-3 z-50 -translate-y-20 rounded-lg bg-lamp px-4 py-2.5 text-sm font-semibold text-night focus:translate-y-0">Skip to the page</a>
      {pathname !== "/interview/room" && <Navbar />}
      {/* A new page comes up like stage lights. The key restarts that for each address. */}
      <main id="content" key={pathname} tabIndex={-1} className="flex-1 animate-lights-up outline-none">{children}</main>
      {pathname === "/" && <Footer />}
      {!pathname.startsWith("/interview/") && <CookieNotice />}
    </>
  );
}

export default function AppChrome({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user"><Suspense fallback={<main className="flex-1">{children}</main>}><ChromeContent>{children}</ChromeContent></Suspense></MotionConfig>;
}
