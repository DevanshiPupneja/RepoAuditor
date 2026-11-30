"use client";

import { Code2, Database, Layers3, Server, ShieldCheck, Workflow } from "lucide-react";

export default function ArchitecturePage() {
  const services = [
    { name: "Repository Service", icon: Database, description: "Repository registration, metadata, and connected source context." },
    { name: "Analysis Service", icon: Layers3, description: "Issue detection, code understanding, and suggested fix generation." },
    { name: "Verification Service", icon: ShieldCheck, description: "Isolated fix testing and verification result collection." },
  ];

  return (
    <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-8 md:py-10">
      <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">System design</p><h1 className="mt-2 text-3xl font-semibold">Architecture</h1><p className="mt-2 text-sm text-[#898186]">Planned frontend-to-service topology. Backend components are not implemented.</p></div>
      <div className="mt-8 rounded-2xl border border-[#EAE2E3] bg-white p-5 md:p-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mx-auto flex max-w-xs items-center justify-center gap-3 rounded-xl border-2 border-[#93243D] bg-[#FFF8F9] p-5"><Code2 size={22} className="text-[#93243D]" /><div className="text-left"><p className="font-semibold">Developer</p><p className="text-xs text-[#898186]">Browser / IDE</p></div></div>
          <div className="mx-auto h-10 w-px bg-[#DCC4C9]" />
          <div className="mx-auto flex max-w-md items-center justify-center gap-3 rounded-xl border border-[#CFAAB1] bg-white p-5"><Workflow size={22} className="text-[#93243D]" /><div className="text-left"><p className="font-semibold">RepoAuditor Frontend</p><p className="text-xs text-[#898186]">Next.js · Local demo state</p></div></div>
          <div className="mx-auto h-10 w-px bg-[#DCC4C9]" />
          <div className="mx-auto flex max-w-md items-center justify-center gap-3 rounded-xl border border-dashed border-[#CFAAB1] bg-[#FCFAFA] p-5"><Server size={22} className="text-[#93243D]" /><div className="text-left"><p className="font-semibold">Future API Gateway</p><p className="text-xs text-[#898186]">Planned routing and authentication</p></div></div>
          <div className="mx-auto h-10 w-px bg-[#DCC4C9]" />
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {services.map((service) => { const Icon = service.icon; return <div key={service.name} className="rounded-xl border border-[#EAE2E3] p-5"><div className="flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5EDEE] text-[#93243D]"><Icon size={19} /></div><span className="rounded-full bg-[#F3EEEE] px-2.5 py-1 text-[10px] font-bold text-[#70666A]">Planned</span></div><h2 className="mt-5 font-semibold">{service.name}</h2><p className="mt-2 text-sm leading-6 text-[#898186]">{service.description}</p></div>; })}
        </div>
      </div>
      <p className="mt-5 text-center text-xs text-[#A39A9D]">This visualization describes the future system only; no services or live status are currently available.</p>
    </div>
  );
}
