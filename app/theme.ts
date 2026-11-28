// Тема, цвета, иконки и переиспользуемые UI-примитивы «Пёс-контроль»

export const APP_FONT = font("inter", { weights: [400, 500, 600, 700] })

export const COLORS = {
  primary: "#245B48",
  primaryDark: "#1A4435",
  accentSoft: "#E7EFE9",
  accentBorder: "#C5D8CC",
  bg: "#F6F7F2",
  surface: "#FFFFFF",
  surfaceAlt: "#EFF4F0",
  border: "#DFE8E2",
  text: "#192923",
  textMuted: "#5B6D65",
  textSubtle: "#85968F",
  warning: "#D99A36",
  warningSoft: "#FDF3E2",
  risk: "#C74C4C",
  riskSoft: "#FDECEC",
  white: "#FFFFFF",
} as const

export function initAppTheme() {
  theme({
    bg: COLORS.bg,
    surface: COLORS.surface,
    border: COLORS.border,
    text: COLORS.text,
    textMuted: COLORS.textMuted,
    accent: COLORS.primary,
    fontFamily: APP_FONT,
    colorScheme: "light",
  })
}

export type Tone = "safe" | "warning" | "risk" | "neutral"

export function toneColors(tone: Tone): { bg: string; fg: string; border: string } {
  if (tone === "safe") return { bg: COLORS.accentSoft, fg: COLORS.primary, border: COLORS.accentBorder }
  if (tone === "warning") return { bg: COLORS.warningSoft, fg: "#9A6512", border: "#F2D7A7" }
  if (tone === "risk") return { bg: COLORS.riskSoft, fg: COLORS.risk, border: "#F4C2C2" }
  return { bg: COLORS.surfaceAlt, fg: COLORS.textMuted, border: COLORS.border }
}

function createMascotCanvas(): Canvas {
  const c = new Canvas(64, 64, { pixelRatio: 2 })
  c.fillStyle = COLORS.primary
  c.beginPath()
  c.roundRect(0, 0, 64, 64, 18)
  c.fill()

  // Острые уши пса-защитника
  c.fillStyle = COLORS.bg
  c.beginPath()
  c.moveTo(18, 25)
  c.lineTo(20, 11)
  c.lineTo(29, 20)
  c.closePath()
  c.fill()

  c.beginPath()
  c.moveTo(46, 25)
  c.lineTo(44, 11)
  c.lineTo(35, 20)
  c.closePath()
  c.fill()

  // Голова и морда
  c.fillStyle = COLORS.bg
  c.beginPath()
  c.ellipse(32, 34, 17, 16, 0, 0, Math.PI * 2)
  c.fill()

  // Фирменное пятно вокруг правого глаза (как у бультерьера)
  c.fillStyle = COLORS.accentBorder
  c.beginPath()
  c.ellipse(38, 30, 6.5, 5.5, -0.2, 0, Math.PI * 2)
  c.fill()

  // Глаза
  c.fillStyle = COLORS.text
  c.beginPath()
  c.arc(25.5, 30, 2.3, 0, Math.PI * 2)
  c.arc(38.5, 30, 2.3, 0, Math.PI * 2)
  c.fill()

  // Нос
  c.fillStyle = COLORS.primaryDark
  c.beginPath()
  c.ellipse(32, 38, 5, 3.6, 0, 0, Math.PI * 2)
  c.fill()

  // Улыбка
  c.strokeStyle = COLORS.primaryDark
  c.lineWidth = 2
  c.lineCap = "round"
  c.beginPath()
  c.moveTo(28, 43.5)
  c.quadraticCurveTo(32, 46.5, 36, 43.5)
  c.stroke()

  // Золотистый ошейник
  c.fillStyle = COLORS.warning
  c.beginPath()
  c.roundRect(21, 49, 22, 4.5, 2.2)
  c.fill()

  return c
}

const MASCOT_CANVAS = createMascotCanvas()

/** Бейдж маскота «Пёс-защитник». */
export function mascotAvatar(size = 44) {
  return UIImage(MASCOT_CANVAS).style({
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.28),
    flexShrink: 0,
  })
}

/** Собственное форматирование сумм в рублях (на Android нет Intl). */
export function formatRub(amount: number): string {
  const rounded = Math.round(amount)
  const sign = rounded < 0 ? "-" : ""
  const digits = Math.abs(rounded).toString()
  let grouped = ""
  for (let i = 0; i < digits.length; i++) {
    const fromEnd = digits.length - i
    if (i > 0 && fromEnd % 3 === 0) grouped += " "
    grouped += digits[i]
  }
  return `${sign}${grouped} ₽`
}

export function badgePill(label: string | (() => string), tone: Tone = "safe") {
  const palette = toneColors(tone)
  return UIBox(
    UIText(label).style({
      color: palette.fg,
      fontSize: 12,
      fontWeight: 600,
    }),
  ).style({
    backgroundColor: palette.bg,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignSelf: "flex-start",
  })
}

export function primaryButton(label: string, name?: string, icon?: SvgSource) {
  const content: UINodeChild[] = []
  if (icon) {
    content.push(
      UIImage(icon).style({
        width: 18,
        height: 18,
        tintColor: COLORS.white,
      }),
    )
  }
  content.push(
    UIText(label).style({
      color: COLORS.white,
      fontSize: 15,
      fontWeight: 600,
    }),
  )
  const btn = UIButton(
    UIRow(...content).style({ alignItems: "center", justifyContent: "center", gap: 8 }),
  ).style({
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 12px rgba(36, 91, 72, 0.18)",
    $hovered: { backgroundColor: COLORS.primaryDark },
    $pressed: { opacity: 0.88 },
  })
  return name ? btn.named(name) : btn
}

export function secondaryButton(label: string, name?: string, icon?: SvgSource) {
  const content: UINodeChild[] = []
  if (icon) {
    content.push(
      UIImage(icon).style({
        width: 17,
        height: 17,
        tintColor: COLORS.primary,
      }),
    )
  }
  content.push(
    UIText(label).style({
      color: COLORS.primary,
      fontSize: 14,
      fontWeight: 600,
    }),
  )
  const btn = UIButton(
    UIRow(...content).style({ alignItems: "center", justifyContent: "center", gap: 7 }),
  ).style({
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    $pressed: { opacity: 0.82 },
  })
  return name ? btn.named(name) : btn
}

export function mascotBanner(title: string, hint: string | (() => string)) {
  return UIRow(
    mascotAvatar(44),
    UIColumn(
      UIText(title).style({
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: 700,
      }),
      UIText(hint).style({
        color: COLORS.text,
        fontSize: 13,
        lineHeight: 18,
        marginTop: 3,
      }),
    ).style({ flex: 1 }),
  ).style({
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: 18,
    padding: 14,
    gap: 12,
    alignItems: "center",
  })
}

export function cardBox(...children: UINodeChild[]) {
  return UIColumn(...children).style({
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    boxShadow: "0 2px 10px rgba(25, 41, 35, 0.05)",
  })
}
