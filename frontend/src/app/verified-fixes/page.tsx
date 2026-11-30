"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Search } from "lucide-react";
import { useApp } from "@/components/providers";

export default function VerifiedFixesPage() {
  const { fixes } = useApp();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const filtered = fixes.filter((fix) =>
    (status === "All" || fix.status === status) &&
    `${fix.title} ${fix.issueId}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">Fix history</p><h1 className="mt-2 text-3xl font-semibold">Verified Fixes</h1><p className="mt-2 text-sm text-[#898186]">Review suggested fixes and clearly labeled simulated verification results.</p></div>
      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#EAE2E3] bg-white p-4 sm:flex-row">
        <label className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A39A9D]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search fixes..." className="w-full rounded-xl border border-[#EAE2E3] py-2.5 pl-10 pr-3 text-sm" /></label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option><option>Passed</option><option>Failed</option><option>Not Run</option></select>
      </div>
      {filtered.length === 0 ? <div className="mt-7 rounded-2xl border border-dashed border-[#D9CACC] bg-white px-6 py-16 text-center"><BadgeCheck className="mx-auto text-[#B68B94]" /><h2 className="mt-4 font-semibold">No fixes found</h2></div> :
        <div className="mt-7 grid gap-5 lg:grid-cols-2">
          {filtered.map((fix) => <article key={fix.id} className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><div className="flex items-start justify-between gap-4"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDEE] text-[#93243D]"><BadgeCheck size={18} /></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${fix.status === "Passed" ? "bg-[#93243D] text-white" : fix.status === "Failed" ? "border border-[#93243D] text-[#93243D]" : "bg-[#F3EEEE] text-[#70666A]"}`}>Simulated {fix.status}</span></div><p className="mt-5 text-xs font-semibold text-[#93243D]">{fix.issueId} · {fix.id}</p><h2 className="mt-2 font-semibold">{fix.title}</h2><div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#EFE7E8] py-4"><div><p className="text-xs text-[#A39A9D]">Tests passed</p><p className="mt-1 text-lg font-semibold">{fix.testsPassed}</p></div><div><p className="text-xs text-[#A39A9D]">Tests failed</p><p className="mt-1 text-lg font-semibold">{fix.testsFailed}</p></div><div><p className="text-xs text-[#A39A9D]">Date</p><p className="mt-1 text-sm font-semibold">{fix.date}</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A39A9D]">Before</p><pre className="h-24 overflow-auto rounded-xl bg-[#F8F4F4] p-3 text-[11px] leading-5"><code>{fix.beforeCode}</code></pre></div><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#93243D]">Suggested fix</p><pre className="h-24 overflow-auto rounded-xl bg-[#FFF7F8] p-3 text-[11px] leading-5"><code>{fix.afterCode}</code></pre></div></div><Link href={`/issues/${fix.issueId}`} className="mt-4 inline-flex rounded-xl border border-[#EAE2E3] px-4 py-2.5 text-sm font-medium hover:border-[#D5BCC1]">View fix</Link></article>)}
        </div>
      }
    </div>
  );
}
