// The appearance control: one symbol, wired to the desk's own colours, type, theme and language.
(() => {
  const root = document.documentElement
  const roles = { bg: "--bg", surface: "--paper", text: "--ink", muted: "--ink-2", accent: "--act", onAccent: "--on-act", line: "--line" }
  window.APPEARANCE_CONFIG = {
    storageKey: "villa-desk-appearance", roles, modes: { light: {}, dark: {} },
    tokens: [...Object.values(roles), "--line-2", "--hover", "--wait", "--done", "--font", "--r"],
    map: { "--tw-radius": ["--r"], "--tw-ease": ["--ease"] },
    groups: ["colours", "mode", "fonts", "type", "radius", "spacing", "shadow", "motion", "language"],
    fonts: [{ id: "anuphan", label: "Anuphan", stack: 'Anuphan, "Noto Sans Thai", sans-serif' }],
    languages: [{ code: "en", label: "English" }, { code: "th", label: "ไทย" }]
  }
  new MutationObserver(() => document.querySelector(".twb-launcher")?.setAttribute("aria-label", root.lang === "th" ? "ปรับหน้าตา" : "Customize appearance")).observe(root, { attributes: true, attributeFilter: ["lang"] })
  const device = matchMedia("(prefers-color-scheme: dark)")
  let mode, own
  document.addEventListener("appearance:change", ({ detail }) => {
    const next = detail.options["mode.scheme"]
    if (next === mode) return
    if (!mode) own = root.dataset.theme
    mode = next
    const theme = !next ? own : next === "auto" ? (device.matches ? "dark" : "light") : next
    if (theme && theme !== root.dataset.theme) window.VillaDesk?.theme()
  })
  document.addEventListener("appearance:language", ({ detail: { code } }) => { if (code && code !== root.lang) window.VillaDesk?.language(code); window.AppearanceBar?.instance?.setLocale(code) })
})()
