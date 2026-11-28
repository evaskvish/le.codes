export async function extractListingText(photo: File): Promise<string> {
  const reply = await ai.send({
    system:
      "Ты распознаёшь текст со скриншота объявления об аренде жилья. Верни ТОЛЬКО дословный текст объявления (цена, условия, описание, контакты можно опустить) без пояснений и markdown. Если текста объявления на изображении нет — верни ровно: НЕТ_ТЕКСТА",
    text: "Распознай текст объявления на скриншоте.",
    images: [photo],
    maxTokens: 1200,
  })
  const text = reply.text.trim()
  if (!text || text.includes("НЕТ_ТЕКСТА")) throw new ApiError(422, "На изображении не найден текст объявления")
  return text.slice(0, 4000)
}
