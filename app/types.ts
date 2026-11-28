export type VerdictStatus = "safe" | "discount" | "high_risk"

export type ChecklistStatus = "ok" | "problem" | "skip" | "pending"

export interface RiskFinding {
  id: string
  title: string
  quote: string
  severity: "risk" | "warning" | "ok"
  tip: string
}

export interface DealDraft {
  id: string
  title: string
  address: string
  monthlyRent: number
  deposit: number
  commission: number
  commissionMode?: "rub" | "percent"
  commissionValue?: number
  rawText: string
  verdict: VerdictStatus
  findings: RiskFinding[]
  updatedAt: number
  checklist?: ChecklistItem[]
  extras?: number
  notes?: Record<string, string>
}

export interface ChecklistItem {
  id: string
  category: string
  title: string
  instruction: string
  status: ChecklistStatus
}

export interface ChatEntry {
  id: string
  role: "dog" | "user"
  text: string
}
