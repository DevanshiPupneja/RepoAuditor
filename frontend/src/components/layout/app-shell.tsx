"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, FolderGit2, TriangleAlert, BadgeCheck,
  Network, Settings, Menu, X, Bell, ChevronDown,
} from "lucide-react";
import { useApp } from "@/components/providers";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Repositories", href: "/repositories", icon: FolderGit2 },
  { label: "Issues", href: "/issues", icon: TriangleAlert },
  { label: "Verified Fixes", href: "/verified-fixes", icon: BadgeCheck },
  { label: "Architecture", href: "/architecture", icon: Network },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { toastMessage } = useApp();

  if (pathname === "/") return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#FAF8F6] text-[#292426] md:flex">
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#EAE2E3] bg-white px-5 py-6 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0`}>
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#93243D] text-lg font-bold text-white">R</div>
            <div>
              <p className="font-semibold tracking-tight">RepoAuditor</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A8F92]">Auditing platform</p>
            </div>
          </Link>
          <button className="md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="mt-9 space-y-1">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A39A9D]">Workspace</p>
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-[#F7EAEA] text-[#8F2338]" : "text-[#70666A] hover:bg-[#FBF7F7] hover:text-[#8F2338]"}`}>
                <Icon size={18} strokeWidth={1.8} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto">
          <div className="rounded-xl border border-[#EAE2E3] bg-[#FCFAFA] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold"><span className="h-2 w-2 rounded-full bg-[#A84B60]" /> Demo workspace</div>
            <p className="mt-2 text-xs leading-5 text-[#898186]">Sample data and simulated actions. No real code is scanned.</p>
          </div>
        </div>
      </aside>

      {mobileOpen && <button aria-label="Close menu overlay" className="fixed inset-0 z-30 bg-[#292426]/20 md:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#EAE2E3] bg-white/95 px-5 backdrop-blur md:px-8">
          <button className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21} /></button>
          <p className="hidden text-xs font-medium text-[#A39A9D] md:block">WORKSPACE <span className="mx-2">/</span> {pathname === "/" ? "OVERVIEW" : pathname.split("/")[1].replace("-", " ").toUpperCase()}</p>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => {}} aria-label="Notifications" className="relative rounded-lg p-2 text-[#70666A] hover:bg-[#F8F3F4]"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#93243D]" /></button>
            <button className="flex items-center gap-2 rounded-lg border border-[#EAE2E3] px-2 py-1.5"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#F3E3E6] text-xs font-bold text-[#8F2338]">AM</span><span className="hidden text-xs font-medium sm:block">Alex Morgan</span><ChevronDown size={14} /></button>
          </div>
        </header>
        <main>{children}</main>
      </div>

      {toastMessage && <div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#DFC9CE] bg-white px-5 py-4 text-sm font-medium shadow-lg">{toastMessage}</div>}
    </div>
  );
}
