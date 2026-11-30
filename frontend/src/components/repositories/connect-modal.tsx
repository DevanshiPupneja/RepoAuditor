"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import { useApp } from "@/components/providers";
import { Repository } from "@/types";

export function ConnectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addRepository, toast } = useApp();
  const [error, setError] = useState("");

  if (!open) return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const url = String(form.get("url") ?? "").trim();
    const name = String(form.get("name") ?? "").trim();
    const owner = String(form.get("owner") ?? "").trim();
    if (!name || !owner || !url) {
      setError("Repository name, owner, and URL are required.");
      return;
    }
    if (!/^https?:\/\/github\.com\/[^/]+\/[^/]+/.test(url)) {
      setError("Enter a valid GitHub repository URL.");
      return;
    }
    const repository: Repository = {
      id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`,
      name,
      owner,
      language: String(form.get("language") ?? "TypeScript"),
      lastScan: "Not scanned",
      healthScore: 100,
      issueCount: 0,
      status: "Healthy",
      description: String(form.get("description") ?? "Connected sample repository."),
      branch: "main",
      visibility: "Private",
    };
    addRepository(repository);
    toast(`${name} was added to the demo workspace`);
    setError("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292426]/35 p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="w-full max-w-lg rounded-2xl border border-[#EAE2E3] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div><p className="text-lg font-semibold">Connect repository</p><p className="mt-1 text-sm text-[#898186]">This creates a local demo connection only.</p></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Repository name<input name="name" className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" placeholder="payments-api" /></label>
          <label className="text-sm font-medium">Owner<input name="owner" className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" placeholder="acme-studio" /></label>
          <label className="text-sm font-medium sm:col-span-2">GitHub URL<input name="url" className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" placeholder="https://github.com/acme-studio/payments-api" /></label>
          <label className="text-sm font-medium">Primary language<select name="language" className="mt-2 w-full rounded-xl border border-[#DED2D4] bg-white px-3 py-2.5"><option>TypeScript</option><option>JavaScript</option><option>Python</option><option>Java</option><option>Go</option></select></label>
          <label className="text-sm font-medium">Description<input name="description" className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" placeholder="Optional" /></label>
        </div>
        {error && <p className="mt-4 rounded-lg bg-[#FFF1F2] px-3 py-2 text-sm text-[#A12C43]">{error}</p>}
        <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={onClose} className="rounded-xl border border-[#DED2D4] px-4 py-2.5 text-sm">Cancel</button><button type="submit" className="rounded-xl bg-[#93243D] px-4 py-2.5 text-sm font-medium text-white">Connect repository</button></div>
      </form>
    </div>
  );
}
