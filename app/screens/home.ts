import { COLORS, formatRub, primaryButton, secondaryButton } from "../theme"
import { chatScreen, historyScreen, listingScreen } from "./sections"

function demoCaseCard(title: string, badge: string, badgeColor: string, price: number) {
  return UIColumn(
    UIRow(
      UIText(title).style({ color: COLORS.text, fontSize: 15, fontWeight: "600", flex: 1 }),
      UIText(badge).style({ color: badgeColor, fontSize: 12, fontWeight: "700" }),
    ).style({ alignItems: "center", gap: 8 }),
    UIText(`Аренда: ${formatRub(price)} / мес`).style({
      color: COLORS.textMuted,
      fontSize: 13,
      marginTop: 4,
    }),
  ).style({
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
  })
}

export const homeScreen = UIScreen(
  UIScrollable(
    UIColumn(
      UIColumn(
        UIText("Пёс-контроль").style({ color: COLORS.primary, fontSize: 28, fontWeight: "800" }),
        UIText("Чистая сделка — проверка квартир и объявлений").style({
          color: COLORS.textMuted,
          fontSize: 15,
          marginTop: 4,
        }),
      ),
      UIColumn(
        UIText("Пёс-защитник на связи").style({
          color: COLORS.primary,
          fontSize: 15,
          fontWeight: "700",
        }),
        UIText(
          "Помогу проверить объявление, посчитать реальные расходы при заселении и провести осмотр квартиры.",
        ).style({ color: COLORS.text, fontSize: 14, marginTop: 6 }),
      ).style({
        backgroundColor: COLORS.accent,
        borderRadius: 18,
        padding: 16,
        marginTop: 16,
      }),
      primaryButton("Начать проверку квартиры", "start-check")
        .style({ marginTop: 18 })
        .onClick(() => Router.push(listingScreen)),
      UIRow(
        secondaryButton("История квартир", "open-history")
          .style({ flex: 1 })
          .onClick(() => Router.push(historyScreen)),
        secondaryButton("Спросить пса", "open-chat")
          .style({ flex: 1 })
          .onClick(() => Router.push(chatScreen)),
      ).style({ gap: 10, marginTop: 10 }),
      UIText("Демо-кейсы (каркас)").style({
        color: COLORS.text,
        fontSize: 16,
        fontWeight: "700",
        marginTop: 24,
      }),
      demoCaseCard("1-к у метро, от собственника", "Можно брать", COLORS.primary, 42000),
      demoCaseCard("Студия, срочный заезд", "Со скидкой", COLORS.warning, 35000),
      demoCaseCard("Евродвушка, предоплата до показа", "Высокий риск", COLORS.risk, 30000),
    ).style({ padding: 20, paddingTop: 52, paddingBottom: 32 }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("home")
