import { askDog as askDogServer, reviewListing } from "./chat.server"
import { analyzeDefectPhoto } from "./photos.server"
import { extractListingText as extractListingTextServer } from "./analysis.server"

export const analyzeListingRemote = (text: string) => reviewListing(text)
export const extractListingTextRemote = (photo: File) => extractListingTextServer(photo)
import { formatRub } from "./theme"
import type { ChatEntry, ChecklistItem, ChecklistStatus, DealDraft, RiskFinding } from "./types"

const AI_COOLDOWN_MS = 5000
let aiNextAllowed = 0

/** Секунд до следующего разрешённого ИИ-запроса (0 — можно). */
export function aiCooldownLeft(): number {
  return Math.max(0, Math.ceil((aiNextAllowed - Date.now()) / 1000))
}

/** Запускает ИИ-запрос не чаще раза в 5 с: иначе тост и null. */
export async function withAiCooldown<T>(run: () => Promise<T>): Promise<T | null> {
  const left = aiCooldownLeft()
  if (left > 0) {
    toast(`Подождите ${left} с перед следующим запросом к ИИ`)
    return null
  }
  aiNextAllowed = Date.now() + 60000
  try {
    return await run()
  } finally {
    aiNextAllowed = Date.now() + AI_COOLDOWN_MS
  }
}

export const DEMO_DEALS: DealDraft[] = [
  {
    id: "demo-safe",
    title: "1-к у м. Сокол, от собственника",
    address: "ул. Алабяна, 12 · 38 м²",
    monthlyRent: 42000,
    deposit: 42000,
    commission: 0,
    rawText:
      "Сдаётся светлая 1-комнатная квартира от собственника, без комиссии. Показ в удобное время, документы на руках, договор на 11 месяцев, залог можно разбить на 2 платежа.",
    verdict: "safe",
    findings: [
      {
        id: "f-owner",
        title: "Собственник без комиссии",
        quote: "от собственника, без комиссии",
        severity: "ok",
        tip: "Комиссия 0 ₽, но на просмотре всё равно проверьте паспорт и выписку ЕГРН.",
      },
      {
        id: "f-deposit",
        title: "Гибкий залог в договоре",
        quote: "залог можно разбить на 2 платежа",
        severity: "ok",
        tip: "Зафиксируйте порядок возврата залога и график платежей в договоре.",
      },
    ],
    updatedAt: 1,
  },
  {
    id: "demo-discount",
    title: "Студия у парка, срочный заезд",
    address: "пр-т Мира, 84 · 26 м²",
    monthlyRent: 35000,
    deposit: 35000,
    commission: 17500,
    rawText:
      "Уютная студия, заезд сегодня-завтра, торг при просмотре, комиссия 50%. Счётчики оплачиваются отдельно, техника базовая, стиральная машина требует замены шланга.",
    verdict: "discount",
    findings: [
      {
        id: "f-comm",
        title: "Комиссия 50% повышает старт",
        quote: "комиссия 50%",
        severity: "warning",
        tip: "Попробуйте договориться о скидке 3 000–5 000 ₽ в первый месяц или переносе ремонта за счёт собственника.",
      },
      {
        id: "f-hose",
        title: "Отмечен дефект техники",
        quote: "стиральная машина требует замены шланга",
        severity: "warning",
        tip: "Попросите заменить шланг до заезда или запишите это в акт приёма-передачи.",
      },
    ],
    updatedAt: 2,
  },
  {
    id: "demo-risk",
    title: "Евродвушка, предоплата до показа",
    address: "Центр · 48 м²",
    monthlyRent: 30000,
    deposit: 30000,
    commission: 15000,
    rawText:
      "Срочно! Цена ниже рынка, много желающих. Для брони просмотра переведите 5 000 ₽ на карту, ключи привезу потом. Агентство берёт 50% комиссии.",
    verdict: "high_risk",
    findings: [
      {
        id: "f-prepay",
        title: "Требуют предоплату до показа",
        quote: "Для брони просмотра переведите 5 000 ₽ на карту",
        severity: "risk",
        tip: "Классический признак риска: не переводите деньги до личного осмотра квартиры и проверки документов.",
      },
      {
        id: "f-keys",
        title: "Нет подтверждения доступа",
        quote: "ключи привезу потом",
        severity: "risk",
        tip: "Отказывайтесь от сделок без показа квартиры и оригинала паспорта владельца.",
      },
      {
        id: "f-price",
        title: "Аномально низкая цена + спешка",
        quote: "Цена ниже рынка, много желающих",
        severity: "warning",
        tip: "Давление срочностью используют, чтобы вы не успели проверить собственника.",
      },
    ],
    updatedAt: 3,
  },
]

export function defaultChecklist(): ChecklistItem[] {
  return [
    {
      id: "doc-egrn",
      category: "Документы",
      title: "Паспорт и выписка ЕГРН",
      instruction: "Сверьте ФИО в паспорте, договоре и свежей выписке из ЕГРН.",
      status: "pending",
    },
    {
      id: "meters",
      category: "Счётчики",
      title: "Показания воды и света",
      instruction: "Сфотографируйте текущие цифры на счётчиках и внесите их в акт.",
      status: "pending",
    },
    {
      id: "water",
      category: "Сантехника",
      title: "Напор воды и слив",
      instruction: "Откройте горячую и холодную воду, проверьте запах и протечки под раковиной.",
      status: "pending",
    },
    {
      id: "sockets",
      category: "Электрика",
      title: "Розетки, Wi-Fi и техника",
      instruction: "Проверьте включение плиты, холодильника и стиральной машины.",
      status: "pending",
    },
    {
      id: "windows",
      category: "Комфорт",
      title: "Окна, замки и шум",
      instruction: "Закройте окна, проверьте сквозняки, замки входной двери и подъезд.",
      status: "pending",
    },
    {
      id: "cleanliness",
      category: "Общая чистота",
      title: "Запах, грязь и плесень",
      instruction: "Проверьте неприятный запах, грязь, плесень в углах и ванной, следы насекомых, состояние шкафов и вытяжки.",
      status: "pending",
    },
  ]
}

const QUOTE_RULES: [RegExp, RegExp][] = [
  [/prepay|pre|advance|book/, /предоплат|аванс|перевед|брон|задаток/i],
  [/rush|urgent/, /срочн|много желающих|сегодня|успей/i],
  [/comm/, /комисс/i],
  [/owner/, /собственник/i],
  [/price|cheap|low/, /ниже рынка|дешев|цена/i],
  [/key/, /ключ/i],
  [/doc/, /документ|егрн|паспорт/i],
]

/** Настоящая цитата: фрагмент исходного текста с ключевым словом правила. */
function realQuote(id: string, source: string): string {
  const rule = QUOTE_RULES.find(([idRe]) => idRe.test(id))
  if (!rule) return ""
  const sentences = source.split(/(?<=[.!?\n])\s+/).map((s) => s.trim()).filter(Boolean)
  const hit = sentences.find((s) => rule[1].test(s))
  if (!hit) return ""
  const parts = hit.split(/,\s*/)
  const part = parts.find((p) => rule[1].test(p)) ?? hit
  return part.replace(/[.!?]+$/, "").slice(0, 160)
}

export function analyzeTextLocally(text: string): RiskFinding[] {
  return legacyAnalyze(text).map((f) => ({ ...f, quote: realQuote(f.id, text) }))
}

function legacyAnalyze(text: string): RiskFinding[] {
  const lower = text.toLowerCase()
  const out: RiskFinding[] = []

  if (lower.includes("предоплат") || lower.includes("брон") || lower.includes("на карту")) {
    out.push({
      id: "rule-prepay",
      title: "Упоминается предоплата или бронь",
      quote: "Обнаружен триггер предоплаты в тексте",
      severity: "risk",
      tip: "Не переводите деньги до личного осмотра квартиры и сверки документов.",
    })
  }
  if (lower.includes("срочн") || lower.includes("много желающих")) {
    out.push({
      id: "rule-rush",
      title: "Искусственная срочность",
      quote: "В объявлении торопят с решением",
      severity: "warning",
      tip: "Не подписывайте договор в спешке и не пропускайте проверку ЕГРН.",
    })
  }
  if (lower.includes("комисс")) {
    out.push({
      id: "rule-comm",
      title: "Есть комиссия посредника",
      quote: "В тексте указана комиссия",
      severity: "warning",
      tip: "Уточните точную сумму в рублях до выезда на просмотр.",
    })
  }
  if (lower.includes("собственник") && !lower.includes("предоплат")) {
    out.push({
      id: "rule-owner",
      title: "Заявлен собственник",
      quote: "Указана сдача от собственника",
      severity: "ok",
      tip: "Попросите показать оригинал паспорта и выписку ЕГРН на встрече.",
    })
  }

  if (out.length === 0) {
    out.push({
      id: "rule-base",
      title: "Явных красных флагов в тексте нет",
      quote: "Локальная проверка по ключевым правилам завершена",
      severity: "ok",
      tip: "Перейдите к осмотру на месте, чтобы проверить документы и состояние квартиры.",
    })
  }
  return out
}

export const activeDeal = signal<DealDraft>({ ...DEMO_DEALS[2] }).stored("pes.activeDeal")
export const savedDeals = signal<DealDraft[]>([...DEMO_DEALS]).stored("pes.savedDeals")
export const checklist = signal<ChecklistItem[]>(defaultChecklist()).stored("pes.checklist")
// сохранённый ранее чек-лист дополняем новыми пунктами
{
  const have = checklist.peek()
  const missing = defaultChecklist().filter((d) => !have.some((h) => h.id === d.id))
  if (missing.length > 0) checklist.value = [...have, ...missing]
}

/** Заметки осмотра по id пункта чеклиста (текст или надиктованное). */
export const inspectionNotes = signal<Record<string, string>>({}).stored("pes.notes")

export interface ExtraCost {
  id: string
  title: string
  amount: number
}

/** Дополнительные расходы, выявленные при осмотре (ремонт, замена, доплаты). */
export const extraCosts = signal<ExtraCost[]>([]).stored("pes.extraCosts")

export function addExtraCost(title: string, amount: number): boolean {
  const t = title.trim()
  if (!t || !Number.isFinite(amount) || amount <= 0) return false
  extraCosts.value = [...extraCosts.peek(), { id: `x-${Date.now()}-${extraCosts.peek().length}`, title: t.slice(0, 80), amount }]
  return true
}

export function removeExtraCost(id: string) {
  extraCosts.value = extraCosts.peek().filter((x) => x.id !== id)
}

export function extraCostsTotal(): number {
  return extraCosts.value.reduce((s, x) => s + x.amount, 0)
}

/** Фото дефектов — только в памяти на время осмотра (приватные снимки не сохраняются). */
export const defectPhotos = signal<Record<string, File[]>>({})
/** Результат ИИ-анализа каждого фото: "" — ещё анализируется. */
export const defectAnalysis = signal<Record<string, string[]>>({})

export async function addDefectPhoto(item: ChecklistItem, photo: File) {
  const id = item.id
  const idx = (defectPhotos.peek()[id] ?? []).length
  defectPhotos.value = { ...defectPhotos.peek(), [id]: [...(defectPhotos.peek()[id] ?? []), photo] }
  const setResult = (text: string) => {
    const arr = [...(defectAnalysis.peek()[id] ?? [])]
    arr[idx] = text
    defectAnalysis.value = { ...defectAnalysis.peek(), [id]: arr }
  }
  setResult("")
  try {
    // фото ждут своей очереди, а не отбрасываются
    while (aiCooldownLeft() > 0) await new Promise<void>((r) => setTimeout(r, 500))
    const small = await shrinkPhoto(photo)
    const res = await withAiCooldown(() => analyzeDefectPhoto(small, `${item.category}: ${item.title}`))
    setResult(res ?? "Не удалось проанализировать фото — опишите дефект в заметке.")
  } catch (e) {
    const f = e as { offline?: boolean; ai?: string; message?: string }
    const why = f?.offline
      ? "нет соединения"
      : f?.ai === "busy"
        ? "слишком частые запросы"
        : f?.ai === "limit"
          ? "дневной лимит ИИ"
          : f?.ai === "credits" || f?.ai === "budget"
            ? "закончились кредиты ИИ"
            : f?.message || "ошибка"
    setResult(`Не удалось проанализировать фото (${why}) — опишите дефект в заметке.`)
  }
}

/** Уменьшает фото до 1568 px по длинной стороне и кодирует в JPEG; при сбое — исходник. */
async function shrinkPhoto(photo: File): Promise<File> {
  try {
    const probe = new Canvas(1, 1)
    const bmp = await probe.loadImage(photo)
    const long = Math.max(bmp.width, bmp.height)
    const k = Math.min(1, 1568 / long)
    const w = Math.max(1, Math.round(bmp.width * k))
    const h = Math.max(1, Math.round(bmp.height * k))
    const c = new Canvas(w, h, { pixelRatio: 1 })
    c.fillStyle = "#FFFFFF"
    c.fillRect(0, 0, w, h)
    c.drawImage(bmp, 0, 0, w, h)
    return await c.toFile("defect.jpg", "image/jpeg")
  } catch {
    return photo
  }
}

export function removeDefectPhoto(id: string, idx: number) {
  defectPhotos.value = {
    ...defectPhotos.peek(),
    [id]: (defectPhotos.peek()[id] ?? []).filter((_, i) => i !== idx),
  }
  defectAnalysis.value = {
    ...defectAnalysis.peek(),
    [id]: (defectAnalysis.peek()[id] ?? []).filter((_, i) => i !== idx),
  }
}

/** Аргументы для торга по данным сделки, осмотру, заметкам и анализу фото. */
export type BargainMode = "none" | "bargain" | "soft"

/** none — высокий риск (торг не советуем); bargain — есть объективные причины; soft — встречная выгода собственнику. */
export function bargainMode(): BargainMode {
  const d = activeDeal.value
  if (d.findings.some((f) => f.severity === "risk")) return "none"
  const reasons =
    d.commission > 0 ||
    extraCosts.value.length > 0 ||
    checklist.value.some((i) => i.status === "problem") ||
    d.findings.some((f) => f.severity === "warning") ||
    (d.monthlyRent > 0 && d.deposit >= d.monthlyRent * 1.5)
  return reasons ? "bargain" : "soft"
}

export function bargainTitle(): string {
  const m = bargainMode()
  return m === "none" ? "Рекомендации по безопасности" : m === "soft" ? "Мягкий торг" : "Аргументы для торга"
}

export function bargainArguments(): string[] {
  const d = activeDeal.value
  const mode = bargainMode()
  if (mode === "none") {
    return [
      "Не торгуйтесь и не вносите деньги: в объявлении есть признаки риска.",
      "Не переводите предоплату до личного осмотра квартиры и подписания договора.",
      "Потребуйте паспорт владельца и свежую выписку из ЕГРН, сверьте ФИО.",
      "Если собственник отказывается от показа или документов — откажитесь от сделки.",
    ]
  }
  if (mode === "soft") {
    return [
      "Претензий нет — не ищите недостатки. Предложите собственнику встречную выгоду.",
      "Скидка за долгосрочный договор (от года).",
      "Оплата нескольких месяцев вперёд — в обмен на скидку и только по договору.",
      "Аккуратное заселение: без животных и курения.",
    ]
  }
  const out: string[] = []
  if (d.commission > 0) {
    out.push(
      `Комиссия ${formatRub(d.commission)} увеличивает старт до ${formatRub(getMoveInTotal(d))}: попросите снизить её или разбить платёж на части.`,
    )
  }
  if (extraCosts.value.length > 0) {
    const list = extraCosts.value.map((x) => `${x.title} — ${formatRub(x.amount)}`).join("; ")
    out.push(
      `Доп. расходы, выявленные при осмотре: ${list}. Итого ${formatRub(extraCostsTotal())} — попросите компенсацию или скидку на эту сумму.`,
    )
  }
  for (const item of checklist.value) {
    if (item.status !== "problem") continue
    const note = (inspectionNotes.value[item.id] ?? "").trim()
    const seen = (defectAnalysis.value[item.id] ?? []).filter((t) => t && !t.startsWith("Не удалось"))
    let line = `${item.title}: найдена проблема.`
    if (note) line += ` Заметка: ${note}.`
    if (seen.length > 0) line += ` По фото: ${seen[0]}`
    line += " Попросите исправить до заезда или снизить аренду; внесите в акт."
    out.push(line)
  }
  for (const f of d.findings) {
    if (f.severity === "ok") continue
    out.push(`${f.title}. ${f.tip}`)
  }
  if (d.monthlyRent > 0 && d.deposit >= d.monthlyRent * 1.5) {
    out.push(`Залог ${formatRub(d.deposit)} выше обычного: договоритесь о сроке и условиях возврата, либо о меньшей сумме.`)
  }
  if (out.length === 0) {
    out.push("Серьёзных претензий нет: можно попросить небольшую скидку за долгий срок аренды или оплату на несколько месяцев вперёд.")
  }
  return out
}

export function reportText(verdictTitle: string): string {
  const d = activeDeal.value
  const problems = checklist.value.filter((i) => i.status === "problem").map((i) => i.title)
  const args = bargainArguments().map((a, i) => `${i + 1}. ${a}`).join("\n")
  return `Пёс-контроль: ${d.title}\nВердикт: ${verdictTitle}\nАренда: ${formatRub(d.monthlyRent)}, залог: ${formatRub(d.deposit)}, комиссия: ${formatRub(d.commission)}\nПри заселении: ${formatRub(getMoveInTotal(d))}\nПроблемы осмотра: ${problems.length ? problems.join("; ") : "нет"}\n\n${bargainTitle()}:\n${args}`
}

export function setNote(id: string, text: string) {
  inspectionNotes.value = { ...inspectionNotes.value, [id]: text }
}

export function deleteDeal(id: string) {
  savedDeals.value = savedDeals.value.filter((d) => d.id !== id)
}

/** Осмотр начат, но не закончен: есть и отмеченные, и ожидающие пункты. */
export function hasUnfinishedInspection(): boolean {
  const done = checklist.value.filter((i) => i.status !== "pending").length
  return done > 0 && done < checklist.value.length
}

export const chatMessages = signal<ChatEntry[]>([
  {
    id: "m1",
    role: "dog",
    text: "Привет! Я Пёс-защитник. Помогу проверить объявление, посчитать реальный бюджет первого месяца и подготовиться к осмотру.",
  },
])

export function loadDemoDeal(deal: DealDraft) {
  activeDeal.value = { ...deal }
  defectPhotos.value = {}
  defectAnalysis.value = {}
  inspectionNotes.value = { ...(deal.notes ?? {}) }
  checklist.value = deal.checklist ? deal.checklist.map((i) => ({ ...i })) : defaultChecklist()
}

export function setChecklistStatus(id: string, status: ChecklistStatus) {
  checklist.value = checklist.value.map((item) => (item.id === id ? { ...item, status } : item))
}

export function getMoveInTotal(deal: DealDraft): number {
  return deal.monthlyRent + deal.deposit + deal.commission
}

export function saveActiveDealToHistory() {
  const cur = activeDeal.value
  const problems = checklist.value.filter((c) => c.status === "problem").length
  const hasRisk = cur.findings.some((f) => f.severity === "risk")
  const updated: DealDraft = {
    ...cur,
    verdict: hasRisk ? "high_risk" : problems > 0 || cur.commission > 0 ? "discount" : "safe",
    updatedAt: Date.now(),
    checklist: checklist.value.map((i) => ({ ...i })),
    notes: { ...inspectionNotes.value },
  }
  activeDeal.value = updated
  const rest = savedDeals.value.filter((d) => d.id !== updated.id)
  savedDeals.value = [updated, ...rest]
}

export const chatBusy = signal(false)
function dealContext(): string {
  const d = activeDeal.value
  const flags = d.findings.map((f) => `- ${f.title} (${f.severity})`).join("\n")
  const verdict = d.verdict === "high_risk" ? "высокий риск" : d.verdict === "discount" ? "можно брать со скидкой" : "можно брать"
  const problems = checklist.value.filter((i) => i.status === "problem").map((i) => i.title)
  const extra = extraCostsTotal()
  const analyzed = d.findings.length > 0
  return `${d.title}, ${d.address}\nАренда ${formatRub(d.monthlyRent)}/мес, залог ${formatRub(d.deposit)}, комиссия ${formatRub(d.commission)}, при заселении ${formatRub(getMoveInTotal(d))}.\n${analyzed ? `Вердикт: ${verdict}.` : "Объявление ещё не разобрано."}\nТекст объявления: ${d.rawText.slice(0, 700) || "—"}\nНайденные факторы:\n${flags || "—"}\nПроблемы осмотра: ${problems.join(", ") || "нет"}\nДоп. расходы при осмотре: ${formatRub(extra)}`
}

export async function askDog(question: string) {
  const q = question.trim()
  if (!q || chatBusy.peek()) return
  if (aiCooldownLeft() > 0) {
    toast(`Подождите ${aiCooldownLeft()} с перед следующим вопросом`)
    return
  }
  const history = chatMessages.peek().map((m) => ({
    role: m.role === "dog" ? ("assistant" as const) : ("user" as const),
    text: m.text,
  }))
  chatMessages.value = [...chatMessages.value, { id: `u-${Date.now()}`, role: "user", text: q }]
  chatBusy.value = true
  let reply: string
  try {
    reply = (await withAiCooldown(() => askDogServer(dealContext(), history, q))) ?? localDogReply(q)
  } catch {
    reply = localDogReply(q)
  }
  chatMessages.value = [...chatMessages.value, { id: `d-${Date.now()}`, role: "dog", text: reply }]
  chatBusy.value = false
}

function localDogReply(q: string): string {
  const deal = activeDeal.value
  const total = getMoveInTotal(deal)
  const lower = q.toLowerCase()

  let reply =
    "Не уверен, что понял вопрос, а ИИ сейчас недоступен. Я могу ответить про торг, договор, предоплату и расходы по этой квартире."
  if (lower.includes("торг") || lower.includes("скид")) {
    reply = `Хорошие аргументы для торга: высокая сумма при заселении (${formatRub(total)}), комиссия ${formatRub(deal.commission)} и мелкие дефекты, найденные при осмотре. Зафиксируйте их в акте и предложите снизить первый месяц.`
  } else if (lower.includes("договор") || lower.includes("документ")) {
    reply =
      "В договоре обязательно проверьте: ФИО по паспорту и свежей выписке ЕГРН, срок аренды, точную сумму и условия возврата залога, а также опись имущества и показания счётчиков."
  } else if (lower.includes("предоплат") || lower.includes("риск")) {
    reply =
      "Переводить предоплату «за бронь показа» до личной встречи и проверки документов крайне рискованно. Настоящий собственник показывает квартиру бесплатно."
  }
  return reply
}
