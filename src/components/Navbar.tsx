"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Calculator, ChevronDown, ClipboardList, Code2, KeyRound, LogOut, Menu, Moon, Network, Sun, Video } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Logo from "@/components/Logo";
import { switchTheme, useTheme } from "@/components/theme";

export const NAV_LINKS = [
  { label: "Dashboard", href: "/dashboard", icon: BarChart3 },
  { label: "Interview", href: "/setup", icon: Video },
  { label: "System design", href: "/system-design", icon: Network },
  { label: "Coding", href: "/coding-practice", icon: Code2 },
  { label: "Aptitude", href: "/aptitude", icon: Calculator },
  { label: "Reports", href: "/reports", icon: ClipboardList },
];

// The sheet brings the drag code with it, so it loads on the first tap.
const MobileMenu = dynamic(() => import("@/components/MobileMenu"), { ssr: false });

function ThemeSwitch() {
  const dark = useTheme() === "dark";
  return <button type="button" role="switch" aria-checked={dark} aria-label="Dark theme" title={dark ? "Use the light theme" : "Use the dark theme"} className="grid size-11 place-items-center overflow-hidden rounded-xl text-ink hover:bg-raised"
    onClick={(event) => { const box = event.currentTarget.getBoundingClientRect(); switchTheme(dark ? "light" : "dark", { x: box.x + box.width / 2, y: box.y + box.height / 2 }); }}>
    <Sun size={19} className={`col-start-1 row-start-1 transition-transform duration-500 ease-spring ${dark ? "" : "translate-y-8 rotate-90"}`} aria-hidden /><Moon size={19} className={`col-start-1 row-start-1 transition-transform duration-500 ease-spring ${dark ? "-translate-y-8 -rotate-90" : ""}`} aria-hidden />
  </button>;
}

export default function Navbar() {
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profile = useRef<HTMLDivElement>(null);
  const initials = user?.full_name?.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "U";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!profileOpen) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !profile.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [profileOpen]);

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut();
    // A full load, so that nothing of this person stays in the memory of the page.
    window.location.assign("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" id="site-logo" className="flex h-11 shrink-0 items-center text-lg" aria-label="InterviewX AI home"><Logo /></Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map(({ label, href }) => <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
            className="relative rounded-lg px-3 py-2.5 text-sm font-medium text-soft transition-colors after:absolute after:inset-x-3 after:-bottom-[11px] after:h-0.5 after:origin-center after:scale-x-0 after:bg-lamp after:transition-transform after:duration-300 after:ease-glide hover:text-ink aria-[current]:text-ink aria-[current]:after:scale-x-100">{label}</Link>)}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeSwitch />
          {!loading && user ? <div ref={profile} className="relative">
            <button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex h-11 items-center gap-2 rounded-full p-1 pr-2 text-sm text-soft hover:bg-raised hover:text-ink" aria-expanded={profileOpen} aria-haspopup="menu" aria-label="Your account">
              <span className="grid size-9 place-items-center rounded-full bg-glow text-xs font-semibold text-ink">{initials}</span>
              <span className="hidden max-w-36 truncate sm:block">{user.full_name || user.email}</span><ChevronDown size={14} className={`transition-transform duration-300 ease-spring ${profileOpen ? "rotate-180" : ""}`} />
            </button>
            {profileOpen && <div className="absolute right-0 top-13 z-50 w-60 origin-top-right animate-menu rounded-2xl border border-edge bg-raised p-2 shadow-2xl shadow-shade">
              <div className="px-3 py-2"><p className="truncate text-sm font-semibold text-ink">{user.full_name || "Your profile"}</p><p className="truncate text-xs text-soft">{user.email}</p></div>
              <Link href="/set-password" onClick={() => setProfileOpen(false)} className="mt-1 flex h-11 items-center gap-2 rounded-xl px-3 text-sm text-ink hover:bg-line"><KeyRound size={15} /> Set or change password</Link>
              <button type="button" onClick={handleSignOut} className="flex h-11 w-full items-center gap-2 rounded-xl px-3 text-left text-sm text-ink hover:bg-line"><LogOut size={15} /> Sign out</button>
            </div>}
          </div> : !loading && <Link className="inline-flex h-10 items-center rounded-xl border border-edge px-4 text-sm font-semibold text-ink hover:bg-raised" href="/login">Sign in</Link>}
          <button type="button" className="grid size-11 place-items-center rounded-xl text-ink hover:bg-raised lg:hidden" onClick={() => setMobileOpen(true)} aria-expanded={mobileOpen} aria-label="Open navigation"><Menu size={22} /></button>
        </div>
      </div>
      {mobileOpen && <MobileMenu links={NAV_LINKS} isActive={isActive} onClose={() => setMobileOpen(false)} />}
    </header>
  );
}
