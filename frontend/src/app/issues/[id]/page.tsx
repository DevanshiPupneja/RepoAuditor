"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, Copy, Check, ScanLine } from "lucide-react";
import { useApp } from "@/components/providers";

export default function IssueDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { issues, fixes, simulateVerification, toast } = useApp();
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const issue = issues.find((item) => item.id === id);
  if (!issue) return <div className="px-8 py-12"><h1 className="text-2xl font-semibold">Issue not found</h1><Link href="/issues" className="mt-4 inline-block text-sm text-[#93243D]">Back to issues</Link></div>;
  const issueId = issue.id;
  const issueFixedCode = issue.fixedCode;
  const fix = fixes.find((item) => item.issueId === issueId);

  async function copyFix() {
    await navigator.clipboard.writeText(issueFixedCode);
    setCopied(true);
    toast("Suggested fix copied");
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function verify() {
    setVerifying(true);
    await simulateVerification(issueId);
    setVerifying(false);
    toast("Simulated verification completed");
  }

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <Link href="/issues" className="flex items-center gap-2 text-sm text-[#898186] hover:text-[#93243D]"><ArrowLeft size={16} />Issues</Link>
      <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div><div className="flex items-center gap-2"><span className="text-xs font-semibold text-[#93243D]">{issue.id}</span><span className="rounded-full bg-[#F4E5E8] px-2.5 py-1 text-[10px] font-bold text-[#93243D]">{issue.severity}</span></div><h1 className="mt-3 text-3xl font-semibold">{issue.title}</h1><p className="mt-2 text-sm text-[#898186]">{issue.file}:{issue.line} · {issue.source}</p></div>
        <button disabled={verifying} onClick={verify} className="flex items-center justify-center gap-2 rounded-xl bg-[#93243D] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"><ScanLine size={17} />{verifying ? "Verifying simulation..." : "Verify fix"}</button>
      </div>

      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1.5fr)_300px]">
        <div className="space-y-7">
          <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><h2 className="font-semibold">Issue description</h2><p className="mt-3 text-sm leading-7 text-[#70666A]">{issue.description}</p><h3 className="mt-5 text-sm font-semibold">Why this matters</h3><p className="mt-2 text-sm leading-7 text-[#70666A]">{issue.whyItMatters}</p></section>
          <section className="overflow-hidden rounded-2xl border border-[#EAE2E3] bg-white"><div className="flex items-center justify-between border-b border-[#EFE7E8] px-5 py-4"><div><h2 className="font-semibold">Code comparison</h2><p className="mt-1 text-xs text-[#A39A9D]">{issue.file}:{issue.line}</p></div><button onClick={copyFix} className="flex items-center gap-2 rounded-lg border border-[#EAE2E3] px-3 py-2 text-xs font-medium">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy fix"}</button></div>
            <div className="grid md:grid-cols-2">
              <div className="border-b border-[#EFE7E8] md:border-b-0 md:border-r"><div className="border-b border-[#F1EAEA] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A39A9D]">Before</div><pre className="overflow-x-auto p-5 text-xs leading-6 text-[#5F5558]"><code>{issue.problemCode}</code></pre></div>
              <div><div className="border-b border-[#F1EAEA] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#93243D]">Suggested fix</div><pre className="overflow-x-auto p-5 text-xs leading-6 text-[#5F5558]"><code>{issue.fixedCode}</code></pre></div>
            </div>
          </section>
        </div>
        <aside className="space-y-5">
          <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5"><h2 className="font-semibold">Issue details</h2><dl className="mt-5 space-y-4 text-sm"><div><dt className="text-xs text-[#A39A9D]">Category</dt><dd className="mt-1 font-medium">{issue.category}</dd></div><div><dt className="text-xs text-[#A39A9D]">Status</dt><dd className="mt-1 font-medium">{issue.status}</dd></div><div><dt className="text-xs text-[#A39A9D]">Detection source</dt><dd className="mt-1 font-medium">{issue.source}</dd></div></dl></section>
          <section className="rounded-2xl border border-[#EAE2E3] bg-[#FCFAFA] p-5"><h2 className="font-semibold">Verification</h2>{fix ? <><p className="mt-3 text-sm font-semibold text-[#93243D]">{fix.status === "Passed" ? "Simulated pass" : "Simulated failure"}</p><p className="mt-2 text-xs leading-5 text-[#898186]">{fix.testsPassed} passed · {fix.testsFailed} failed. This is sample verification, not executed code.</p></> : <p className="mt-3 text-sm text-[#898186]">No simulated verification result yet.</p>}</section>
        </aside>
      </div>
    </div>
  );
}
