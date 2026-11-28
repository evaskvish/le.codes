import { COLORS } from "../theme"

export interface StepHeaderOptions {
  name: string
  step: 1 | 2 | 3 | 4
  title: string
}

/** Единая верхняя шапка для экранов 4-шагового сценария с рабочим возвратом на главную. */
export function stepHeader(opts: StepHeaderOptions) {
  const backBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:chevron-left")).style({
        width: 18,
        height: 18,
        tintColor: COLORS.primary,
      }),
      UIText("Назад").style({ color: COLORS.primary, fontSize: 14, fontWeight: 600 }),
    ).style({ alignItems: "center", gap: 4 }),
  )
    .style({
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 12,
      paddingVertical: 8,
      paddingHorizontal: 12,
      $pressed: { opacity: 0.75 },
    })
    .named(`${opts.name}-back`)
    .onClick(() => Router.pop())

  const homeBtn = UIButton(
    UIRow(
      UIImage(assetIcon("lucide:house")).style({
        width: 16,
        height: 16,
        tintColor: COLORS.primary,
      }),
      UIText("На главную").style({ color: COLORS.primary, fontSize: 13, fontWeight: 600 }),
    ).style({ alignItems: "center", gap: 6 }),
  )
    .style({
      backgroundColor: COLORS.accentSoft,
      borderWidth: 1,
      borderColor: COLORS.accentBorder,
      borderRadius: 12,
      paddingVertical: 8,
      paddingHorizontal: 12,
      $pressed: { opacity: 0.75 },
    })
    .named(`${opts.name}-home`)
    .onClick(() => {
      Router.pop(0)
      UITabs.select("home")
    })

  const dots = [1, 2, 3, 4].map((idx) =>
    UIBox().style({
      flex: 1,
      height: 5,
      borderRadius: 999,
      backgroundColor: idx <= opts.step ? COLORS.primary : COLORS.border,
    }),
  )

  return UIColumn(
    UIRow(backBtn, UISpacer(), homeBtn).style({ alignItems: "center" }),
    UIText(`Шаг ${opts.step} из 4`).style({
      color: COLORS.textMuted,
      fontSize: 12,
      fontWeight: 600,
      marginTop: 14,
    }),
    UIText(opts.title).style({
      color: COLORS.text,
      fontSize: 22,
      fontWeight: 700,
      marginTop: 2,
    }),
    UIRow(...dots).style({ gap: 6, marginTop: 10 }),
  )
}
