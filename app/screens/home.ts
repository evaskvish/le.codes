import { DEMO_DEALS, getMoveInTotal, loadDemoDeal } from "../state"
import {
  COLORS,
  badgePill,
  formatRub,
  mascotAvatar,
  primaryButton,
  secondaryButton,
} from "../theme"
import type { DealDraft } from "../types"
import { analysisScreen } from "./analysis"

function demoCaseCard(deal: DealDraft) {
  const tone =
    deal.verdict === "safe" ? "safe" : deal.verdict === "discount" ? "warning" : "risk"
  const badgeText =
    deal.verdict === "safe"
      ? "Можно брать"
      : deal.verdict === "discount"
        ? "Со скидкой"
        : "Высокий риск"

  return UIButton(
    UIColumn(
      UIRow(
        badgePill(badgeText, tone),
        UISpacer(),
        UIText(`Старт: ${formatRub(getMoveInTotal(deal))}`).style({
          color: COLORS.primary,
          fontSize: 13,
          fontWeight: 700,
        }),
      ).style({ alignItems: "center" }),
      UIText(deal.title).style({
        color: COLORS.text,
        fontSize: 15,
        fontWeight: 700,
        marginTop: 10,
      }),
      UIRow(
        UIText(`${deal.address} · ${formatRub(deal.monthlyRent)} / мес`).style({
          color: COLORS.textMuted,
          fontSize: 13,
          flex: 1,
        }),
        UIImage(assetIcon("lucide:chevron-right")).style({
          width: 17,
          height: 17,
          tintColor: COLORS.textSubtle,
        }),
      ).style({ alignItems: "center", marginTop: 4 }),
    ),
  )
    .style({
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 18,
      padding: 16,
      marginTop: 10,
      alignItems: "stretch",
      boxShadow: "0 2px 8px rgba(25, 41, 35, 0.04)",
      $pressed: { opacity: 0.85 },
    })
    .named(`demo-${deal.id}`)
    .onClick(() => {
      loadDemoDeal(deal)
      Router.push(analysisScreen)
    })
}

export const homeScreen = UIScreen(
  UIScrollable(
    UIColumn(
      UIRow(
        mascotAvatar(50),
        UIColumn(
          UIText("Пёс-контроль").style({
            color: COLORS.primary,
            fontSize: 24,
            fontWeight: 700,
          }),
          UIText("Чистая сделка · защита арендатора").style({
            color: COLORS.textMuted,
            fontSize: 13,
            marginTop: 2,
          }),
        ).style({ flex: 1 }),
      ).style({ alignItems: "center", gap: 12 }),

      UIColumn(
        UIRow(
          badgePill("4 шага проверки", "safe"),
          UISpacer(),
          UIImage(assetIcon("lucide:shield-check")).style({
            width: 20,
            height: 20,
            tintColor: COLORS.primary,
          }),
        ).style({ alignItems: "center" }),
        UIText("Проверим объявление и подготовимся к показу").style({
          color: COLORS.text,
          fontSize: 17,
          fontWeight: 700,
          lineHeight: 22,
          marginTop: 10,
        }),
        UIText("Разберу текст, посчитаю реальные затраты первого месяца и проведу по чеклисту осмотра.").style({
          color: COLORS.textMuted,
          fontSize: 13,
          lineHeight: 19,
          marginTop: 6,
        }),
        primaryButton("Начать новую проверку", "start-check", assetIcon("lucide:search-check"))
          .style({ marginTop: 14 })
          .onClick(() => UITabs.select("check")),
      ).style({
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.accentBorder,
        borderRadius: 20,
        padding: 18,
        marginTop: 16,
        boxShadow: "0 4px 14px rgba(36, 91, 72, 0.08)",
      }),

      UIRow(
        secondaryButton("История", "open-history", assetIcon("lucide:folder-clock"))
          .style({ flex: 1 })
          .onClick(() => UITabs.select("history")),
        secondaryButton("Спросить пса", "open-chat", assetIcon("lucide:message-circle"))
          .style({ flex: 1 })
          .onClick(() => UITabs.select("chat")),
      ).style({ gap: 10, marginTop: 12 }),

      UIRow(
        UIText("Демо-кейсы для проверки").style({
          color: COLORS.text,
          fontSize: 17,
          fontWeight: 700,
          flex: 1,
        }),
        UIText("Нажмите").style({
          color: COLORS.textSubtle,
          fontSize: 12,
          fontWeight: 600,
        }),
      ).style({ alignItems: "center", marginTop: 22 }),

      ...DEMO_DEALS.map(demoCaseCard),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("home")
