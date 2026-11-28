const SYSTEM = `Ты — «Пёс-защитник», дружелюбный помощник арендатора жилья в России внутри приложения «Пёс-контроль».
Помогаешь: проверить объявление, понять риски и расходы, подготовиться к осмотру, договору и торгу.
Отвечай по-русски, коротко (2–5 предложений), по делу, без markdown. Если вопрос не про аренду жилья или бессмысленный — вежливо скажи, что не понял, и предложи примеры, с чем можешь помочь. Не утверждай, что кто-то мошенник: риски — это предупреждения. Не обещай юридических гарантий.`

type Finding = {
  id: string
  title: string
  quote: string
  severity: "risk" | "warning" | "ok"
  tip: string
}

const LISTING_SYSTEM = `Ты — «Пёс-защитник», помощник арендатора жилья в России. Разбери текст объявления об аренде и найди в нём признаки риска (предоплата до показа, давление срочностью, аномально низкая цена, комиссии, скрытые платежи, нет документов) и плюсы (собственник, понятные условия).
Верни ТОЛЬКО JSON-массив из 1–6 объектов без пояснений и markdown:
[{"title":"короткий заголовок","quote":"ТОЧНАЯ цитата из текста объявления","severity":"risk"|"warning"|"ok","tip":"совет арендатору в 1–2 предложениях"}]
Цитата должна дословно присутствовать в тексте. Риски — это предупреждения, а не доказательство мошенничества.`

function normText(s: string): string {
  let out = s.toLowerCase().split("ё").join("е")
  for (const ch of ["«", "»", "\u0022", "\u201C", "\u201D", "\u201E", "\u0027"]) out = out.split(ch).join("")
  return out.split(/\s+/).join(" ").trim()
}

function checkedQuote(quote: string, source: string): string {
  const src = normText(source)
  const parts = quote
    .split("…")
    .flatMap((p) => p.split("..."))
    .map(normText)
    .filter((p) => p.length > 0)
  if (parts.length === 0) return ""
  return parts.every((p) => src.includes(p)) ? quote.trim() : ""
}

export async function reviewListing(text: string): Promise<Finding[]> {
  const src = text.trim()
  if (!src) throw new ApiError(400, "Пустой текст объявления")
  const { data } = await ai.send<{
    findings: { title: string; quote: string; severity: "risk" | "warning" | "ok"; tip: string }[]
  }>({
    system: LISTING_SYSTEM.replace("Верни ТОЛЬКО JSON-массив из 1–6 объектов без пояснений и markdown:", "Верни от 1 до 6 пунктов в поле findings:"),
    text: src.slice(0, 4000),
    maxTokens: 3000,
  })
  const out: Finding[] = []
  data.findings.forEach((r, i) => {
    if (typeof r?.title !== "string" || typeof r?.tip !== "string") return
    const sev = r.severity === "risk" || r.severity === "warning" || r.severity === "ok" ? r.severity : "warning"
    out.push({
      id: `ai-${i}`,
      title: r.title.slice(0, 120),
      quote: typeof r.quote === "string" ? checkedQuote(r.quote.slice(0, 240), src) : "",
      severity: sev,
      tip: r.tip.slice(0, 400),
    })
  })
  if (out.length === 0) throw new ApiError(502, "ИИ не нашёл пунктов для отчёта")
  return out
}

export async function askDog(
  context: string,
  history: { role: "user" | "assistant"; text: string }[],
  question: string,
): Promise<string> {
  const q = question.trim()
  if (!q) throw new ApiError(400, "Пустой вопрос")
  const past: AiMessage[] = history
    .filter((m) => m.text.trim())
    .slice(-20)
    .map((m): AiMessage =>
      m.role === "assistant"
        ? { role: "assistant", text: m.text.slice(0, 1500) }
        : { role: "user", text: m.text.slice(0, 1500) },
    )
  const reply = await ai.send({
    system: `${SYSTEM}\n\nТекущая сделка пользователя:\n${context.slice(0, 3000)}`,
    messages: [...past, { role: "user" as const, text: q.slice(0, 1500) }],
    maxTokens: 500,
  })
  const text = reply.text.trim()
  if (!text) throw new ApiError(502, "ИИ не ответил")
  return text
}
