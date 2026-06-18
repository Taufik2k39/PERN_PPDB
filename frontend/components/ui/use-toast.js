export const toast = ({ title, description, variant } = {}) => {
  const level = variant === "destructive" ? "error" : "log"
  const text = [title, description].filter(Boolean).join(" - ")

  console[level](text || "Notifikasi")

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("ppdb:toast", {
        detail: { title, description, variant },
      })
    )
  }
}
