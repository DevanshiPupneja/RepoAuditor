"use client";

import { useState } from "react";
import { useApp } from "@/components/providers";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-[#93243D]" : "bg-[#D9CFD1]"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${checked ? "left-6" : "left-1"}`} /></button>;
}

export default function SettingsPage() {
  const { settings, updateSettings, toast } = useApp();
  const [savedName, setSavedName] = useState(settings.profileName);
  const [savedEmail, setSavedEmail] = useState(settings.email);

  function saveProfile() {
    updateSettings({ profileName: savedName, email: savedEmail });
    toast("Profile settings saved locally");
  }

  const notificationOptions: Array<{ key: "emailNotifications" | "scanNotifications" | "securityAlerts"; label: string; description: string }> = [
    { key: "emailNotifications", label: "Email notifications", description: "Receive a summary of workspace activity." },
    { key: "scanNotifications", label: "Scan notifications", description: "Get notified when demo scans finish." },
    { key: "securityAlerts", label: "Security alerts", description: "Highlight critical security findings." },
  ];

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-8 md:px-8 md:py-10">
      <div><p className="text-xs font-medium uppercase tracking-[0.14em] text-[#A39A9D]">Preferences</p><h1 className="mt-2 text-3xl font-semibold">Settings</h1></div>
      <div className="mt-8 space-y-7">
        <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5 md:p-6"><h2 className="font-semibold">Profile information</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Name<input value={savedName} onChange={(event) => setSavedName(event.target.value)} className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" /></label><label className="text-sm font-medium">Email<input type="email" value={savedEmail} onChange={(event) => setSavedEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-[#DED2D4] px-3 py-2.5" /></label></div><button onClick={saveProfile} className="mt-5 rounded-xl bg-[#93243D] px-4 py-2.5 text-sm font-semibold text-white">Save profile</button></section>
        <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5 md:p-6"><h2 className="font-semibold">Appearance preferences</h2><div className="mt-5 flex items-center justify-between gap-4"><div><p className="text-sm font-medium">Compact dashboard</p><p className="mt-1 text-xs text-[#898186]">Reduce spacing across dashboard cards.</p></div><Toggle checked={settings.compactMode} onChange={(value) => { updateSettings({ compactMode: value }); toast("Appearance preference saved"); }} label="Compact dashboard" /></div></section>
        <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5 md:p-6"><h2 className="font-semibold">Notifications</h2><div className="mt-5 divide-y divide-[#EFE7E8]">{notificationOptions.map((option) => <div key={option.key} className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{option.label}</p><p className="mt-1 text-xs text-[#898186]">{option.description}</p></div><Toggle checked={settings[option.key]} onChange={(value) => { updateSettings({ [option.key]: value }); toast("Notification preference saved"); }} label={option.label} /></div>)}</div></section>
        <section className="rounded-2xl border border-[#EAE2E3] bg-white p-5 md:p-6"><h2 className="font-semibold">Account settings</h2><p className="mt-2 text-sm text-[#898186]">This is a local demo account. Authentication and account administration are not implemented.</p><button onClick={() => toast("Demo account reset is not enabled")} className="mt-5 rounded-xl border border-[#CFAAB1] px-4 py-2.5 text-sm font-medium text-[#93243D]">Request account reset</button></section>
      </div>
    </div>
  );
}
