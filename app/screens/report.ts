import {
  activeDeal,
  extraCosts,
  extraCostsTotal,
  checklist,
  getMoveInTotal,
  saveActiveDealToHistory,
} from "../state"
import {
  COLORS,
  badgePill,
  cardBox,
  formatRub,
  mascotBanner,
  primaryButton,
  secondaryButton,
  toneColors,
} from "../theme"
import { bargainArguments, bargainTitle, discountRows, reportText } from "../bargain"
import { stepHeader } from "./header"

function verdictInfo() {
  const deal = activeDeal.value
  const problems = checklist.value.filter((i) => i.status === "problem").length
  const hasRisk = deal.findings.some((f) => f.severity === "risk")

  if (hasRisk) {
    return {
      tone: "risk" as const,
      title: "Высокий риск",
      summary: "Обнаружены критические признаки риска (например, предоплата до показа). Рекомендую отказаться или перепроверить всё лично.",
    }
  }
  if (problems > 0 || deal.commission > 0) {
    return {
      tone: "warning" as const,
      title: "Можно брать, но со скидкой",
      summary: "Критичных угроз нет, но есть замечания по осмотру или дополнительные расходы — используйте их как аргумент для торга.",
    }
  }
  return {
    tone: "safe" as const,
    title: "Можно брать",
    summary: "Опасных триггеров и серьёзных проблем не выявлено. Проверьте оригинал договора перед подписанием.",
  }
}

/** Картинка-отчёт для системной отправки: share() принимает файл. */
async function reportCard(): Promise<File> {
  const W = 600
  const PAD = 28
  const lines: { text: string; bold?: boolean; color: string; size: number }[] = []
  const meas = new Canvas(W, 10)
  const wrap = (text: string, size: number, bold: boolean, color: string) => {
    meas.font = `${bold ? "bold " : ""}${size}px sans-serif`
    let line = ""
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word
      if (line && meas.measureText(next).width > W - PAD * 2) {
        lines.push({ text: line, bold, color, size })
        line = word
      } else line = next
    }
    if (line) lines.push({ text: line, bold, color, size })
  }
  const d = activeDeal.value
  const v = verdictInfo()
  wrap("Пёс-контроль · отчёт", 16, true, COLORS.primary)
  wrap(d.title, 22, true, COLORS.text)
  wrap(`Вердикт: ${v.title}`, 18, true, toneColors(v.tone).fg)
  wrap(`При заселении: ${formatRub(getMoveInTotal(d))} (аренда ${formatRub(d.monthlyRent)})`, 15, false, COLORS.text)
  if (extraCostsTotal() > 0) {
    wrap(`Доп. расходы при осмотре: ${formatRub(extraCostsTotal())}`, 15, true, COLORS.text)
    extraCosts.value.forEach((x) => wrap(`• ${x.title}: ${formatRub(x.amount)}`, 14, false, COLORS.textMuted))
  }
  wrap(`${bargainTitle()}:`, 16, true, COLORS.text)
  bargainArguments().forEach((a, i) => wrap(`${i + 1}. ${a}`, 14, false, COLORS.textMuted))
  const LH = (s: number) => Math.round(s * 1.45)
  const H = PAD * 2 + lines.reduce((s, l) => s + LH(l.size), 0) + 10
  const c = new Canvas(W, H, { pixelRatio: 2 })
  c.fillStyle = COLORS.surface
  c.fillRect(0, 0, W, H)
  let y = PAD
  for (const l of lines) {
    y += LH(l.size)
    c.fillStyle = l.color
    c.font = `${l.bold ? "bold " : ""}${l.size}px sans-serif`
    c.textAlign = "left"
    c.fillText(l.text, PAD, y - 5)
  }
  return c.toFile("report.png")
}

export const reportScreen = UIScreen(
  UIScrollable(
    UIColumn(
      stepHeader({
        name: "report",
        step: 4,
        title: "Итоговый отчёт",
      }),
      UIColumn(() => {
        const v = verdictInfo()
        const palette = toneColors(v.tone)
        return [
          UIColumn(
            UIRow(
              badgePill(v.title, v.tone),
              UISpacer(),
              UIText(formatRub(getMoveInTotal(activeDeal.value))).style({
                color: palette.fg,
                fontSize: 16,
                fontWeight: 700,
              }),
            ).style({ alignItems: "center" }),
            UIText(activeDeal.value.title).style({
              color: COLORS.text,
              fontSize: 18,
              fontWeight: 700,
              marginTop: 10,
            }),
            UIText(v.summary).style({
              color: COLORS.textMuted,
              fontSize: 14,
              lineHeight: 20,
              marginTop: 6,
            }),
          ).style({
            backgroundColor: COLORS.surface,
            borderWidth: 2,
            borderColor: palette.border,
            borderRadius: 18,
            padding: 16,
            marginTop: 14,
          }),
        ]
      }),
      cardBox(
        UIText("Сводка проверки").style({
          color: COLORS.text,
          fontSize: 15,
          fontWeight: 700,
        }),
        UIRow(
          UIText("Пунктов ОК:").style({ color: COLORS.textMuted, fontSize: 13, flex: 1 }),
          UIText(() => `${checklist.value.filter((i) => i.status === "ok").length}`).style({
            color: COLORS.primary,
            fontSize: 14,
            fontWeight: 700,
          }),
        ).style({ marginTop: 10 }),
        UIRow(
          UIText("Замечаний (Проблема):").style({ color: COLORS.textMuted, fontSize: 13, flex: 1 }),
          UIText(() => `${checklist.value.filter((i) => i.status === "problem").length}`).style({
            color: COLORS.risk,
            fontSize: 14,
            fontWeight: 700,
          }),
        ).style({ marginTop: 6 }),
        UIRow(
          UIText("Ежемесячная аренда:").style({ color: COLORS.textMuted, fontSize: 13, flex: 1 }),
          UIText(() => formatRub(activeDeal.value.monthlyRent)).style({
            color: COLORS.text,
            fontSize: 14,
            fontWeight: 700,
          }),
        ).style({ marginTop: 6 }),
        UIRow(
          UIText("Доп. расходы при осмотре:").style({ color: COLORS.textMuted, fontSize: 13, flex: 1 }),
          UIText(() => formatRub(extraCostsTotal())).style({
            color: COLORS.warning,
            fontSize: 14,
            fontWeight: 700,
          }),
        ).style({ marginTop: 6 }),
        UIRow(
          UIText("Реальный старт с доп. расходами:").style({ color: COLORS.textMuted, fontSize: 13, flex: 1 }),
          UIText(() => formatRub(getMoveInTotal(activeDeal.value) + extraCostsTotal())).style({
            color: COLORS.primary,
            fontSize: 14,
            fontWeight: 700,
          }),
        ).style({ marginTop: 6 }),
        UIColumn(() =>
          extraCosts.value.map((x) =>
            UIRow(
              UIText(`• ${x.title}`).style({ color: COLORS.text, fontSize: 12, flexGrow: 1, flexShrink: 1 }),
              UIText(formatRub(x.amount)).style({ color: COLORS.text, fontSize: 12, fontWeight: 600 }),
            ).style({ marginTop: 4, gap: 8 }),
          ),
        ),
      ).style({ marginTop: 12 }),
      cardBox(
        UIText("Расчёт скидки").style({ color: COLORS.text, fontSize: 15, fontWeight: 700 }),
        UIColumn(() =>
          discountRows().map((r) =>
            UIRow(
              UIText(r.label).style({
                color: r.total ? COLORS.text : COLORS.textMuted,
                fontSize: 13,
                fontWeight: r.total ? 700 : 400,
                flexGrow: 1,
                flexShrink: 1,
              }),
              UIText(r.value).style({
                color: r.total ? COLORS.primary : COLORS.text,
                fontSize: 13,
                fontWeight: 700,
              }),
            )
              .style({ marginTop: 8, gap: 8, pt: r.total ? 8 : 0, borderTopWidth: r.total ? 1 : 0, borderTopColor: COLORS.border }),
          ),
        ),
      ).style({ marginTop: 12, display: () => (discountRows().length > 0 ? "flex" : "none") }),
      cardBox(
        UIText(() => bargainTitle()).style({ color: COLORS.text, fontSize: 15, fontWeight: 700 }),
        UIColumn(() =>
          bargainArguments().map((a, i) =>
            UIRow(
              UIText(`${i + 1}.`).style({ color: COLORS.primary, fontSize: 13, fontWeight: 700, width: 20 }),
              UIText(a).style({
                color: COLORS.text,
                fontSize: 13,
                lineHeight: 19,
                flexGrow: 1,
                flexShrink: 1,
              }),
            ).style({ marginTop: 8 }),
          ),
        ),
      ).style({ marginTop: 12 }),
      UIColumn(
        mascotBanner(
          "Совет по переговорам",
          "Зафиксируйте все найденные недочёты и показания счётчиков в акте приёма-передачи — это защитит ваш залог.",
        ),
      ).style({ marginTop: 12 }),
      primaryButton(
        "Сохранить и вернуться на главную",
        "report-save-home",
        assetIcon("lucide:check"),
      )
        .style({ marginTop: 18 })
        .onClick(() => {
          activeDeal.value = { ...activeDeal.value, extras: extraCostsTotal(), checklist: checklist.value }
          saveActiveDealToHistory()
          toast("Проверка сохранена в историю")
          Router.pop(0)
          UITabs.select("home")
        }),
      secondaryButton(
        "Поделиться отчётом",
        "report-share",
        assetIcon("lucide:share-2"),
      )
        .style({ marginTop: 10 })
        .onClick(async () => {
          try {
            share(await reportCard(), reportText(verdictInfo().title))
          } catch {
            toast("Не удалось поделиться отчётом")
          }
        }),
      secondaryButton(
        "Скопировать текст",
        "report-copy",
        assetIcon("lucide:copy"),
      )
        .style({ marginTop: 10 })
        .onClick(() => {
          clipboard.write(reportText(verdictInfo().title))
          toast("Отчёт скопирован в буфер обмена")
        }),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("report")
