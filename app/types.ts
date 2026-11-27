export type VerdictStatus = "safe" | "discount" | "high_risk"

export type ChecklistStatus = "ok" | "problem" | "skip" | "pending"

export interface DealDraft {
  id: string
  title: string
  monthlyRent: number
  deposit: number
  commission: number
  rawText: string
  verdict?: VerdictStatus
  updatedAt: number
}
