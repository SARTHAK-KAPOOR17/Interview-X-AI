"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Brain, ChevronDown, ClipboardList, Code2, KeyRound, LogOut, Menu, PlaySquare, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const links = [
  { label: "Dashboard", href: "/dashboard", icon: BarChart3 },
  { label: "Technical Interview", href: "/setup", icon: PlaySquare },
  { label: "System Design", href: "/system-design", icon: Brain },
  { label: "Reports", href: "/reports", icon: ClipboardList },
  { label: "Coding Practice", href: "/coding-practice", icon: Code2 },
  { label: "Aptitude", href: "/aptitude", icon: Brain },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const initials = user?.full_name?.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "U";

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-slate-950" aria-label="InterviewX AI home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-sm font-extrabold text-white">IX</span>
          <span>InterviewX <span className="text-blue-600">AI</span></span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {links.map(({ label, href, icon: Icon }) => {
            const active = label === "Technical Interview"
              ? pathname === "/setup" || pathname.startsWith("/setup/")
                : label === "System Design"
                  ? pathname.startsWith("/system-design")
                : label === "Reports"
                ? pathname === "/reports" || pathname.startsWith("/reports/")
                : label === "Coding Practice"
                  ? pathname.startsWith("/coding-practice")
                : label === "Aptitude"
                  ? pathname.startsWith("/aptitude")
                : pathname === href;
            return <Link key={href} href={href} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
              <Icon size={16} />{label}
            </Link>;
          })}
        </nav>

        <div className="relative flex items-center gap-2">
          {!loading && user ? <>
            <button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-full p-1 pr-2 text-sm text-slate-700 hover:bg-slate-100" aria-expanded={profileOpen} aria-label="Open user profile menu">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">{initials}</span>
              <span className="hidden max-w-36 truncate sm:block">{user.full_name || user.email}</span><ChevronDown size={14} />
            </button>
            {profileOpen && <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2"><p className="truncate text-sm font-semibold text-slate-900">{user.full_name || "Your profile"}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
              <Link href="/set-password" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><KeyRound size={15} /> Set or change password</Link>
              <button type="button" onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"><LogOut size={15} /> Sign out</button>
            </div>}
          </> : !loading && <Link className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700" href="/login">Sign in</Link>}
          <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {mobileOpen && <nav className="grid gap-1 border-t border-slate-100 bg-white p-3 md:hidden" aria-label="Mobile navigation">
        {links.map(({ label, href, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700"><Icon size={17} />{label}</Link>)}
      </nav>}
    </header>
  );
}
