import {
  addExtraCost,
  extraCosts,
  extraCostsTotal,
  removeExtraCost,
  addDefectPhoto,
  checklist,
  defectAnalysis,
  defectPhotos,
  inspectionNotes,
  removeDefectPhoto,
  setChecklistStatus,
  setNote,
} from "../state"
import {
  COLORS,
  badgePill,
  cardBox,
  formatRub,
  secondaryButton,
  mascotBanner,
  primaryButton,
  toneColors,
} from "../theme"
import type { ChecklistItem, ChecklistStatus } from "../types"
import { stepHeader } from "./header"
import { reportScreen } from "./report"

function statusPillButton(
  itemId: string,
  target: ChecklistStatus,
  label: string,
  activeTone: "safe" | "risk" | "neutral",
  current: ChecklistStatus,
) {
  const isSelected = current === target
  const palette = toneColors(activeTone)
  return UIButton(
    UIText(label).style({
      color: isSelected ? palette.fg : COLORS.textMuted,
      fontSize: 13,
      fontWeight: isSelected ? 700 : 500,
    }),
  )
    .style({
      flex: 1,
      backgroundColor: isSelected ? palette.bg : COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: isSelected ? palette.border : COLORS.border,
      borderRadius: 10,
      paddingVertical: 9,
      alignItems: "center",
      justifyContent: "center",
      $pressed: { opacity: 0.8 },
    })
    .named(`chk-${itemId}-${target}`)
    .onClick(() => setChecklistStatus(itemId, target))
}

function noteField(item: ChecklistItem) {
  const input = UIInput()
    .style({
      flexGrow: 1,
      height: 44,
      px: 12,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceAlt,
      borderWidth: 1,
      borderColor: COLORS.border,
      fontSize: 14,
      color: COLORS.text,
      placeholder: "Заметка (текст или голос)",
      $focused: { borderColor: COLORS.primary },
    })
    .named(`note-${item.id}`)
  input.value = inspectionNotes.peek()[item.id] ?? ""
  input.onChange((v) => setNote(item.id, v))

  const mic = UIButton(
    UIImage(assetIcon("lucide:mic")).style({ width: 20, height: 20, tintColor: COLORS.primary }),
  )
    .style({
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: COLORS.accentSoft,
      alignItems: "center",
      justifyContent: "center",
      display: SpeechRecognizer.supported ? "flex" : "none",
      $pressed: { opacity: 0.8 },
    })
    .named(`mic-${item.id}`)

  let speech: SpeechRecognizer | null = null
  let base = ""
  mic.onClick(async () => {
    if (!speech) {
      speech = new SpeechRecognizer()
      speech.addEventListener("result", (r) => {
        const text = base ? `${base} ${r.transcript}` : r.transcript
        input.value = text
        setNote(item.id, text)
      })
      speech.addEventListener("end", () => mic.style({ opacity: 1 }))
      speech.addEventListener("error", (code, message) => {
        mic.style({ opacity: 1 })
        if (code !== "noSpeech" && code !== "aborted") toast(code === "denied" ? "Нет доступа к микрофону" : message)
      })
    }
    if (speech.listening) {
      speech.stop()
      return
    }
    base = (input.value ?? "").trim()
    mic.style({ opacity: 0.5 })
    try {
      await speech.start({ language: "ru-RU" })
    } catch {
      mic.style({ opacity: 1 })
    }
  })

  return UIRow(input, mic).style({ gap: 8, alignItems: "center", marginTop: 10 })
}

let cameraTarget: ChecklistItem | null = null
const camera = CameraView.supported ? CameraView() : null
if (camera) {
  camera.widgets(
    UIWidget(
      UIButton(UIText("Закрыть").style({ color: COLORS.white, fontSize: 14, fontWeight: 600 }))
        .style({ backgroundColor: "#00000080", px: 14, py: 10, borderRadius: 20 })
        .named("camera-close")
        .onClick(() => Router.pop()),
    ).style({ top: "safe-top", left: 16 }),
    UIWidget(
      UIButton(UIText("Снять").style({ color: COLORS.white, fontSize: 15, fontWeight: 700 }))
        .style({ backgroundColor: "#00000080", px: 28, py: 16, borderRadius: 32 })
        .named("camera-shoot")
        .onClick(async () => {
          try {
            const photo = await camera.takePhoto()
            Router.pop()
            if (cameraTarget) addDefectPhoto(cameraTarget, photo)
          } catch (e) {
            toast(e.message)
          }
        }),
    ).style({ bottom: "safe-bottom", left: 0, right: 0, alignItems: "center" }),
  )
}

function photoSmallButton(label: string, icon: SvgSource, name: string) {
  return UIButton(
    UIImage(icon).style({ width: 16, height: 16, tintColor: COLORS.primary }),
    UIText(label).style({ color: COLORS.primary, fontSize: 13, fontWeight: 600 }),
  )
    .style({
      flex: 1,
      height: 40,
      gap: 6,
      borderRadius: 12,
      backgroundColor: COLORS.accentSoft,
      borderWidth: 1,
      borderColor: COLORS.accentBorder,
      $pressed: { opacity: 0.8 },
    })
    .named(name)
}

function photoSection(item: ChecklistItem) {
  const shoot = photoSmallButton("Снять дефект", assetIcon("lucide:camera"), `shoot-${item.id}`).onClick(
    async () => {
      if (!camera) return
      cameraTarget = item
      try {
        await Router.push(camera)
      } catch (e) {
        toast(e.message)
      }
    },
  )
  if (!camera) shoot.style({ display: "none" })
  const pick = photoSmallButton("Из галереи", assetIcon("lucide:image-plus"), `pick-${item.id}`).onClick(
    async () => {
      const f = await openFilePicker({ accept: "image/*" })
      if (f) addDefectPhoto(item, f)
    },
  )
  const list = UIColumn(() => {
    const photos = defectPhotos.value[item.id] ?? []
    const results = defectAnalysis.value[item.id] ?? []
    return photos.map((p, i) =>
      UIRow(
        UIImage(p).style({ width: 64, height: 64, borderRadius: 10, objectFit: "cover" }),
        UIText(results[i] ? results[i] : "Пёс разглядывает фото…").style({
          flexGrow: 1,
          flexShrink: 1,
          color: results[i] ? COLORS.text : COLORS.textMuted,
          fontSize: 12,
          lineHeight: 17,
        }),
        UIButton(UIImage(assetIcon("lucide:x")).style({ width: 16, height: 16, tintColor: COLORS.textSubtle }))
          .style({ width: 32, height: 32, alignItems: "center", justifyContent: "center" })
          .named(`photo-del-${item.id}-${i}`)
          .onClick(() => removeDefectPhoto(item.id, i)),
      ).style({ gap: 10, alignItems: "center", marginTop: 8 }),
    )
  })
  return UIColumn(UIRow(shoot, pick).style({ gap: 8, marginTop: 10 }), list)
}

function checklistCard(item: ChecklistItem) {
  return UIColumn(
    UIRow(
      badgePill(item.category, "neutral"),
      UISpacer(),
      item.status === "ok"
        ? badgePill("ОК", "safe")
        : item.status === "problem"
          ? badgePill("Проблема", "risk")
          : item.status === "skip"
            ? badgePill("Пропущено", "neutral")
            : badgePill("Ожидает", "warning"),
    ).style({ alignItems: "center" }),
    UIText(item.title).style({
      color: COLORS.text,
      fontSize: 15,
      fontWeight: 700,
      marginTop: 10,
    }),
    UIText(item.instruction).style({
      color: COLORS.textMuted,
      fontSize: 13,
      lineHeight: 18,
      marginTop: 4,
    }),
    UIRow(
      statusPillButton(item.id, "ok", "ОК", "safe", item.status),
      statusPillButton(item.id, "problem", "Проблема", "risk", item.status),
      statusPillButton(item.id, "skip", "Пропустить", "neutral", item.status),
    ).style({ gap: 8, marginTop: 12 }),
    noteField(item),
    photoSection(item),
  ).style({
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
  })
}

const hasTorch = signal(false)
const torchOn = signal(false)
Torch.available().then((yes) => {
  hasTorch.value = yes
})
Torch.onChange((state) => {
  torchOn.value = state.on
})

const torchButton = UIButton(
  UIImage(assetIcon("lucide:flashlight")).style({ width: 18, height: 18, tintColor: COLORS.primary }),
  UIText(() => (torchOn.value ? "Выключить фонарик" : "Включить фонарик")).style({
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: 600,
  }),
)
  .style({
    height: 44,
    gap: 8,
    borderRadius: 12,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    marginTop: 12,
    display: () => (hasTorch.value ? "flex" : "none"),
    $pressed: { opacity: 0.8 },
  })
  .named("torch-toggle")
  .onClick(async () => {
    try {
      torchOn.value = (await Torch.toggle()).on
    } catch (e) {
      toast(e.message === "busy" ? "Камера занята другим приложением" : "Фонарик недоступен")
    }
  })

const extraFieldStyle = {
  height: 44,
  px: 12,
  borderRadius: 12,
  backgroundColor: COLORS.surfaceAlt,
  borderWidth: 1,
  borderColor: COLORS.border,
  fontSize: 14,
  color: COLORS.text,
  $focused: { borderColor: COLORS.primary },
}
const extraTitle = UIInput()
  .style({ ...extraFieldStyle, flexGrow: 1, placeholder: "Что: например, замена шланга" })
  .named("extra-title")
const extraAmount = UIInput({ type: "number" })
  .style({ ...extraFieldStyle, width: 110, placeholder: "₽" })
  .named("extra-amount")

const extraCostsCard = cardBox(
  UIRow(
    UIText("Доп. расходы").style({ color: COLORS.text, fontSize: 16, fontWeight: 700, flex: 1 }),
    badgePill(() => formatRub(extraCostsTotal()), "warning"),
  ).style({ alignItems: "center" }),
  UIText("Ремонт, замена, доплаты, найденные при осмотре. Войдут в отчёт и аргументы для торга.").style({
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  }),
  UIRow(extraTitle, extraAmount).style({ gap: 8, marginTop: 10 }),
  secondaryButton("Добавить расход", "extra-add", assetIcon("lucide:plus"))
    .style({ marginTop: 10 })
    .onClick(() => {
      const n = parseInt((extraAmount.value ?? "").replace(/[^\d]/g, ""), 10)
      if (addExtraCost(extraTitle.value ?? "", n)) {
        extraTitle.value = ""
        extraAmount.value = ""
      } else {
        toast("Укажите название и сумму больше нуля")
      }
    }),
  UIColumn(() =>
    extraCosts.value.map((x) =>
      UIRow(
        UIText(x.title).style({ color: COLORS.text, fontSize: 13, flexGrow: 1, flexShrink: 1 }),
        UIText(formatRub(x.amount)).style({ color: COLORS.primary, fontSize: 13, fontWeight: 700 }),
        UIButton(UIImage(assetIcon("lucide:x")).style({ width: 16, height: 16, tintColor: COLORS.textSubtle }))
          .style({ width: 32, height: 32, alignItems: "center", justifyContent: "center" })
          .named(`extra-del-${x.id}`)
          .onClick(() => removeExtraCost(x.id)),
      ).style({ gap: 8, alignItems: "center", marginTop: 6 }),
    ),
  ),
).style({ marginTop: 14 })

export const inspectionScreen = UIScreen(
  UIScrollable(
    UIColumn(
      stepHeader({
        name: "inspection",
        step: 3,
        title: "Осмотр квартиры",
      }),
      UIColumn(
        mascotBanner(
          "Полевой режим",
          "Отмечайте пункты одной рукой прямо на просмотре: ОК, Проблема или Пропустить.",
        ),
      ).style({ marginTop: 14 }),
      torchButton,
      UIRow(
        UIText("Чеклист осмотра").style({
          color: COLORS.text,
          fontSize: 16,
          fontWeight: 700,
          flex: 1,
        }),
        badgePill(
          () =>
            `Готово: ${checklist.value.filter((i) => i.status !== "pending").length} / ${checklist.value.length}`,
          "safe",
        ),
      ).style({ alignItems: "center", marginTop: 16 }),
      UIColumn(() => checklist.value.map(checklistCard)),
      extraCostsCard,
      primaryButton(
        "Сформировать итоговый отчёт",
        "inspection-next",
        assetIcon("lucide:file-check"),
      )
        .style({ marginTop: 18 })
        .onClick(() => {
          // введённый, но не добавленный расход не теряем
          const n = parseInt((extraAmount.value ?? "").replace(/[^\d]/g, ""), 10)
          if (addExtraCost(extraTitle.value ?? "", n)) {
            extraTitle.value = ""
            extraAmount.value = ""
          }
          Router.push(reportScreen)
        }),
    ).style({
      paddingHorizontal: 20,
      paddingTop: "comfort-top",
      paddingBottom: "comfort-bottom",
    }),
  ).style({ flex: 1 }),
)
  .style({ backgroundColor: COLORS.bg })
  .named("inspection")
