import { activeDeal, getMoveInTotal } from "../state"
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
import type { RiskFinding } from "../types"
import { stepHeader } from "./header"
import { inspectionScreen } from "./inspection"

function costLegendItem(dotColor: string, label: string, amount: () => string) {
  return UIColumn(
    UIRow(
      UIBox().style({
        width: 8,
        height: 8,
        borderRadius: 999,
        backgroundColor: dotColor,
      }),
      UIText(label).style({ color: COLORS.textMuted, fontSize: 12 }),
    ).style({ alignItems: "center", gap: 5 }),
    UIText(amount).style({
      color: COLORS.text,
      fontSize: 13,
      fontWeight: 700,
      marginTop: 3,
    }),
  ).style({ flex: 1 })
}

function findingCard(f: RiskFinding) {
  const tone = f.severity === "risk" ? "risk" : f.severity === "warning" ? "warning" : "safe"
  const palette = toneColors(tone)
  const badgeLabel = f.severity === "risk" ? "Риск" : f.severity === "warning" ? "Внимание" : "Плюс"

  return UIColumn(
    UIRow(
      UIText(f.title).style({
        color: COLORS.text,
        fontSize: 15,
        fontWeight: 700,
        flex: 1,
      }),
      badgePill(badgeLabel, tone),
    ).style({ alignItems: "center", gap: 8 }),
    UIBox(
      UIText(`«${f.quote}»`).style({
        color: palette.fg,
        fontSize: 13,
        fontWeight: 500,
      }),
    ).style({
      backgroundColor: palette.bg,
      borderRadius: 10,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginTop: 8,
      display: f.quote ? "flex" : "none",
    }),
    UIText(f.tip).style({
      color: COLORS.textMuted,
      fontSize: 13,
      lineHeight: 18,
      marginTop: 8,
    }),
  ).style({
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
  })
}

/** Вопросы собственнику: по найденным факторам и параметрам сделки. */
function ownerQuestions(): string[] {
  const d = activeDeal.value
  const text = `${d.rawText} ${d.findings.map((f) => `${f.title} ${f.quote}`).join(" ")}`.toLowerCase()
  const qs: string[] = [
    "Вы собственник квартиры? Можно увидеть документы на право собственности (выписку из ЕГРН)?",
    "Можно осмотреть квартиру до любых платежей и подписания договора?",
  ]
  if (/предоплат|аванс|бронь|задаток/.test(text))
    qs.push("Почему нужна предоплата до показа? Готовы ли вы оформить расписку и договор перед оплатой?")
  if (/срочн|сегодня|последн|быстр|успей/.test(text))
    qs.push("Почему нужно решать срочно? Могу ли я взять 1–2 дня на проверку условий?")
  if (d.commission > 0)
    qs.push(`За что именно комиссия ${formatRub(d.commission)} и кому она платится? Можно ли её снизить или убрать?`)
  if (d.deposit > 0)
    qs.push(`Залог ${formatRub(d.deposit)} возвращается полностью? В какой срок и при каких условиях вы удерживаете часть?`)
  qs.push("Что входит в стоимость: коммунальные платежи, интернет, счётчики? Сколько платят в зимний месяц?")
  qs.push("Какой срок договора, как можно его расторгнуть и как изменяется арендная плата?")
  if (d.findings.some((f) => f.severity === "risk"))
    qs.push("Можете письменно подтвердить все условия из объявления в договоре?")
  return qs
}

const CHART_W = 300

/** Две полосы: заявленная аренда и реальная сумма заселения. */
function costCompareCanvas(rent: number, total: number): Canvas {
  const c = new Canvas(CHART_W, 56, { pixelRatio: 2 })
  const max = Math.max(total, 1)
  const rentW = Math.max(8, Math.round((rent / max) * CHART_W))
  c.fillStyle = COLORS.accentBorder
  c.beginPath()
  c.roundRect(0, 4, rentW, 18, 9)
  c.fill()
  c.fillStyle = COLORS.primary
  c.beginPath()
  c.roundRect(0, 32, CHART_W, 18, 9)
  c.fill()
  return c
}

function riskScore(findings: RiskFinding[]): number {
  let s = 12
  for (const f of findings) s += f.severity === "risk" ? 38 : f.severity === "warning" ? 14 : -8
  return Math.max(0, Math.min(100, s))
}

/** Шкала риска: зелёная, жёлтая и красная зоны с маркером. */
function riskGaugeCanvas(score: number): Canvas {
  const c = new Canvas(CHART_W, 30, { pixelRatio: 2 })
  const PADX = 11
  const inner = CHART_W - PADX * 2
  const seg = inner / 3
  const zones = [COLORS.primary, COLORS.warning, COLORS.risk]
  zones.forEach((color, i) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(PADX + i * seg + (i > 0 ? 2 : 0), 10, seg - (i > 0 ? 2 : 0), 10, 5)
    c.fill()
  })
  const x = PADX + (score / 100) * inner
  c.fillStyle = COLORS.white
  c.strokeStyle = COLORS.text
  c.lineWidth = 3
  c.beginPath()
  c.arc(x, 15, 8, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  return c
}

function riskLabel(score: number): { text: string; tone: "safe" | "warning" | "risk" } {
  if (score < 34) return { text: "Низкий риск", tone: "safe" }
  if (score < 67) return { text: "Средний риск", tone: "warning" }
  return { text: "Высокий риск", tone: "risk" }
}

function costBarSegment(color: string, flexWeight: number) {
  return UIBox().style({
    flex: Math.max(flexWeight, 1),
    height: 10,
    backgroundColor: color,
    borderRadius: 999,
  })
}

export const analysisScreen = UIScreen(
  UIScrollable(
    UIColumn(
      stepHeader({
        name: "analysis",
        step: 2,
        title: "Анализ объявления",
      }),
      UIColumn(() => [
        mascotBanner(
          "Рентген сделки",
          `По объявлению «${activeDeal.value.title}» нашёл ${activeDeal.value.findings.length} ключевых пункта(ов). Обратите внимание на структуру платежей.`,
        ),
      ]).style({ marginTop: 14 }),
      cardBox(
        UIRow(
          UIText("Расходы при заселении").style({
            color: COLORS.text,
            fontSize: 16,
            fontWeight: 700,
            flex: 1,
          }),
          badgePill("1-й месяц", "safe"),
        ).style({ alignItems: "center" }),
        UIText(() => formatRub(getMoveInTotal(activeDeal.value))).style({
          color: COLORS.primary,
          fontSize: 28,
          fontWeight: 700,
          marginTop: 8,
        }),
        UIRow(() => [
          costBarSegment(COLORS.primary, activeDeal.value.monthlyRent),
          costBarSegment(COLORS.warning, activeDeal.value.deposit),
          costBarSegment(COLORS.risk, activeDeal.value.commission),
        ]).style({ gap: 4, marginTop: 12 }),
        UIRow(
          costLegendItem(COLORS.primary, "Аренда", () => formatRub(activeDeal.value.monthlyRent)),
          costLegendItem(COLORS.warning, "Залог", () => formatRub(activeDeal.value.deposit)),
          costLegendItem(COLORS.risk, "Комиссия", () => formatRub(activeDeal.value.commission)),
        ).style({ gap: 8, marginTop: 12 }),
      ).style({ marginTop: 14 }),
      cardBox(
        UIText("Заявлено и реально").style({ color: COLORS.text, fontSize: 16, fontWeight: 700 }),
        UIColumn(() => {
          const d = activeDeal.value
          return [
            UIImage(costCompareCanvas(d.monthlyRent, getMoveInTotal(d))).style({
              width: "100%",
              aspectRatio: CHART_W / 56,
              marginTop: 10,
            }),
          ]
        }),
        UIRow(
          UIText(() => `Заявленная цена: ${formatRub(activeDeal.value.monthlyRent)}`).style({
            color: COLORS.textMuted,
            fontSize: 12,
            flex: 1,
          }),
          UIText(() => `Реально: ${formatRub(getMoveInTotal(activeDeal.value))}`).style({
            color: COLORS.primary,
            fontSize: 12,
            fontWeight: 700,
          }),
        ).style({ marginTop: 6 }),
      ).style({ marginTop: 12 }),
      cardBox(
        UIRow(
          UIText("Шкала риска").style({ color: COLORS.text, fontSize: 16, fontWeight: 700, flex: 1 }),
          UIColumn(() => {
            const r = riskLabel(riskScore(activeDeal.value.findings))
            return [badgePill(r.text, r.tone)]
          }),
        ).style({ alignItems: "center" }),
        UIColumn(() => [
          UIImage(riskGaugeCanvas(riskScore(activeDeal.value.findings))).style({
            width: "100%",
            aspectRatio: CHART_W / 30,
            marginTop: 10,
          }),
        ]),
      ).style({ marginTop: 12 }),
      UIText("Найденные факторы и цитаты").style({
        color: COLORS.text,
        fontSize: 16,
        fontWeight: 700,
        marginTop: 18,
      }),
      UIColumn(() => activeDeal.value.findings.map(findingCard)),
      cardBox(
        UIText("Вопросы собственнику").style({ color: COLORS.text, fontSize: 16, fontWeight: 700 }),
        UIColumn(() =>
          ownerQuestions().map((q, i) =>
            UIRow(
              UIText(`${i + 1}.`).style({ color: COLORS.primary, fontSize: 13, fontWeight: 700, width: 20 }),
              UIText(q).style({ color: COLORS.text, fontSize: 13, lineHeight: 19, flexGrow: 1, flexShrink: 1 }),
            ).style({ marginTop: 8 }),
          ),
        ).named("owner-questions"),
        secondaryButton("Скопировать вопросы", "analysis-copy-questions", assetIcon("lucide:copy"))
          .style({ marginTop: 12 })
          .onClick(() => {
            clipboard.write(ownerQuestions().map((q, i) => `${i + 1}. ${q}`).join("\n"))
            toast("Вопросы скопированы")
          }),
      ).style({ marginTop: 18 }),
      primaryButton(
        "Перейти к осмотру квартиры",
        "analysis-next",
        assetIcon("lucide:clipboard-check"),
      )
        .style({ marginTop: 18 })
        .onClick(() => Router.push(inspectionScreen)),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("analysis")
