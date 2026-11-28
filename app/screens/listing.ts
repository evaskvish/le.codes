import {
  activeDeal,
  analyzeTextLocally,
  aiCooldownLeft,
  analyzeListingRemote,
  extractListingTextRemote,
  withAiCooldown,
  getMoveInTotal,
} from "../state"
import {
  COLORS,
  badgePill,
  cardBox,
  formatRub,
  mascotBanner,
  primaryButton,
  secondaryButton,
} from "../theme"
import { stepHeader } from "./header"
import { analysisScreen } from "./analysis"

function numOf(v: string | undefined): number {
  const n = parseInt((v ?? "").replace(/[^\d]/g, ""), 10)
  return Number.isFinite(n) ? Math.max(0, n) : 0
}

function numberField(
  label: string,
  initial: () => string,
  onValue: (n: number) => void,
  name: string,
  syncs?: (() => void)[],
) {
  const input = UIInput({
    placeholder: "0",
    type: "number",
  })
    .style({
      backgroundColor: COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      fontSize: 15,
      fontWeight: 600,
      color: COLORS.text,
      marginTop: 6,
    })
    .named(name)
  input.value = initial()
  input.onChange((val) => {
    const parsed = parseInt(val.replace(/[^\d]/g, ""), 10)
    onValue(Number.isFinite(parsed) ? Math.max(0, parsed) : 0)
  })
  syncs?.push(() => {
    const want = initial()
    if (numOf(input.value) !== numOf(want)) input.value = want
  })
  return UIColumn(
    UIText(label).style({ color: COLORS.textMuted, fontSize: 12, fontWeight: 600 }),
    input,
  ).style({ flex: 1 })
}

const aiRun = action((text: string) => analyzeListingRemote(text))

export function buildListingBody(embeddedInTab: boolean) {
  const deal = activeDeal.value
  const syncs: (() => void)[] = []
  const ocrBusy = signal(false)
  const ocrHint = signal("")

  const titleInput = UIInput({
    placeholder: "Например: 1-к у м. Сокол",
  })
    .style({
      backgroundColor: COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 12,
      paddingVertical: 11,
      paddingHorizontal: 12,
      fontSize: 15,
      color: COLORS.text,
      marginTop: 6,
    })
    .named(embeddedInTab ? "tab-listing-title" : "listing-title")
  titleInput.value = deal.title
  titleInput.onChange((v) => {
    activeDeal.value = { ...activeDeal.value, title: v }
  })

  const textArea = UITextArea({
    placeholder: "Вставьте текст объявления (цена, условия залога, комиссии, требования к показу)...",
  })
    .style({
      backgroundColor: COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 12,
      padding: 12,
      fontSize: 14,
      color: COLORS.text,
      minHeight: 96,
      marginTop: 0,
    })
    .named(embeddedInTab ? "tab-listing-text" : "listing-text")
  textArea.value = deal.rawText
  textArea.onChange((v) => {
    activeDeal.value = { ...activeDeal.value, rawText: v }
  })

  const commissionMode = signal<"rub" | "percent">(deal.commissionMode ?? "rub")
  const commissionInput = UIInput({ placeholder: "0", type: "number" })
    .style({
      backgroundColor: COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      fontSize: 15,
      fontWeight: 600,
      color: COLORS.text,
      marginTop: 6,
    })
    .named(embeddedInTab ? "tab-listing-commission" : "listing-commission")
  commissionInput.value = String(
    deal.commissionMode === "percent" ? (deal.commissionValue ?? 0) : deal.commission,
  )
  const applyCommission = (mode: "rub" | "percent", value: number) => {
    const d = activeDeal.value
    const v = mode === "percent" ? Math.min(100, value) : value
    activeDeal.value = {
      ...d,
      commissionMode: mode,
      commissionValue: v,
      commission: mode === "percent" ? Math.round((d.monthlyRent * v) / 100) : v,
    }
  }
  commissionInput.onChange((val) => {
    const parsed = parseInt(val.replace(/[^\d]/g, ""), 10)
    applyCommission(commissionMode.peek(), Number.isFinite(parsed) ? parsed : 0)
  })
  const modeButton = (label: string, mode: "rub" | "percent", name: string) =>
    UIButton(
      UIText(label).style({
        fontSize: 14,
        fontWeight: 700,
        color: COLORS.textMuted,
        $selected: { color: COLORS.white },
      }),
    )
      .style({
        flex: 1,
        height: 34,
        borderRadius: 10,
        backgroundColor: COLORS.surfaceAlt,
        borderWidth: 1,
        borderColor: COLORS.border,
        alignItems: "center",
        justifyContent: "center",
        $selected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
        $pressed: { opacity: 0.85 },
      })
      .class({ selected: () => commissionMode.value === mode })
      .named(`${embeddedInTab ? "tab-" : ""}commission-${mode}`)
      .onClick(() => {
        if (commissionMode.peek() === mode) return
        const d = activeDeal.peek()
        const next =
          mode === "percent"
            ? d.monthlyRent > 0
              ? Math.min(100, Math.round((d.commission / d.monthlyRent) * 100))
              : 0
            : d.commission
        commissionMode.value = mode
        commissionInput.value = String(next)
        applyCommission(mode, next)
      })

  // поля следуют за activeDeal (демо-кейс, история, вторая форма)
  effect(() => {
    const d = activeDeal.value
    if ((titleInput.value ?? "") !== d.title) titleInput.value = d.title
    if ((textArea.value ?? "") !== d.rawText) textArea.value = d.rawText
    const mode = d.commissionMode ?? "rub"
    if (commissionMode.peek() !== mode) commissionMode.value = mode
    const shown = mode === "percent" ? (d.commissionValue ?? 0) : d.commission
    if (numOf(commissionInput.value) !== shown) commissionInput.value = String(shown)
    syncs.forEach((s) => s())
  })

  const analyzeBtn = primaryButton(
    "Разобрать объявление",
    embeddedInTab ? "tab-listing-next" : "listing-next",
    assetIcon("lucide:sparkles"),
  )
    .style({ marginTop: 16, opacity: () => (aiRun.busy.value ? 0.5 : 1) })
    .onClick(async () => {
      const cur = activeDeal.value
      let findings = analyzeTextLocally(cur.rawText)
      if (cur.rawText.trim()) {
        if (aiCooldownLeft() > 0) {
          toast(`Подождите ${aiCooldownLeft()} с перед следующим запросом к ИИ`)
          return
        }
        const aiFindings = await withAiCooldown(() => aiRun(cur.rawText))
        if (aiFindings && aiFindings.length > 0) findings = aiFindings
        else {
          const f = aiRun.error.peek()
          const why = f?.offline
            ? "нет соединения"
            : f?.ai === "limit"
              ? "дневной лимит ИИ"
              : f?.ai === "busy"
                ? "слишком частые запросы"
                : f?.ai === "credits" || f?.ai === "budget"
                  ? "закончились кредиты ИИ"
                  : f?.message || "ответ не получен"
          toast(`ИИ не ответил (${why}) — использована локальная проверка`)
        }
      }
      if (findings.filter((f) => f.severity !== "ok").length >= 2) device.vibrate("medium")
      const hasRisk = findings.some((f) => f.severity === "risk")
      const latest = activeDeal.peek()
      if (latest.id !== cur.id) return
      activeDeal.value = {
        ...latest,
        findings,
        verdict: hasRisk ? "high_risk" : latest.commission > 0 ? "discount" : "safe",
      }
      Router.push(analysisScreen)
    })

  return UIColumn(
    mascotBanner(
      "Шаг 1 · Подготовка данных",
      "Вставьте текст объявления или выберите демо-кейс. Я сразу оценю сумму заселения и найду скрытые риски.",
    ),
    cardBox(
      UIRow(
        UIText("Параметры объявления").style({
          color: COLORS.text,
          fontSize: 16,
          fontWeight: 700,
          flex: 1,
        }),
        badgePill("Черновик", "neutral"),
      ).style({ alignItems: "center" }),
      UIText("Название или адрес").style({
        color: COLORS.textMuted,
        fontSize: 12,
        fontWeight: 600,
        marginTop: 14,
      }),
      titleInput,
      UIRow(
        numberField(
          "Аренда / мес",
          () => String(activeDeal.value.monthlyRent),
          (n) => {
            const d = { ...activeDeal.value, monthlyRent: n }
            activeDeal.value =
              d.commissionMode === "percent"
                ? { ...d, commission: Math.round((n * (d.commissionValue ?? 0)) / 100) }
                : d
          },
          embeddedInTab ? "tab-listing-rent" : "listing-rent",
          syncs,
        ),
        numberField(
          "Залог",
          () => String(activeDeal.value.deposit),
          (n) => (activeDeal.value = { ...activeDeal.value, deposit: n }),
          embeddedInTab ? "tab-listing-deposit" : "listing-deposit",
          syncs,
        ),
      ).style({ gap: 10, marginTop: 12 }),
      UIRow(
        UIColumn(
          UIText("Комиссия").style({ color: COLORS.textMuted, fontSize: 12, fontWeight: 600 }),
          UIRow(
            modeButton("₽", "rub", "Комиссия в рублях"),
            modeButton("%", "percent", "Комиссия в процентах"),
          ).style({ gap: 6, marginTop: 6 }),
          commissionInput,
          UIText(() =>
            commissionMode.value === "percent"
              ? `= ${formatRub(activeDeal.value.commission)} от аренды`
              : "",
          ).style({ color: COLORS.textMuted, fontSize: 11, marginTop: 4 }),
        ).style({ flex: 1 }),
        UIColumn(
          UIText("Итого при заезде").style({
            color: COLORS.textMuted,
            fontSize: 12,
            fontWeight: 600,
          }),
          UIBox(
            UIText(() => formatRub(getMoveInTotal(activeDeal.value))).style({
              color: COLORS.primary,
              fontSize: 16,
              fontWeight: 700,
            }),
          ).style({
            backgroundColor: COLORS.accentSoft,
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 12,
            marginTop: 6,
          }),
        ).style({ flex: 1 }),
      ).style({ gap: 10, marginTop: 10 }),
      UIText("Текст объявления").style({
        color: COLORS.textMuted,
        fontSize: 12,
        fontWeight: 600,
        marginTop: 14,
      }),
      (() => {
        const VH = 150
        const THUMB = 40
        const pos = signal(0)
        const box = UIScrollable(textArea).style({ height: VH, showScrollbar: false })
        box.onScroll((p) => {
          const max = box.scrollMax
          pos.value = max > 0 ? Math.min(1, Math.max(0, p / max)) : 0
        })
        const thumb = UIButton(
          UIBox().style({ width: 6, height: THUMB, borderRadius: 3, backgroundColor: COLORS.primary, opacity: 0.8 }),
        )
          .style({
            position: "absolute",
            right: 0,
            width: 26,
            height: THUMB,
            alignItems: "center",
            justifyContent: "center",
            top: () => 3 + pos.value * (VH - THUMB - 6),
          })
          .named(embeddedInTab ? "tab-listing-thumb" : "listing-thumb")
          .onTouchStart((ev) => {
            const from = pos.peek()
            const span = VH - THUMB - 6
            const apply = (y: number) => {
              const r = Math.min(1, Math.max(0, from + (y - ev.clientY) / span))
              pos.value = r
              box.scrollTo(r * box.scrollMax, false)
            }
            ev.track({
              claim: true,
              onMove: (p) => apply(p.clientY),
              onEnd: (p) => apply(p.clientY),
              onCancel: () => {},
            })
          })
        const track = UIBox().style({
          position: "absolute",
          right: 3,
          top: 3,
          bottom: 3,
          width: 5,
          borderRadius: 3,
          backgroundColor: COLORS.border,
        })
        return UIColumn(box, track, thumb).style({ marginTop: 6, height: VH })
      })(),
      UIRow(
        secondaryButton(
          "Из буфера",
          embeddedInTab ? "tab-paste" : "listing-paste",
          assetIcon("lucide:clipboard-paste"),
        )
          .style({ flex: 1 })
          .onClick(async () => {
            try {
              const clip = await clipboard.read()
              if (clip && clip.trim()) {
                textArea.value = clip.trim()
                activeDeal.value = { ...activeDeal.value, rawText: clip.trim() }
                toast("Текст вставлен из буфера")
              } else {
                toast("Буфер обмена пуст")
              }
            } catch {
              toast("Не удалось прочитать буфер обмена")
            }
          }),
        secondaryButton(
          "Скриншот",
          embeddedInTab ? "tab-pick" : "listing-pick",
          assetIcon("lucide:image-plus"),
        )
          .style({ flex: 1 })
          .style({ opacity: () => (ocrBusy.value ? 0.5 : 1) })
          .onClick(async () => {
            if (ocrBusy.peek()) return
            const f = await openFilePicker({ accept: "image/*" })
            if (!f) return
            if (aiCooldownLeft() > 0) {
              toast(`Подождите ${aiCooldownLeft()} с перед следующим запросом к ИИ`)
              return
            }
            ocrBusy.value = true
            ocrHint.value = "Распознаю текст со скриншота…"
            try {
              const text = await withAiCooldown(() => extractListingTextRemote(f))
              if (!text) {
                ocrHint.value = ""
                return
              }
              textArea.value = text
              activeDeal.value = { ...activeDeal.value, rawText: text }
              ocrHint.value = "Текст распознан ИИ. Проверьте и исправьте его перед разбором — анализ пойдёт по этому тексту."
            } catch (e) {
              ocrHint.value = ""
              toast(e.message || "Не удалось распознать скриншот")
            } finally {
              ocrBusy.value = false
            }
          }),
      ).style({ gap: 10, marginTop: 12 }),
      UIText(() => ocrHint.value).style({
        color: COLORS.primary,
        fontSize: 12,
        lineHeight: 17,
        marginTop: 8,
        display: () => (ocrHint.value ? "flex" : "none"),
      }),
    ).style({ marginTop: 14 }),
    analyzeBtn,
  )
}

export const listingScreen = UIScreen(
  UIScrollable(
    UIColumn(
      stepHeader({
        name: "listing",
        step: 1,
        title: "Добавление объявления",
      }),
      UIColumn(buildListingBody(false)).style({ marginTop: 14 }),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("listing")

export const checkTabScreen = UIScreen(
  UIScrollable(
    UIColumn(
      UIText("Новая проверка").style({
        color: COLORS.text,
        fontSize: 24,
        fontWeight: 700,
      }),
      UIText("Шаг 1 из 4 · данные объявления").style({
        color: COLORS.textMuted,
        fontSize: 13,
        marginTop: 4,
      }),
      UIColumn(buildListingBody(true)).style({ marginTop: 14 }),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("check-tab")
