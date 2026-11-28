import { activeDeal, askDog, chatBusy, chatMessages } from "../state"
import { COLORS, badgePill, formatRub } from "../theme"
import type { ChatEntry } from "../types"

function bubble(msg: ChatEntry) {
  const isDog = msg.role === "dog"
  return UIBox(
    UIText(msg.text).style({
      color: isDog ? COLORS.text : COLORS.white,
      fontSize: 14,
      lineHeight: 20,
    }),
  ).style({
    backgroundColor: isDog ? COLORS.surface : COLORS.primary,
    borderWidth: isDog ? 1 : 0,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 14,
    maxWidth: "85%",
    alignSelf: isDog ? "flex-start" : "flex-end",
    marginTop: 8,
  })
}

function quickChip(text: string, name: string) {
  return UIButton(
    UIText(text).style({ color: COLORS.primary, fontSize: 12, fontWeight: 600 }),
  )
    .style({
      backgroundColor: COLORS.accentSoft,
      borderWidth: 1,
      borderColor: COLORS.accentBorder,
      borderRadius: 999,
      paddingVertical: 7,
      paddingHorizontal: 12,
      $pressed: { opacity: 0.8 },
    })
    .named(name)
    .onClick(() => askDog(text))
}

const composer = UITextArea({
  placeholder: "Задайте вопрос Псу-защитнику...",
})
  .style({
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.text,
    minHeight: 42,
    maxHeight: 110,
  })
  .named("chat-input")

const sendBtn = UIButton(
  UIColumn(
    UIImage(assetIcon("lucide:send")).style({
      width: 19,
      height: 19,
      tintColor: COLORS.white,
    }),
  ).style({ alignItems: "center", justifyContent: "center" }),
)
  .style({
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    $pressed: { opacity: 0.85 },
  })
  .named("chat-send")
  .onClick(() => {
    const text = composer.value
    composer.value = ""
    askDog(text)
  })

export const chatTabScreen = UIScreen(
  UIColumn(
    UIColumn(
      UIRow(
        UIText("Пёс-защитник").style({
          color: COLORS.text,
          fontSize: 22,
          fontWeight: 700,
          flex: 1,
        }),
        badgePill("Контекст сделки", "safe"),
      ).style({ alignItems: "center" }),
      UIText(() => `${activeDeal.value.title} · ${formatRub(activeDeal.value.monthlyRent)} / мес`).style({
        color: COLORS.textMuted,
        fontSize: 13,
        marginTop: 4,
      }),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: 12,
      backgroundColor: COLORS.surface,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
    }),
    UIScrollable(
      UIColumn(
        UIColumn(() => chatMessages.value.map(bubble)),
        UIText("Пёс думает…").style({
          color: COLORS.textMuted,
          fontSize: 13,
          marginTop: 8,
          display: () => (chatBusy.value ? "flex" : "none"),
        }),
      ).style({
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 16,
      }),
    ).style({ flex: 1 }),
    UIColumn(
      UIRow(
        quickChip("Как торговаться?", "chip-bargain"),
        quickChip("Что в договоре?", "chip-contract"),
        quickChip("Про предоплату", "chip-prepay"),
      ).style({ gap: 6, flexWrap: "wrap", marginBottom: 10 }),
      UIRow(composer, sendBtn).style({ gap: 8, alignItems: "flex-end" }),
    ).style({
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 12,
      backgroundColor: COLORS.surface,
      borderTopWidth: 1,
      borderTopColor: COLORS.border,
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("chat")
