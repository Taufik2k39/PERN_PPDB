import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { BarChart3, Building2, GraduationCap, RefreshCw, TrendingUp, X } from "lucide-react"
import ResponsiveNavLink from "@/components/ResponsiveNavLink"
import AcceptanceTrendChart from "@/components/dashboard/AcceptanceTrendChart"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { authApi, getAuthRole, getAuthToken, statsApi } from "@/services/api"

const formatRelativeUpdate = (isoDate) => {
  if (!isoDate) {
    return "Belum diperbarui"
  }

  const updatedAt = new Date(isoDate)
  if (Number.isNaN(updatedAt.getTime())) {
    return "Belum diperbarui"
  }

  const diffMinutes = Math.max(0, Math.round((Date.now() - updatedAt.getTime()) / 60000))
  if (diffMinutes < 1) {
    return "Baru saja"
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} menit lalu`
  }

  const diffHours = Math.round(diffMinutes / 60)
  return `${diffHours} jam lalu`
}

const getBarWidth = (value, maxValue) => {
  if (!maxValue) {
    return "0%"
  }

  return `${Math.max((Number(value || 0) / maxValue) * 100, 10)}%`
}

function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const role = getAuthRole()
  const isAdmin = role === "admin" || role === "administrator"
  const canSearchStudents = isAdmin
  const [username, setUsername] = useState("")
  const [contextText, setContextText] = useState("Memuat profil...")
  const [dashboardStats, setDashboardStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [statsError, setStatsError] = useState("")
  const [searchTerm, setSearchTerm] = useState(
    () => new URLSearchParams(location.search).get("search") || ""
  )

  const schoolMax = useMemo(
    () => Math.max(...(dashboardStats?.registrationsBySchool || []).map((item) => item.registrationCount), 0),
    [dashboardStats]
  )
  const pathwayMax = useMemo(
    () => Math.max(...(dashboardStats?.registrationsByPathway || []).map((item) => item.registrationCount), 0),
    [dashboardStats]
  )
  const scoreMax = useMemo(
    () => Math.max(...(dashboardStats?.averageScores || []).map((item) => item.value), 0),
    [dashboardStats]
  )

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm(new URLSearchParams(location.search).get("search") || "")
    }, 0)

    return () => clearTimeout(timeoutId)
  }, [location.search])

  useEffect(() => {
    const fetchUser = async () => {
      const token = getAuthToken()
      if (!token) {
        setUsername("")
        setContextText("Belum login")
        return
      }
      try {
        const user = await authApi.me()
        setUsername(user?.username || "User")
        setContextText("Login berhasil")
      } catch {
        setUsername("")
        setContextText("Gagal mengambil profil")
      }
    }
    fetchUser()
  }, [])

  useEffect(() => {
    if (!isAdmin) {
      const timeoutId = setTimeout(() => {
        setDashboardStats(null)
        setStatsError("")
        setStatsLoading(false)
      }, 0)

      return () => clearTimeout(timeoutId)
    }

    let active = true

    const fetchStats = async ({ silent = false } = {}) => {
      if (!silent) {
        setStatsLoading(true)
      }

      try {
        const data = await statsApi.getDashboardStats()
        if (!active) {
          return
        }

        setDashboardStats(data)
        setStatsError("")
      } catch {
        if (!active) {
          return
        }

        setStatsError("Gagal memuat statistik real-time")
      } finally {
        if (active && !silent) {
          setStatsLoading(false)
        }
      }
    }

    fetchStats()
    const intervalId = setInterval(() => {
      fetchStats({ silent: true })
    }, 30000)

    return () => {
      active = false
      clearInterval(intervalId)
    }
  }, [isAdmin])

  const handleSearchSubmit = (event) => {
    event.preventDefault()

    if (!canSearchStudents) {
      return
    }

    const params = new URLSearchParams()
    const keyword = searchTerm.trim()
    if (keyword) {
      params.set("search", keyword)
    }
    navigate({
      pathname: "/students",
      search: params.toString() ? `?${params.toString()}` : "",
    })
  }
  const handleClearSearch = () => {
    setSearchTerm("")
    if (!canSearchStudents) {
      return
    }
    navigate("/students")
  }
  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-black/35 bg-white/50 px-4 py-3 shadow-md backdrop-blur md:left-64 md:h-16 md:px-6 md:py-0 dark:border-white/10 dark:bg-slate-900/50">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4 md:h-full">
        <div className="flex min-w-0 items-center gap-3">
          <div className="truncate text-base font-semibold text-white md:text-lg">
            {username ? `Halo, ${username}` : "Halo"}
          </div>
          <Separator orientation="vertical" className="hidden h-6 bg-white/45 sm:block" />
          <div className="text-xs text-white/85 sm:text-sm">
            {isAdmin ? contextText : "Portal Siswa"}
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
          {/*Tombol cari melibatkan sekolah, jurusan, dan nama siswa, tapi hanya admin yang bisa mengakses*/}
          {canSearchStudents && (
            <form onSubmit={handleSearchSubmit} className="relative flex w-full md:w-auto">
              <Input
                type="search"
                placeholder="Cari NISN / asal sekolah / nama sekolah / nama jurusan..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="h-10 border-white/30 bg-white/15 pl-9 pr-9 text-sm text-white placeholder:text-white/70 focus-visible:ring-white/60"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 transition hover:bg-white/20 hover:text-white"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
              <Button
                type="submit"
                variant="secondary"
                className="border border-white/30 bg-white/15 text-white hover:bg-white/25"
              >
                Cari
              </Button>
            </form>
          )}
          <nav className="hidden items-center gap-2 md:flex">
            {isAdmin && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    className="justify-between gap-2 border border-white/30 bg-white/10 text-white hover:bg-white/25 md:justify-center dark:border-white/10 dark:bg-slate-900/50 dark:hover:bg-slate-900/70"
                  >
                    <BarChart3 className="h-4 w-4" />
                    <span>Statistik Live</span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] sm:text-xs">
                      {statsLoading && !dashboardStats
                        ? "..."
                        : `${dashboardStats?.totalRegistrations || 0} pendaftar`}
                    </span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[88vh] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-[1.75rem] border border-slate-200 bg-white/96 p-3 sm:max-w-4xl sm:p-5 dark:border-slate-700 dark:bg-slate-900/95">
                  <DialogHeader className="gap-1 border-b border-slate-100 pb-3 pr-10 sm:pb-4 dark:border-slate-700">
                    <DialogTitle className="text-base sm:text-lg">Statistik real-time admin</DialogTitle>
                    <DialogDescription>
                      Pantau distribusi pendaftar, rerata nilai, dan tren penerimaan tanpa keluar dari navbar.
                    </DialogDescription>
                  </DialogHeader>

                  {statsError ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-700/50 dark:bg-red-900/50 dark:text-red-300">
                      {statsError}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    <Card className="border-sky-200 bg-sky-50/90 py-2 shadow-sm dark:border-sky-700/50 dark:bg-sky-900/30">
                      <CardHeader className="pb-0">
                        <CardTitle className="text-sm text-sky-900 dark:text-sky-100">Total Pendaftar</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-sky-950 dark:text-sky-100 sm:text-3xl">{dashboardStats?.totalRegistrations || 0}</div>
                      </CardContent>
                    </Card>
                    <Card className="border-emerald-200 bg-emerald-50/90 py-2 shadow-sm dark:border-emerald-700/50 dark:bg-emerald-900/30">
                      <CardHeader className="pb-0">
                        <CardTitle className="text-sm text-emerald-900 dark:text-emerald-100">Diterima</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-emerald-950 dark:text-emerald-100 sm:text-3xl">{dashboardStats?.acceptedRegistrations || 0}</div>
                      </CardContent>
                    </Card>
                    <Card className="border-amber-200 bg-amber-50/90 py-2 shadow-sm dark:border-amber-700/50 dark:bg-amber-900/30">
                      <CardHeader className="pb-0">
                        <CardTitle className="text-sm text-amber-900 dark:text-amber-100">Menunggu</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-amber-950 dark:text-amber-100 sm:text-3xl">{dashboardStats?.pendingRegistrations || 0}</div>
                      </CardContent>
                    </Card>
                    <Card className="border-violet-200 bg-violet-50/90 py-2 shadow-sm dark:border-violet-700/50 dark:bg-violet-900/30">
                      <CardHeader className="pb-0">
                        <CardTitle className="text-sm text-violet-900 dark:text-violet-100">Acceptance Rate</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-violet-950 dark:text-violet-100 sm:text-3xl">{dashboardStats?.acceptanceRate || 0}%</div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
                    <div className="grid gap-3">
                      <Card className="py-2 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-sm text-blue-400 sm:text-base">
                            <Building2 className="h-4 w-4 text-sky-600" />
                            Pendaftar per sekolah
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                          {(dashboardStats?.registrationsBySchool || []).slice(0, 4).map((school) => (
                            <div key={school.name} className="space-y-1">
                              <div className="flex items-center justify-between gap-3 text-sm text-blue-400">
                                <span className="truncate">{school.name}</span>
                                <span className="font-semibold">{school.registrationCount}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                                <div
                                  className="h-2 rounded-full bg-sky-500"
                                  style={{ width: getBarWidth(school.registrationCount, schoolMax) }}
                                />
                              </div>
                            </div>
                          ))}
                          {(dashboardStats?.registrationsBySchool || []).length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                              Belum ada data pendaftar per sekolah.
                            </div>
                          ) : null}
                        </CardContent>
                      </Card>

                      <Card className="py-2 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-sm text-blue-400 sm:text-base">
                            <GraduationCap className="h-4 w-4 text-indigo-600" />
                            Pendaftar per jurusan
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                          {(dashboardStats?.registrationsByPathway || []).slice(0, 4).map((pathway) => (
                            <div key={pathway.name} className="space-y-1">
                              <div className="flex items-center justify-between gap-3 text-sm text-slate-700">
                                <span className="truncate">{pathway.name}</span>
                                <span className="font-semibold">{pathway.registrationCount}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100">
                                <div
                                  className="h-2 rounded-full bg-indigo-500"
                                  style={{ width: getBarWidth(pathway.registrationCount, pathwayMax) }}
                                />
                              </div>
                            </div>
                          ))}
                          {(dashboardStats?.registrationsByPathway || []).length === 0 ? (
                            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                              Belum ada data pendaftar per jurusan.
                            </div>
                          ) : null}
                        </CardContent>
                      </Card>
                    </div>

                    <div className="grid gap-3">
                      <Card className="py-2 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm text-blue-400 sm:text-base">Grafik nilai rata-rata</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                          {(dashboardStats?.averageScores || []).map((score) => (
                            <div key={score.label} className="space-y-1">
                              <div className="flex items-center justify-between gap-3 text-sm text-slate-100 dark:text-slate-300">
                                <span>{score.label}</span>
                                <span className="font-semibold">{score.value}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                                <div
                                  className="h-2 rounded-full bg-emerald-500"
                                  style={{ width: getBarWidth(score.value, scoreMax) }}
                                />
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>

                      <Card className="overflow-hidden border-emerald-100 bg-emerald-50/30 py-2 shadow-sm dark:border-emerald-700/30 dark:bg-emerald-900/30">
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-sm text-slate-900 dark:text-slate-100 sm:text-base">
                            <TrendingUp className="h-4 w-4 text-emerald-400" />
                            Tren penerimaan
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <AcceptanceTrendChart data={dashboardStats?.acceptanceTrend || []} height={220} />
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
                    <span className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Diperbarui {formatRelativeUpdate(dashboardStats?.refreshedAt)}
                    </span>
                    <span>Rata-rata umum: {dashboardStats?.overallAverageScore || 0}</span>
                  </div>
                </DialogContent>
              </Dialog>
            )}

            {isAdmin && (
              <ResponsiveNavLink
                to="/about"
                className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                About
              </ResponsiveNavLink>
            )}
            {isAdmin && (
              <ResponsiveNavLink
                to="/dashboard"
                className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                Statistik
              </ResponsiveNavLink>
            )}
            {isAdmin && (
              <ResponsiveNavLink
                to="/admin/me"
                className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                Profil Admin
              </ResponsiveNavLink>
            )}
          </nav>
        </div>
      </div>
    </header>
  )
}
export default Navbar
