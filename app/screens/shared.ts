import { COLORS, primaryButton, secondaryButton } from "../theme"

export interface PlaceholderScreenOptions {
  name: string
  stepLabel: string
  title: string
  description: string
  mascotHint: string
  nextLabel?: string
  onNext?: () => void
}

/** Общий каркас для экранов основного сценария и разделов. */
export function createSectionScreen(opts: PlaceholderScreenOptions): UIScreen {
  const backBtn = UIButton(
    UIText("← Назад").style({ color: COLORS.primary, fontSize: 15, fontWeight: "600" }),
  )
    .style({ paddingVertical: 8, paddingHorizontal: 4, alignSelf: "flex-start" })
    .named(`${opts.name}-back`)
    .onClick(() => Router.pop())

  const mascotCard = UIColumn(
    UIText("Пёс-защитник").style({ color: COLORS.primary, fontSize: 13, fontWeight: "700" }),
    UIText(opts.mascotHint).style({ color: COLORS.text, fontSize: 14, marginTop: 4 }),
  ).style({
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  })

  const contentCard = UIColumn(
    UIText(opts.stepLabel).style({ color: COLORS.textMuted, fontSize: 13, fontWeight: "600" }),
    UIText(opts.title).style({ color: COLORS.text, fontSize: 22, fontWeight: "700", marginTop: 6 }),
    UIText(opts.description).style({ color: COLORS.textMuted, fontSize: 15, marginTop: 8 }),
    mascotCard,
  ).style({
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    marginTop: 12,
  })

  const children: UINodeChild[] = [backBtn, contentCard]

  if (opts.nextLabel && opts.onNext) {
    children.push(
      primaryButton(opts.nextLabel, `${opts.name}-next`)
        .style({ marginTop: 20 })
        .onClick(opts.onNext),
    )
  }

  children.push(
    secondaryButton("На главную", `${opts.name}-home`)
      .style({ marginTop: 12 })
      .onClick(() => Router.popToRoot()),
  )

  return UIScreen(
    UIColumn(...children).style({
      padding: 20,
      paddingTop: 52,
      flex: 1,
    }),
  )
    .style({ backgroundColor: COLORS.bg })
    .named(opts.name)
}
