"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, BadgeCheck, GitBranch, ScanLine } from "lucide-react";
import { useApp } from "@/components/providers";

export default function RepositoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { repositories, issues, fixes, simulateAnalysis, toast } = useApp();
  const [scanning, setScanning] = useState(false);
  const repo = repositories.find((item) => item.id === id);
  if (!repo) return <div className="px-8 py-12"><h1 className="text-2xl font-semibold">Repository not found</h1><Link href="/repositories" className="mt-4 inline-block text-sm text-[#93243D]">Back to repositories</Link></div>;
  const repositoryId = repo.id;
  const repoIssues = issues.filter((issue) => issue.repositoryId === repositoryId);
  const repoFixes = fixes.filter((fix) => fix.repositoryId === repositoryId);

  async function analyze() {
    setScanning(true);
    await simulateAnalysis(repositoryId);
    setScanning(false);
    toast("Demo repository scan completed");
  }

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <Link href="/repositories" className="flex items-center gap-2 text-sm text-[#898186] hover:text-[#93243D]"><ArrowLeft size={16} />Repositories</Link>
      <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div><p className="text-sm text-[#898186]">{repo.owner}</p><h1 className="mt-1 text-3xl font-semibold">{repo.name}</h1><p className="mt-2 text-sm text-[#898186]">{repo.description}</p></div>
        <button disabled={scanning} onClick={analyze} className="flex items-center justify-center gap-2 rounded-xl bg-[#93243D] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"><ScanLine size={17} />{scanning ? "Running demo scan..." : "Analyze repository"}</button>
      </div>

      <section className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {[["Health score", repo.healthScore.toString(), "Out of 100"], ["Detected issues", repo.issueCount.toString(), "Across this repository"], ["Verified fixes", repoFixes.filter((fix) => fix.status === "Passed").length.toString(), "Simulated checks"], ["Primary language", repo.language, repo.visibility]].map(([label, value, note]) => <div key={label} className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><p className="text-sm text-[#898186]">{label}</p><p className="mt-4 text-2xl font-semibold">{value}</p><p className="mt-1 text-xs text-[#A39A9D]">{note}</p></div>)}
      </section>

      <section className="mt-7 grid gap-7 lg:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-[#EAE2E3] bg-white"><div className="border-b border-[#EFE7E8] px-5 py-4"><h2 className="font-semibold">Latest findings</h2></div>{repoIssues.length ? <div className="divide-y divide-[#F1EAEA]">{repoIssues.map((issue) => <Link key={issue.id} href={`/issues/${issue.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#FCFAFA]"><div><p className="text-sm font-semibold">{issue.title}</p><p className="mt-1 text-xs text-[#898186]">{issue.file}:{issue.line}</p></div><span className="rounded-full bg-[#F4E5E8] px-2.5 py-1 text-[10px] font-bold text-[#93243D]">{issue.severity}</span></Link>)}</div> : <div className="px-5 py-12 text-center text-sm text-[#898186]">No sample findings for this repository.</div>}</div>
        <div className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><h2 className="font-semibold">Repository information</h2><dl className="mt-5 space-y-4 text-sm"><div className="flex justify-between gap-3"><dt className="text-[#898186]">Branch</dt><dd className="flex items-center gap-1 font-medium"><GitBranch size={14} />{repo.branch}</dd></div><div className="flex justify-between gap-3"><dt className="text-[#898186]">Visibility</dt><dd className="font-medium">{repo.visibility}</dd></div><div className="flex justify-between gap-3"><dt className="text-[#898186]">Last scan</dt><dd className="font-medium">{repo.lastScan}</dd></div><div className="flex justify-between gap-3"><dt className="text-[#898186]">Status</dt><dd className="font-medium">{repo.status}</dd></div></dl></div>
      </section>

      <section className="mt-7 rounded-2xl border border-[#EAE2E3] bg-white p-5"><h2 className="font-semibold">Scan history</h2><div className="mt-5 space-y-3"><div className="flex items-center gap-3 rounded-xl border border-[#EFE7E8] p-4"><BadgeCheck size={18} className="text-[#93243D]" /><div className="flex-1"><p className="text-sm font-medium">Demo scan</p><p className="mt-1 text-xs text-[#898186]">No code was executed</p></div><p className="text-xs text-[#898186]">{repo.lastScan}</p></div></div></section>
    </div>
  );
}
