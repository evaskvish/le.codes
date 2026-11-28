import { activeDeal, checklist, getMoveInTotal, savedDeals } from "../state"
import { COLORS, badgePill, formatRub, secondaryButton } from "../theme"
import type { DealDraft } from "../types"

export const compareIds = signal<string[]>([])

export function toggleCompare(id: string): boolean {
  const cur = compareIds.peek()
  if (cur.includes(id)) {
    compareIds.value = cur.filter((x) => x !== id)
    return true
  }
  if (cur.length >= 3) return false
  compareIds.value = [...cur, id]
  return true
}

function problemsOf(d: DealDraft): number | null {
  if (d.checklist) return d.checklist.filter((i) => i.status === "problem").length
  if (d.id === activeDeal.peek().id) return checklist.peek().filter((i) => i.status === "problem").length
  return null
}

function startOf(d: DealDraft): number {
  return getMoveInTotal(d) + (d.extras ?? 0)
}

function verdictOf(d: DealDraft): { label: string; tone: "safe" | "warning" | "risk" } {
  if (d.verdict === "safe") return { label: "Можно брать", tone: "safe" }
  if (d.verdict === "discount") return { label: "Со скидкой", tone: "warning" }
  return { label: "Высокий риск", tone: "risk" }
}

function cell(label: string, value: string, best = false) {
  return UIColumn(
    UIText(label).style({ color: COLORS.textSubtle, fontSize: 11 }),
    UIText(value).style({
      color: best ? COLORS.primary : COLORS.text,
      fontSize: 14,
      fontWeight: 700,
      marginTop: 2,
    }),
  ).style({ marginTop: 12 })
}

function dealColumn(d: DealDraft, bestStart: number) {
  const v = verdictOf(d)
  const p = problemsOf(d)
  const isBest = startOf(d) === bestStart
  return UIColumn(
    UIBox(UIText("Дешевле всех").style({ color: COLORS.white, fontSize: 11, fontWeight: 700 })).style({
      backgroundColor: COLORS.primary,
      borderRadius: 8,
      paddingVertical: 3,
      paddingHorizontal: 8,
      alignSelf: "flex-start",
      marginBottom: 8,
      display: isBest ? "flex" : "none",
    }),
    UIText(d.title).style({ color: COLORS.text, fontSize: 13, fontWeight: 700, lineClamp: 3 }),
    UIBox(badgePill(v.label, v.tone)).style({ marginTop: 8 }),
    cell("Аренда / мес", formatRub(d.monthlyRent)),
    cell("Залог", formatRub(d.deposit)),
    cell("Комиссия", formatRub(d.commission)),
    cell("Доп. расходы", d.extras ? formatRub(d.extras) : "—"),
    cell("Реальный старт", formatRub(startOf(d)), startOf(d) === bestStart),
    cell("Проблем осмотра", p === null ? "нет данных" : String(p), p === 0),
  ).style({
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    backgroundColor: isBest ? COLORS.accentSoft : COLORS.surface,
    border: isBest ? `2px solid ${COLORS.primary}` : `1px solid ${COLORS.border}`,
    borderRadius: 14,
    padding: 10,
  })
}

export const compareScreen = UIScreen(
  UIScrollable(
    UIColumn(
      UIRow(
        secondaryButton("Назад", "compare-back", assetIcon("lucide:chevron-left")).onClick(() => Router.pop()),
      ),
      UIText("Сравнение квартир").style({ color: COLORS.text, fontSize: 22, fontWeight: 700, marginTop: 14 }),
      UIText("Реальный старт = аренда + залог + комиссия + доп. расходы. Рамкой выделен самый дешёвый старт.").style({
        color: COLORS.textMuted,
        fontSize: 12,
        lineHeight: 17,
        marginTop: 4,
      }),
      UIRow(() => {
        const deals = compareIds.value
          .map((id) => savedDeals.value.find((d) => d.id === id))
          .filter((d): d is DealDraft => !!d)
        const starts = deals.map(startOf)
        // если у всех старт одинаковый, выделять нечего
        const best = Math.max(...starts) === Math.min(...starts) ? -1 : Math.min(...starts)
        return deals.map((d) => dealColumn(d, best))
      }).style({ gap: 8, marginTop: 14, alignItems: "flex-start" }),
    ).style({
      paddingHorizontal: 16,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("compare")
