"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Search, FolderGit2 } from "lucide-react";
import { useApp } from "@/components/providers";
import { ConnectModal } from "@/components/repositories/connect-modal";

export default function RepositoriesPage() {
  const { repositories } = useApp();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("All");
  const [status, setStatus] = useState("All");
  const filtered = repositories.filter((repo) =>
    (language === "All" || repo.language === language) &&
    (status === "All" || repo.status === status) &&
    (`${repo.owner}/${repo.name}`.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">Repository workspace</p><h1 className="mt-2 text-3xl font-semibold">Repositories</h1><p className="mt-2 text-sm text-[#898186]">Manage connected repositories and review their health.</p></div>
        <button onClick={() => setOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-[#93243D] px-5 py-3 text-sm font-semibold text-white"><Plus size={17} />Connect repository</button>
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#EAE2E3] bg-white p-4 lg:flex-row">
        <label className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A39A9D]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search repositories..." className="w-full rounded-xl border border-[#EAE2E3] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#C69BA4]" /></label>
        <select value={language} onChange={(event) => setLanguage(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option>{[...new Set(repositories.map((repo) => repo.language))].map((item) => <option key={item}>{item}</option>)}</select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-[#EAE2E3] bg-white px-3 py-2.5 text-sm"><option>All</option><option>Healthy</option><option>Needs attention</option><option>Scanning</option></select>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-[#D9CACC] bg-white px-6 py-16 text-center"><FolderGit2 className="mx-auto text-[#B68B94]" size={28} /><h2 className="mt-4 font-semibold">No repositories found</h2><p className="mt-2 text-sm text-[#898186]">Try changing your search or filters.</p></div>
      ) : (
        <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((repo) => (
            <Link href={`/repositories/${repo.id}`} key={repo.id} className="rounded-2xl border border-[#EAE2E3] bg-white p-5 transition hover:border-[#D5BCC1] hover:shadow-sm">
              <div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EDEE] text-sm font-bold text-[#93243D]">{repo.name.slice(0, 2).toUpperCase()}</div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${repo.status === "Needs attention" ? "bg-[#F3E2E5] text-[#93243D]" : "border border-[#DFC9CE] text-[#70666A]"}`}>{repo.status}</span></div>
              <h2 className="mt-5 font-semibold">{repo.owner}/{repo.name}</h2><p className="mt-2 line-clamp-2 min-h-10 text-sm text-[#898186]">{repo.description}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#F1EAEA] pt-4"><div><p className="text-xs text-[#A39A9D]">Health</p><p className="mt-1 text-lg font-semibold">{repo.healthScore}</p></div><div><p className="text-xs text-[#A39A9D]">Issues</p><p className="mt-1 text-lg font-semibold">{repo.issueCount}</p></div></div>
              <div className="mt-4 flex items-center justify-between text-xs text-[#898186]"><span>{repo.language}</span><span>{repo.lastScan}</span></div>
            </Link>
          ))}
        </div>
      )}
      <ConnectModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
