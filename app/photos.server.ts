const SYSTEM = `Ты — «Пёс-защитник», помощник арендатора. На фото — пункт осмотра съёмной квартиры. Определи видимые дефекты (плесень, протечки, трещины, повреждённая мебель, техника, проводка, износ) и их серьёзность.
Ответь по-русски, 1–3 короткими предложениями без markdown: что видно, насколько серьёзно (мелочь / заметно / серьёзно) и что записать в акт или попросить исправить. Если дефектов не видно — так и скажи. Не выдумывай то, чего на фото нет.`

export async function analyzeDefectPhoto(photo: File, item: string): Promise<string> {
  const reply = await ai.send({
    system: SYSTEM,
    text: `Пункт осмотра: ${item.slice(0, 200)}`,
    images: [photo],
    maxTokens: 300,
  })
  const text = reply.text.trim()
  if (!text) throw new ApiError(502, "ИИ не ответил")
  return text
}
