"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, FolderGit2, TriangleAlert, BadgeCheck, Plus, Play, Search, ScanLine } from "lucide-react";
import { useApp } from "@/components/providers";
import { ConnectModal } from "@/components/repositories/connect-modal";

export default function DashboardPage() {
  const { repositories, issues, fixes, toast } = useApp();
  const [connectOpen, setConnectOpen] = useState(false);
  const criticalCount = issues.filter((issue) => issue.severity === "Critical").length;
  const verifiedCount = fixes.filter((fix) => fix.status === "Passed").length;

  const stats = [
    { label: "Repositories", value: repositories.length.toString().padStart(2, "0"), note: "Connected samples", icon: FolderGit2 },
    { label: "Issues detected", value: issues.length.toString().padStart(2, "0"), note: "Across repositories", icon: TriangleAlert },
    { label: "Critical issues", value: criticalCount.toString().padStart(2, "0"), note: "Require attention", icon: TriangleAlert },
    { label: "Verified fixes", value: verifiedCount.toString().padStart(2, "0"), note: "Simulated results", icon: BadgeCheck },
  ];

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">Command center</p><h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Good code starts here.</h1><p className="mt-2 text-sm text-[#898186]">Understand your codebase, prioritize findings, and review suggested fixes.</p></div>
        <button onClick={() => setConnectOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-[#93243D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#761B30]"><Plus size={17} />Connect repository</button>
      </div>

      <div className="mt-8 rounded-xl border border-[#E6CCD2] bg-[#FBF0F2] px-5 py-3.5 text-sm text-[#755D63]"><strong className="text-[#8F2338]">Demo environment</strong><span className="ml-2">Repository scans and fix verification are simulated locally.</span></div>

      <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return <div key={stat.label} className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><div className="flex items-center justify-between"><p className="text-sm text-[#898186]">{stat.label}</p><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7ECEE] text-[#93243D]"><Icon size={17} /></span></div><p className="mt-5 text-3xl font-semibold">{stat.value}</p><p className="mt-2 text-xs text-[#A39A9D]">{stat.note}</p></div>;
        })}
      </section>

      <section className="mt-7 grid gap-7 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,.7fr)]">
        <div className="rounded-2xl border border-[#EAE2E3] bg-white">
          <div className="flex items-center justify-between border-b border-[#EFE7E8] px-5 py-4"><div><h2 className="font-semibold">Recent repositories</h2><p className="mt-1 text-xs text-[#A39A9D]">Repository health overview</p></div><Link href="/repositories" className="flex items-center gap-1 text-xs font-semibold text-[#93243D]">View all<ArrowUpRight size={14} /></Link></div>
          <div className="divide-y divide-[#F1EAEA]">
            {repositories.slice(0, 4).map((repo) => <Link href={`/repositories/${repo.id}`} key={repo.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-[#FCFAFA]"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5EDEE] text-sm font-bold text-[#93243D]">{repo.name.slice(0, 2).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{repo.owner}/{repo.name}</p><p className="mt-1 text-xs text-[#898186]">{repo.language} · {repo.lastScan}</p></div><div className="hidden w-28 sm:block"><div className="h-1.5 overflow-hidden rounded-full bg-[#EFE7E8]"><div className="h-full rounded-full bg-[#93243D]" style={{ width: `${repo.healthScore}%` }} /></div></div><p className="w-10 text-right text-sm font-semibold">{repo.healthScore}</p></Link>)}
          </div>
        </div>

        <div className="rounded-2xl border border-[#EAE2E3] bg-white p-5">
          <h2 className="font-semibold">Quick actions</h2><p className="mt-1 text-xs text-[#A39A9D]">Common workspace tasks</p>
          <div className="mt-5 space-y-2">
            <button onClick={() => setConnectOpen(true)} className="flex w-full items-center gap-3 rounded-xl border border-[#EAE2E3] px-4 py-3 text-left text-sm transition hover:border-[#D8BDC2] hover:bg-[#FCFAFA]"><Plus size={17} className="text-[#93243D]" />Connect repository</button>
            <Link href="/issues" className="flex items-center gap-3 rounded-xl border border-[#EAE2E3] px-4 py-3 text-sm transition hover:border-[#D8BDC2] hover:bg-[#FCFAFA]"><Search size={17} className="text-[#93243D]" />Review issues</Link>
            <button onClick={() => toast("No repository selected. Open a repository to run a demo scan.")} className="flex w-full items-center gap-3 rounded-xl border border-[#EAE2E3] px-4 py-3 text-left text-sm transition hover:border-[#D8BDC2] hover:bg-[#FCFAFA]"><ScanLine size={17} className="text-[#93243D]" />Run demo scan</button>
          </div>
        </div>
      </section>

      <section className="mt-7 grid gap-7 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#EAE2E3] bg-white">
          <div className="border-b border-[#EFE7E8] px-5 py-4"><h2 className="font-semibold">Recent findings</h2></div>
          <div className="divide-y divide-[#F1EAEA]">{issues.slice(0, 4).map((issue) => <Link href={`/issues/${issue.id}`} key={issue.id} className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-[#FCFAFA]"><div><p className="text-sm font-semibold">{issue.title}</p><p className="mt-1 text-xs text-[#898186]">{issue.file}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${issue.severity === "Critical" ? "bg-[#93243D] text-white" : "bg-[#F4E5E8] text-[#93243D]"}`}>{issue.severity}</span></Link>)}</div>
        </div>
        <div className="rounded-2xl border border-[#EAE2E3] bg-white p-5">
          <div className="flex items-center justify-between"><div><h2 className="font-semibold">Recent scan activity</h2><p className="mt-1 text-xs text-[#A39A9D]">Latest demo sessions</p></div><Play size={17} className="text-[#93243D]" /></div>
          <div className="mt-5 space-y-4">{repositories.slice(0, 3).map((repo, index) => <div key={repo.id} className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAE2E3] text-xs font-semibold">{index + 1}</span><div className="flex-1"><p className="text-sm font-medium">{repo.name}</p><p className="mt-0.5 text-xs text-[#898186]">Demo scan completed</p></div><p className="text-xs text-[#A39A9D]">{repo.lastScan}</p></div>)}</div>
        </div>
      </section>
      <ConnectModal open={connectOpen} onClose={() => setConnectOpen(false)} />
    </div>
  );
}
