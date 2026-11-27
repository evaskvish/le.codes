// Палитра и базовые стили приложения «Пёс-контроль» («Чистая сделка»)

export const COLORS = {
  primary: "#245B48",
  accent: "#E7EFE9",
  bg: "#F6F7F2",
  surface: "#FFFFFF",
  text: "#192923",
  textMuted: "#5A6B64",
  border: "#D9E3DD",
  warning: "#D99A36",
  risk: "#C74C4C",
  white: "#FFFFFF",
} as const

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

export function primaryButton(label: string, name?: string) {
  const btn = UIButton(
    UIText(label).style({ color: COLORS.white, fontSize: 16, fontWeight: "600" }),
  ).style({
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    $pressed: { opacity: 0.85 },
  })
  return name ? btn.named(name) : btn
}

export function secondaryButton(label: string, name?: string) {
  const btn = UIButton(
    UIText(label).style({ color: COLORS.primary, fontSize: 15, fontWeight: "600" }),
  ).style({
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    $pressed: { opacity: 0.85 },
  })
  return name ? btn.named(name) : btn
}
