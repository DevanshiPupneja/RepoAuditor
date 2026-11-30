"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, TriangleAlert } from "lucide-react";
import { useApp } from "@/components/providers";

export default function IssuesPage() {
  const { issues } = useApp();
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("All");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const filtered = issues.filter((issue) =>
    (severity === "All" || issue.severity === severity) &&
    (category === "All" || issue.category === category) &&
    (status === "All" || issue.status === status) &&
    (`${issue.id} ${issue.title} ${issue.file}`.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">Findings</p><h1 className="mt-2 text-3xl font-semibold">Issues</h1><p className="mt-2 text-sm text-[#898186]">Search and prioritize sample code findings.</p></div>
      <div className="mt-8 grid gap-3 rounded-2xl border border-[#EAE2E3] bg-white p-4 md:grid-cols-2 xl:grid-cols-[1fr_180px_180px_180px]">
        <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A39A9D]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search issues..." className="w-full rounded-xl border border-[#EAE2E3] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#C69BA4]" /></label>
        <select value={severity} onChange={(event) => setSeverity(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option>{["Critical","High","Medium","Low"].map((item) => <option key={item}>{item}</option>)}</select>
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option>{[...new Set(issues.map((issue) => issue.category))].map((item) => <option key={item}>{item}</option>)}</select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option>{["Open","In Review","Resolved"].map((item) => <option key={item}>{item}</option>)}</select>
      </div>

      {filtered.length === 0 ? <div className="mt-7 rounded-2xl border border-dashed border-[#D9CACC] bg-white px-6 py-16 text-center"><TriangleAlert className="mx-auto text-[#B68B94]" /><h2 className="mt-4 font-semibold">No issues found</h2><p className="mt-2 text-sm text-[#898186]">Try changing your filters.</p></div> :
        <div className="mt-7 overflow-hidden rounded-2xl border border-[#EAE2E3] bg-white">
          <div className="hidden grid-cols-[90px_minmax(280px,1.5fr)_minmax(180px,.8fr)_110px_120px_100px] gap-4 border-b border-[#EFE7E8] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A39A9D] lg:grid"><span>ID</span><span>Issue</span><span>Source</span><span>Severity</span><span>Category</span><span>Status</span></div>
          <div className="divide-y divide-[#F1EAEA]">{filtered.map((issue) => <Link href={`/issues/${issue.id}`} key={issue.id} className="grid gap-3 px-5 py-4 transition hover:bg-[#FCFAFA] lg:grid-cols-[90px_minmax(280px,1.5fr)_minmax(180px,.8fr)_110px_120px_100px] lg:items-center lg:gap-4"><p className="text-xs font-semibold text-[#93243D]">{issue.id}</p><div><p className="text-sm font-semibold">{issue.title}</p><p className="mt-1 truncate text-xs text-[#898186]">{issue.file}:{issue.line}</p></div><p className="text-xs text-[#70666A]">{issue.source}</p><span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${issue.severity === "Critical" ? "bg-[#93243D] text-white" : "bg-[#F4E5E8] text-[#93243D]"}`}>{issue.severity}</span></span><p className="text-xs text-[#70666A]">{issue.category}</p><p className="text-xs font-medium">{issue.status}</p></Link>)}</div>
        </div>
      }
    </div>
  );
}
