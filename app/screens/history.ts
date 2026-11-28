import {
  deleteDeal,
  getMoveInTotal,
  hasUnfinishedInspection,
  loadDemoDeal,
  savedDeals,
} from "../state"
import {
  COLORS,
  badgePill,
  formatRub,
  mascotBanner,
  primaryButton,
  secondaryButton,
} from "../theme"
import type { DealDraft } from "../types"
import { analysisScreen } from "./analysis"
import { compareIds, compareScreen, toggleCompare } from "./compare"
import { inspectionScreen } from "./inspection"

function historyCard(deal: DealDraft) {
  const tone =
    deal.verdict === "safe" ? "safe" : deal.verdict === "discount" ? "warning" : "risk"
  const label =
    deal.verdict === "safe"
      ? "Можно брать"
      : deal.verdict === "discount"
        ? "Со скидкой"
        : "Высокий риск"

  const card = UIButton(
    UIColumn(
      UIRow(
        badgePill(label, tone),
        UISpacer(),
        UIImage(assetIcon("lucide:chevron-right")).style({
          width: 18,
          height: 18,
          tintColor: COLORS.textSubtle,
        }),
      ).style({ alignItems: "center" }),
      UIText(deal.title).style({
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 700,
        marginTop: 10,
        lineClamp: 2,
      }),
      UIText(deal.address).style({
        color: COLORS.textMuted,
        fontSize: 13,
        marginTop: 2,
        lineClamp: 2,
      }),
      UIRow(
        UIText(`Аренда: ${formatRub(deal.monthlyRent)}`).style({
          color: COLORS.textMuted,
          fontSize: 13,
          flexGrow: 1,
          flexShrink: 1,
        }),
        UIText(`Старт: ${formatRub(getMoveInTotal(deal))}`).style({
          color: COLORS.primary,
          fontSize: 13,
          fontWeight: 700,
        }),
      ).style({ marginTop: 10, gap: 8 }),
    ).style({ flexGrow: 1, flexShrink: 1, minWidth: 0 }),
  )
    .style({
      justifyContent: "flex-start",
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 18,
      padding: 16,
      flex: 1,
      alignItems: "stretch",
      $pressed: { opacity: 0.85 },
    })
    .named(`history-item-${deal.id}`)
    .onClick(() => {
      loadDemoDeal(deal)
      Router.push(analysisScreen)
    })

  const del = UIButton(
    UIImage(assetIcon("lucide:trash-2")).style({ width: 20, height: 20, tintColor: COLORS.risk }),
  )
    .style({
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: COLORS.riskSoft,
      alignItems: "center",
      justifyContent: "center",
      $pressed: { opacity: 0.8 },
    })
    .named(`history-delete-${deal.id}`)
    .onClick(() => {
      deleteDeal(deal.id)
      toast("Сделка удалена")
    })

  const pick = UIButton(
    UIColumn(() => [
      UIImage(
        compareIds.value.includes(deal.id) ? assetIcon("lucide:square-check") : assetIcon("lucide:square"),
      ).style({
        width: 22,
        height: 22,
        tintColor: compareIds.value.includes(deal.id) ? COLORS.white : COLORS.primary,
      }),
    ]).style({ alignItems: "center", justifyContent: "center" }),
  )
    .style({
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: () => (compareIds.value.includes(deal.id) ? COLORS.primary : COLORS.accentSoft),
      alignItems: "center",
      justifyContent: "center",
      $pressed: { opacity: 0.8 },
    })
    .named(`history-compare-${deal.id}`)
    .onClick(() => {
      if (!toggleCompare(deal.id)) toast("Можно сравнить не больше 3 квартир")
    })

  return UIRow(card, pick, del).style({ gap: 8, alignItems: "center", marginTop: 10 })
}

export const historyTabScreen = UIScreen(
  UIScrollable(
    UIColumn(
      UIText("История квартир").style({
        color: COLORS.text,
        fontSize: 24,
        fontWeight: 700,
      }),
      UIText("Сохранённые отчёты и готовые демо-сделки").style({
        color: COLORS.textMuted,
        fontSize: 13,
        marginTop: 4,
      }),
      UIColumn(
        mascotBanner(
          "Архив проверок",
          "Нажмите на любую карточку, чтобы открыть расчёт расходов и чеклист.",
        ),
      ).style({ marginTop: 14 }),
      secondaryButton("Продолжить незавершённый осмотр", "history-continue", assetIcon("lucide:play"))
        .style({ marginTop: 12, display: () => (hasUnfinishedInspection() ? "flex" : "none") })
        .onClick(() => Router.push(inspectionScreen)),
      UIText("Отметьте 2–3 квартиры квадратиком справа, чтобы сравнить").style({
        color: COLORS.textMuted,
        fontSize: 12,
        marginTop: 12,
      }),
      primaryButton(
        "Сравнить выбранные",
        "history-compare",
        assetIcon("lucide:columns-3"),
      )
        .style({ marginTop: 10, display: () => (compareIds.value.length >= 2 ? "flex" : "none") })
        .onClick(() => Router.push(compareScreen)),
      UIColumn(() => savedDeals.value.map(historyCard)),
      UIText("Сохранённых проверок пока нет")
        .style({
          color: COLORS.textMuted,
          fontSize: 13,
          marginTop: 14,
          display: () => (savedDeals.value.length === 0 ? "flex" : "none"),
        }),
      primaryButton("Начать новую проверку", "history-new", assetIcon("lucide:plus"))
        .style({ marginTop: 18 })
        .onClick(() => UITabs.select("check")),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("history")
