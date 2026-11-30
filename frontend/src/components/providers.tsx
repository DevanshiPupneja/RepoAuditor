"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Issue, Repository, SettingsState, VerificationFix } from "@/types";
import { mockFixes, mockIssues, mockRepositories } from "@/lib/mock-data";
import { readStorage, writeStorage } from "@/lib/storage";

interface AppContextValue {
  repositories: Repository[];
  issues: Issue[];
  fixes: VerificationFix[];
  settings: SettingsState;
  addRepository: (repository: Repository) => void;
  simulateAnalysis: (repositoryId: string) => Promise<void>;
  simulateVerification: (issueId: string) => Promise<void>;
  updateSettings: (patch: Partial<SettingsState>) => void;
  toast: (message: string) => void;
  toastMessage: string;
}

const AppContext = createContext<AppContextValue | null>(null);

const defaultSettings: SettingsState = {
  profileName: "Alex Morgan",
  email: "alex@acme-studio.com",
  compactMode: false,
  emailNotifications: true,
  scanNotifications: true,
  securityAlerts: true,
};

export function Providers({ children }: { children: ReactNode }) {
  const [repositories, setRepositories] = useState(mockRepositories);
  const [issues, setIssues] = useState(mockIssues);
  const [fixes, setFixes] = useState(mockFixes);
  const [settings, setSettings] = useState(defaultSettings);
  const [toastMessage, setToastMessage] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const hydrationTimer = window.setTimeout(() => {
      setRepositories(readStorage("repoauditor.repositories", mockRepositories));
      setIssues(readStorage("repoauditor.issues", mockIssues));
      setFixes(readStorage("repoauditor.fixes", mockFixes));
      setSettings(readStorage("repoauditor.settings", defaultSettings));
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(hydrationTimer);
  }, []);

  useEffect(() => {
    if (hydrated) writeStorage("repoauditor.repositories", repositories);
  }, [repositories, hydrated]);
  useEffect(() => {
    if (hydrated) writeStorage("repoauditor.issues", issues);
  }, [issues, hydrated]);
  useEffect(() => {
    if (hydrated) writeStorage("repoauditor.fixes", fixes);
  }, [fixes, hydrated]);
  useEffect(() => {
    if (hydrated) writeStorage("repoauditor.settings", settings);
  }, [settings, hydrated]);

  function toast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(""), 3200);
  }

  function addRepository(repository: Repository) {
    setRepositories((current) => [repository, ...current]);
  }

  async function simulateAnalysis(repositoryId: string) {
    setRepositories((current) =>
      current.map((repo) => repo.id === repositoryId ? { ...repo, status: "Scanning" } : repo)
    );
    await new Promise((resolve) => window.setTimeout(resolve, 1400));
    setRepositories((current) =>
      current.map((repo) => repo.id === repositoryId ? {
        ...repo,
        status: "Healthy",
        lastScan: new Date().toISOString().slice(0, 10),
      } : repo)
    );
  }

  async function simulateVerification(issueId: string) {
    await new Promise((resolve) => window.setTimeout(resolve, 1100));
    const existing = fixes.find((fix) => fix.issueId === issueId);
    if (existing) {
      setFixes((current) => current.map((fix) =>
        fix.issueId === issueId ? { ...fix, status: "Passed", testsPassed: fix.testsPassed + 1, testsFailed: 0, date: new Date().toISOString().slice(0, 10) } : fix
      ));
    } else {
      const issue = issues.find((item) => item.id === issueId);
      if (!issue) return;
      setFixes((current) => [{
        id: `FIX-${Date.now()}`,
        issueId,
        title: issue.fixSummary,
        repositoryId: issue.repositoryId,
        status: "Passed",
        testsPassed: 16,
        testsFailed: 0,
        date: new Date().toISOString().slice(0, 10),
        beforeCode: issue.problemCode,
        afterCode: issue.fixedCode,
        simulated: true,
      }, ...current]);
    }
  }

  function updateSettings(patch: Partial<SettingsState>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  return (
    <AppContext.Provider value={{ repositories, issues, fixes, settings, addRepository, simulateAnalysis, simulateVerification, updateSettings, toast, toastMessage }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within Providers");
  return context;
}
