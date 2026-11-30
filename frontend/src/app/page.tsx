import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Code2,
  GitPullRequest,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";

const capabilities = [
  {
    icon: SearchCheck,
    title: "Find what needs attention",
    description:
      "Bring security, reliability, and code-quality findings into one clear review queue.",
  },
  {
    icon: Code2,
    title: "Understand the proposed change",
    description:
      "Review the issue context and compare suggested changes before deciding what to do.",
  },
  {
    icon: BadgeCheck,
    title: "Keep verification visible",
    description:
      "Track fix outcomes and test summaries alongside the finding they address.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#FAF8F6] text-[#292426]">
      <header className="border-b border-[#EAE2E3] bg-white/80">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 md:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#93243D] text-lg font-bold text-white">
              R
            </span>
            <span className="font-semibold tracking-tight">RepoAuditor</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-[#70666A] md:flex">
            <Link href="#capabilities" className="transition hover:text-[#93243D]">
              Capabilities
            </Link>
            <Link href="#workflow" className="transition hover:text-[#93243D]">
              Workflow
            </Link>
            <Link href="/architecture" className="transition hover:text-[#93243D]">
              Architecture
            </Link>
          </nav>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-[#93243D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#761B30]"
          >
            Open demo <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E6CCD2] bg-[#FBF0F2] px-3 py-1.5 text-xs font-medium text-[#812338]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#93243D]" />
            A clearer way to review repository health
          </div>
          <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Make every code review{" "}
            <span className="text-[#93243D]">more actionable.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#70666A] md:text-lg">
            RepoAuditor brings code findings, suggested fixes, and verification
            history into one focused workspace—so teams can see what matters
            and decide what comes next.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#93243D] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#761B30]"
            >
              Explore the demo workspace <ArrowRight size={16} />
            </Link>
            <Link
              href="#workflow"
              className="inline-flex items-center justify-center rounded-xl border border-[#DCCACD] bg-white px-5 py-3.5 text-sm font-semibold text-[#51484B] transition hover:border-[#C69BA4]"
            >
              See how it works
            </Link>
          </div>
          <p className="mt-4 text-xs text-[#9A8F92]">
            Preview experience only · No repository connection required
          </p>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-[2rem] border border-[#EAE2E3] bg-[#F4ECEB]" />
          <div className="relative rounded-2xl border border-[#EAE2E3] bg-white p-5 shadow-[0_20px_60px_-40px_rgba(74,38,47,0.35)] sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#F0E9E9] pb-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">
                  Workspace preview
                </p>
                <h2 className="mt-2 text-lg font-semibold">Repository health</h2>
              </div>
              <span className="rounded-full border border-[#E6CCD2] bg-[#FBF0F2] px-2.5 py-1 text-[10px] font-semibold text-[#812338]">
                SAMPLE DATA
              </span>
            </div>
            <div className="mt-5 flex items-center gap-4 rounded-xl border border-[#EFE7E8] p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EDEE] text-[#93243D]">
                <GitPullRequest size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">acme-studio / repo-auditor</p>
                <p className="mt-1 text-xs text-[#898186]">TypeScript · main branch</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-semibold">92</p>
                <p className="text-[10px] text-[#9A8F92]">HEALTH</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { label: "Findings", value: "12" },
                { label: "Critical", value: "02" },
                { label: "Fix history", value: "04" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-[#FAF8F6] p-3.5">
                  <p className="text-xl font-semibold">{item.value}</p>
                  <p className="mt-1 text-[11px] text-[#898186]">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-[#EFE7E8] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-[#93243D]" />
                  <p className="text-xs font-semibold">Suggested fix review</p>
                </div>
                <span className="text-[10px] font-semibold text-[#93243D]">SIMULATED</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#898186]">
                Compare the proposed change and see a sample verification summary.
              </p>
            </div>
            <p className="mt-4 text-center text-[10px] text-[#A39A9D]">
              Illustrative preview · No scan or verification has run
            </p>
          </div>
        </div>
      </section>

      <section id="capabilities" className="border-y border-[#EAE2E3] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93243D]">
              Built around the review
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              From finding to follow-through.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#898186]">
              A planned workflow that keeps context, suggested changes, and
              verification history together.
            </p>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {capabilities.map((capability, index) => {
              const Icon = capability.icon;
              return (
                <article key={capability.title} className="rounded-2xl border border-[#EAE2E3] bg-[#FFFEFD] p-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7ECEE] text-[#93243D]">
                    <Icon size={20} />
                  </div>
                  <p className="mt-5 text-xs font-semibold text-[#A39A9D]">0{index + 1}</p>
                  <h3 className="mt-2 font-semibold">{capability.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#898186]">{capability.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="workflow" className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93243D]">
              A simple workflow
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">
              Keep the next step clear.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#898186]">
              RepoAuditor is being shaped to help developers move from an issue
              to a reviewed, verified fix without losing the why.
            </p>
            <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#93243D] hover:text-[#761B30]">
              Visit the demo dashboard <ArrowRight size={15} />
            </Link>
          </div>
          <ol className="space-y-3">
            {[
              ["Connect", "Bring a repository into your workspace."],
              ["Review", "Understand findings and inspect suggested changes."],
              ["Verify", "See verification history before accepting a fix."],
            ].map(([title, description], index) => (
              <li key={title} className="flex gap-4 rounded-xl border border-[#EAE2E3] bg-white p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F7ECEE] text-sm font-semibold text-[#93243D]">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-[#898186]">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-5 pb-16 md:px-8 md:pb-20">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 rounded-2xl bg-[#3A2028] px-6 py-8 text-white md:flex-row md:items-center md:px-10 md:py-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E8C9D0]">Try the local preview</p>
            <h2 className="mt-3 text-2xl font-semibold">Explore RepoAuditor with sample data.</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#E4D6D9]">
              No GitHub connection or backend setup is needed for the demo workspace.
            </p>
          </div>
          <Link href="/dashboard" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#7D2035] transition hover:bg-[#FBF0F2]">
            Open demo workspace <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#EAE2E3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-[#898186] sm:flex-row sm:items-center sm:justify-between md:px-8">
          <p>© 2026 RepoAuditor · Repository auditing, made more actionable.</p>
          <p>Frontend preview · Backend scaffold only · No real scans</p>
        </div>
      </footer>
    </main>
  );
}
