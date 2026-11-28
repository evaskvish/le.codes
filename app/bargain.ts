import { activeDeal, checklist, defectAnalysis, extraCosts, extraCostsTotal, getMoveInTotal, inspectionNotes } from "./state"
import { formatRub } from "./theme"

const r500 = (x: number) => Math.round(x / 500) * 500
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const range = (max: number) => {
  const lo = r500(max * 0.6)
  return lo >= max || lo <= 0 ? formatRub(max) : `${formatRub(lo)}–${formatRub(max)}`
}

type Sev = "minor" | "notable" | "serious"
export type DiscountRow = { label: string; value: string; total?: boolean }

const DEFECT_IDS = ["water", "sockets", "windows", "cleanliness"]
const KEYWORDS: Record<string, RegExp> = {
  cleanliness: /чист|клининг|гряз|убор|запах|плесен|грибок/i,
  water: /вод|шланг|кран|сантех|смесит|слив|протеч/i,
  sockets: /розет|техник|машин|холодил|плит|шланг|провод/i,
  windows: /окн|замок|замк|утепл|сквоз|шум/i,
}

function stopFactors() {
  const deal = activeDeal.value
  const list = checklist.value
  const hasRisk = deal.findings.some((f) => f.severity === "risk")
  const egrn = list.some((i) => i.id === "doc-egrn" && i.status === "problem")
  return { hasRisk, egrn, stop: hasRisk || egrn }
}

function severityOf(id: string): Sev {
  const ai = (defectAnalysis.value[id] ?? []).join(" ")
  if (/серьёзно|серьезно|плесен|протеч|не работает/i.test(ai)) return "serious"
  if (/заметно/i.test(ai)) return "notable"
  if (ai.trim()) return "minor"
  return (inspectionNotes.value[id] ?? "").trim() ? "notable" : "minor"
}

export function bargainTitle(): string {
  const s = stopFactors()
  if (s.stop) return "Рекомендации по безопасности"
  return plan().soft ? "Мягкий торг" : "Аргументы для торга"
}

interface Plan {
  soft: boolean
  lines: string[]
  rows: DiscountRow[]
}

function plan(): Plan {
  const deal = activeDeal.value
  const rent = deal.monthlyRent
  const list = checklist.value
  const extra = extraCostsTotal()
  const lines: string[] = []
  const rows: DiscountRow[] = []

  const meters = list.some((i) => i.id === "meters" && i.status === "problem")
  const metersLine =
    "Счётчики: зафиксируйте показания цифрами и фото в акте приёма-передачи и закройте долги прежних жильцов до заезда."

  let oneTimeBase = 0
  const oneRows: DiscountRow[] = []
  if (extra > 0) {
    const e = Math.min(extra, rent * 0.2)
    oneTimeBase += e
    oneRows.push({ label: "Подтверждённые доп. расходы", value: formatRub(r500(e)) })
    lines.push(
      `При осмотре выявлены дополнительные расходы на ${extraCosts.value.map((x) => x.title.toLowerCase()).join(", ")}. Они не были указаны в объявлении, прошу учесть их при расчёте за первый месяц.`,
    )
  }
  let oneTimeOther = 0
  if (deal.commission > 0) {
    const c = Math.min(deal.commission * 0.25, rent * 0.12)
    oneTimeOther += c
    oneRows.push({ label: "Часть комиссии посредника", value: formatRub(r500(c)) })
    lines.push("Комиссия посредника заметно увеличивает стартовые расходы. Прошу разделить её или частично компенсировать.")
  }

  let monthly = 0
  let cosmetic = 0
  const monthlyRows: DiscountRow[] = []
  const costTexts = extraCosts.value.map((x) => x.title).join(" ")
  const problemDefects = list.filter((i) => DEFECT_IDS.includes(i.id) && i.status === "problem")
  for (const it of problemDefects) {
    if (KEYWORDS[it.id].test(costTexts)) continue
    if (it.id === "cleanliness") {
      const txt = `${(defectAnalysis.value[it.id] ?? []).join(" ")} ${inspectionNotes.value[it.id] ?? ""}`
      if (/плесен|грибок|сырост|канализ|стойк|серьёзно|серьезно/i.test(txt)) {
        const v = clamp(rent * 0.08, 3000, 5000)
        monthly += v
        monthlyRows.push({ label: `Плесень / запах: ${it.title}`, value: `${formatRub(r500(v))} / мес` })
        lines.push("Обнаружена плесень или стойкий запах: прошу устранить причину за счёт собственника до заезда, иначе — снизить ставку.")
      } else if (txt.trim()) {
        const v = clamp(rent * 0.07, 3000, 5000)
        cosmetic += v
        oneRows.push({ label: "Генеральная уборка / химчистка", value: formatRub(r500(v)) })
        lines.push("Требуется генеральная уборка или химчистка до комфортного состояния — прошу компенсировать это в первом месяце.")
      } else {
        const v = clamp(rent * 0.04, 1500, 3000)
        cosmetic += v
        oneRows.push({ label: "Клининг: квартира не подготовлена", value: formatRub(r500(v)) })
        lines.push("Квартира не подготовлена к заезду — прошу разовую уступку на клининг в первый месяц.")
      }
      continue
    }
    const sev = severityOf(it.id)
    if (sev === "minor") {
      const v = clamp(rent * 0.03, 1000, 2000)
      cosmetic += v
      oneRows.push({ label: `Мелочь: ${it.title}`, value: formatRub(r500(v)) })
      lines.push(`При осмотре отмечено: «${it.title}». Это мелкий недочёт, прошу небольшую уступку за первый месяц.`)
    } else if (sev === "notable") {
      const v = clamp(rent * 0.04, 1500, 3000)
      monthly += v
      monthlyRows.push({ label: `Неудобство: ${it.title}`, value: `${formatRub(r500(v))} / мес` })
      lines.push(`«${it.title}»: заметное неудобство в повседневной жизни. Прошу снизить ставку или устранить его до заселения.`)
    } else {
      const v = clamp(rent * 0.08, 3000, 5000)
      monthly += v
      monthlyRows.push({ label: `Проблема: ${it.title}`, value: `${formatRub(r500(v))} / мес` })
      lines.push(`«${it.title}»: серьёзная проблема. Прошу устранить её за счёт собственника до заселения, иначе — снизить ставку.`)
    }
  }

  const doubled = (t: string) =>
    /комисс/i.test(t) ||
    problemDefects.some((i) => KEYWORDS[i.id].test(t)) ||
    (costTexts && extraCosts.value.some((x) => t.toLowerCase().includes(x.title.toLowerCase().slice(0, 5))))
  const warns = deal.findings.filter((f) => f.severity === "warning" && !doubled(`${f.title} ${f.quote}`))
  if (warns.length > 0) {
    const v = clamp(rent * 0.03, 1000, 1500)
    monthly += v
    monthlyRows.push({ label: `Из объявления: ${warns[0].title}`, value: `${formatRub(r500(v))} / мес` })
    lines.push(`В объявлении указан недостаток: «${warns[0].title}». Он не отражён в цене, прошу учесть его в ставке.`)
  }

  const clean =
    extra === 0 &&
    deal.commission <= 0 &&
    problemDefects.length === 0 &&
    !deal.findings.some((f) => f.severity === "warning")

  if (clean) {
    const m = clamp(rent * 0.04, 1000, 2000)
    const o = clamp(rent * 0.04, 2000, 3000)
    rows.push(
      { label: "Уступка в месяц", value: `${formatRub(r500(m))} / мес` },
      { label: "Или разовая уступка", value: formatRub(r500(o)) },
    )
    lines.push(
      "Готов заключить договор на год и дольше, это снижает вам риск простоя квартиры. Прошу уступку взамен.",
      "Могу оплатить несколько месяцев вперёд и заселиться быстро.",
      "Заселюсь аккуратно: без животных и курения.",
    )
    if (meters) lines.push(metersLine)
    return { soft: true, lines, rows }
  }

  const monthlyCap = rent * 0.12
  const oneCap = rent * 0.15
  let overLimit = false
  if (monthly > monthlyCap) {
    monthly = monthlyCap
    overLimit = true
  }
  let oneOther = oneTimeOther + cosmetic
  if (oneOther > oneCap) {
    oneOther = oneCap
    overLimit = true
  }
  const oneTotal = oneTimeBase + oneOther

  rows.push(...oneRows)
  if (oneTotal > 0) rows.push({ label: "Разовая скидка за 1-й месяц", value: range(r500(oneTotal)), total: true })
  rows.push(...monthlyRows)
  if (monthly > 0) rows.push({ label: "Снижение ставки (до 12%)", value: `${range(r500(monthly))} / мес`, total: true })

  if (overLimit) {
    lines.push(
      "Недочётов набралось много. Прошу устранить проблемы за счёт собственника до подписания договора; если это невозможно, поищу другой вариант.",
    )
  }
  if (deal.deposit >= rent * 1.5 && rent > 0) {
    lines.push("Залог от 1,5× аренды — это большая нагрузка при заезде. Прошу снизить его до одного месяца или разбить на два платежа.")
  }
  if (meters) lines.push(metersLine)
  if (lines.length === 0) lines.push("Прошу разбить залог и зафиксировать условия его возврата в договоре.")
  return { soft: false, lines, rows }
}

export function discountRows(): DiscountRow[] {
  if (stopFactors().stop) return []
  return plan().rows
}

export function bargainArguments(): string[] {
  const s = stopFactors()
  if (s.stop) {
    const l = [
      "Не переводите деньги до личного осмотра и проверки документов.",
      "Сверьте паспорт собственника и свежую выписку ЕГРН, ФИО должны совпадать с договором.",
      "Если собственник отказывается показать документы или давит срочностью — откажитесь от сделки.",
    ]
    if (s.egrn) l.unshift("При осмотре отмечена проблема с паспортом или выпиской ЕГРН: торг не рекомендуется, сначала проверьте документы.")
    return l
  }
  return plan().lines
}

export function reportText(verdict: string): string {
  const d = activeDeal.value
  const extra = extraCostsTotal()
  const head = [
    "Пёс-контроль · отчёт",
    d.title,
    `Вердикт: ${verdict}`,
    `При заселении: ${formatRub(getMoveInTotal(d))} (аренда ${formatRub(d.monthlyRent)})`,
  ]
  if (extra > 0) {
    head.push(`Доп. расходы при осмотре: ${formatRub(extra)}; старт с ними: ${formatRub(getMoveInTotal(d) + extra)}`)
    extraCosts.value.forEach((x) => head.push(`• ${x.title}: ${formatRub(x.amount)}`))
  }
  const rows = discountRows()
  if (rows.length > 0) head.push("", "Расчёт скидки:", ...rows.map((r) => `${r.label}: ${r.value}`))
  head.push("", `${bargainTitle()}:`, ...bargainArguments().map((a, i) => `${i + 1}. ${a}`))
  return head.join("\n")
}
