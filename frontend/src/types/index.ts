export type Severity = "Critical" | "High" | "Medium" | "Low";
export type IssueStatus = "Open" | "In Review" | "Resolved";
export type VerificationStatus = "Passed" | "Failed" | "Not Run";

export interface Repository {
  id: string;
  name: string;
  owner: string;
  language: string;
  lastScan: string;
  healthScore: number;
  issueCount: number;
  status: "Healthy" | "Needs attention" | "Scanning";
  description: string;
  branch: string;
  visibility: "Public" | "Private";
}

export interface Issue {
  id: string;
  repositoryId: string;
  title: string;
  file: string;
  line: number;
  severity: Severity;
  category: string;
  source: "ESLint" | "TypeScript" | "Semgrep" | "CodeQL";
  status: IssueStatus;
  description: string;
  whyItMatters: string;
  problemCode: string;
  fixedCode: string;
  fixSummary: string;
}

export interface VerificationFix {
  id: string;
  issueId: string;
  title: string;
  repositoryId: string;
  status: VerificationStatus;
  testsPassed: number;
  testsFailed: number;
  date: string;
  beforeCode: string;
  afterCode: string;
  simulated: true;
}

export interface SettingsState {
  profileName: string;
  email: string;
  compactMode: boolean;
  emailNotifications: boolean;
  scanNotifications: boolean;
  securityAlerts: boolean;
}
