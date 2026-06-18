import { useState, useEffect } from "react"
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    // default ambil dari localStorage atau system preference
    const saved = localStorage.getItem("theme")
    if (saved) return saved
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  })
  useEffect(() => {
    const root = window.document.documentElement
    if (theme === "dark") {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
    localStorage.setItem("theme", theme)
  }, [theme])
  const toggleTheme = () => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"))
  }
  return { theme, toggleTheme }
}