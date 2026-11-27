import { createSectionScreen } from "./shared"

export const reportScreen = createSectionScreen({
  name: "report",
  stepLabel: "Шаг 4 из 4 · результат проверки",
  title: "Итоговый отчёт",
  description:
    "Здесь будет вердикт по 3 категориям, сводка осмотра, расчёт расходов, аргументы для торга и отправка отчёта.",
  mascotHint: "Подведу итог по квартире и подскажу аргументы для переговоров.",
})

export const inspectionScreen = createSectionScreen({
  name: "inspection",
  stepLabel: "Шаг 3 из 4 · полевой режим",
  title: "Осмотр квартиры",
  description:
    "Интерактивный чеклист (ОК / Проблема / Пропустить), фото дефектов, фонарик и голосовые заметки.",
  mascotHint: "На месте пройдём по списку: документы, коммуникации и состояние квартиры.",
  nextLabel: "Перейти к отчёту",
  onNext: () => Router.push(reportScreen),
})

export const analysisScreen = createSectionScreen({
  name: "analysis",
  stepLabel: "Шаг 2 из 4 · рентген сделки",
  title: "Анализ объявления",
  description:
    "ИИ-разбор рисков с цитатами, калькулятор стоимости заселения, 2D-диаграмма расходов и вопросы собственнику.",
  mascotHint: "Разберу текст объявления и покажу реальную стоимость первого месяца.",
  nextLabel: "Перейти к осмотру",
  onNext: () => Router.push(inspectionScreen),
})

export const listingScreen = createSectionScreen({
  name: "listing",
  stepLabel: "Шаг 1 из 4 · подготовка данных",
  title: "Добавление объявления",
  description:
    "Ввод цены и текста объявления, вставка из буфера обмена, загрузка скриншотов и съёмка через камеру.",
  mascotHint: "Добавь текст или скриншот объявления — чем больше деталей, тем точнее проверка.",
  nextLabel: "Перейти к анализу",
  onNext: () => Router.push(analysisScreen),
})

export const historyScreen = createSectionScreen({
  name: "history",
  stepLabel: "Сохранённые проверки",
  title: "История квартир",
  description: "Список черновиков и завершённых отчётов из локального хранилища.",
  mascotHint: "Здесь хранятся все проверенные квартиры — можно вернуться к любой.",
})

export const chatScreen = createSectionScreen({
  name: "chat",
  stepLabel: "ИИ-помощник",
  title: "Спросить Пса-защитника",
  description: "Контекстный чат с ИИ по рискам, условиям аренды, осмотру и торгу.",
  mascotHint: "Задай любой вопрос про аренду или конкретную квартиру — разберём вместе.",
})
