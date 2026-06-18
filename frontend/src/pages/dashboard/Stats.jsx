import { useEffect, useState } from "react"
import { Building2, GraduationCap, TrendingUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { statsApi } from "@/services/api"

const formatPeriodLabel = (period) => {
    if (!period) {
        return "-"
    }

    const date = new Date(period)
    if (Number.isNaN(date.getTime())) {
        return period
    }

    return new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
    }).format(date)
}

const getBarWidth = (value, maxValue) => {
    if (!maxValue) {
        return "0%"
    }

    return `${Math.max((Number(value || 0) / maxValue) * 100, 10)}%`
}

function DashboardStats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        let active = true

        const fetchStats = async () => {
            try {
                const data = await statsApi.getDashboardStats()
                if (!active) {
                    return
                }

                setStats(data)
                setError(null)
            } catch {
                if (!active) {
                    return
                }

                setError("Gagal memuat statistik")
            } finally {
                if (active) {
                    setLoading(false)
                }
            }
        }

        fetchStats()
        const intervalId = setInterval(fetchStats, 30000)

        return () => {
            active = false
            clearInterval(intervalId)
        }
    }, [])

    if (loading) {
        return <div>Memuat statistik...</div>
    }

    if (error) {
        return <div>{error}</div>
    }

    const schoolMax = Math.max(...(stats?.registrationsBySchool || []).map((item) => item.registrationCount), 0)
    const pathwayMax = Math.max(...(stats?.registrationsByPathway || []).map((item) => item.registrationCount), 0)
    const originMax = Math.max(...(stats?.registrationsByOrigin || []).map((item) => item.registrationCount), 0)
    const scoreMax = Math.max(...(stats?.averageScores || []).map((item) => item.value), 0)

    return (
        <div className="min-h-screen rounded-xl bg-slate-100 p-6 dark:bg-slate-900">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <Card className="border-sky-200 bg-sky-50 py-3 dark:border-sky-700 dark:bg-sky-900/50">
                    <CardHeader>
                        <CardTitle className="text-sm text-sky-900 dark:text-sky-100">Total Pendaftar</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-sky-950 dark:text-sky-100">{stats.totalRegistrations}</div>
                    </CardContent>
                </Card>
                <Card className="border-emerald-200 bg-emerald-50 py-3 dark:border-emerald-700 dark:bg-emerald-900/50">
                    <CardHeader>
                        <CardTitle className="text-sm text-emerald-900 dark:text-emerald-100">Diterima</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-emerald-950 dark:text-emerald-100">{stats.acceptedRegistrations}</div>
                    </CardContent>
                </Card>
                <Card className="border-rose-200 bg-rose-50 py-3 dark:border-rose-700 dark:bg-rose-900/50">
                    <CardHeader>
                        <CardTitle className="text-sm text-rose-900 dark:text-rose-100">Ditolak</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-rose-950 dark:text-rose-100">{stats.rejectedRegistrations}</div>
                    </CardContent>
                </Card>
                <Card className="border-violet-200 bg-violet-50 py-3 dark:border-violet-700 dark:bg-violet-900/50">
                    <CardHeader>
                        <CardTitle className="text-sm text-violet-900 dark:text-violet-100">Rata Penerimaan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-violet-950 dark:text-violet-100">{stats.acceptanceRate}%</div>
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-2">
                <Card className="py-3">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <Building2 className="h-4 w-4 text-sky-600" />
                            Jumlah pendaftar per sekolah
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.registrationsBySchool.map((school) => (
                            <div key={school.name} className="space-y-1">
                                <div className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
                                    <span className="truncate">{school.name}</span>
                                    <span className="font-semibold">{school.registrationCount}</span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700 ">
                                    <div
                                        className="h-2 rounded-full bg-sky-500"
                                        style={{ width: getBarWidth(school.registrationCount, schoolMax) }}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card className="py-3">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <GraduationCap className="h-4 w-4 text-indigo-400" />
                            Jumlah pendaftar per jurusan
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.registrationsByPathway.map((pathway) => (
                            <div key={pathway.name} className="space-y-1">
                                <div className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
                                    <span className="truncate">{pathway.name}</span>
                                    <span className="font-semibold">{pathway.registrationCount}</span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                                    <div
                                        className="h-2 rounded-full bg-indigo-500"
                                        style={{ width: getBarWidth(pathway.registrationCount, pathwayMax) }}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6">
                <Card className="py-3">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            <GraduationCap className="h-4 w-4 text-indigo-400" />
                            Asal SMP/MTS terbanyak
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.registrationsByOrigin.map((origin) => (
                            <div key={origin.name} className="space-y-1">
                                <div className="flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300">
                                    <span className="truncate">{origin.name}</span>
                                    <span className="font-semibold">{origin.registrationCount}</span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                                    <div
                                        className="h-2 rounded-full bg-indigo-500"
                                        style={{ width: getBarWidth(origin.registrationCount, originMax) }}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                <Card className="py-3">
                    <CardHeader>
                        <CardTitle className="text-slate-500 dark:text-slate-100">Grafik nilai rata-rata</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.averageScores.map((score) => (
                            <div key={score.label} className="space-y-1">
                                <div className="flex items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-300">
                                    <span>{score.label}</span>
                                    <span className="font-semibold">{score.value}</span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100">
                                    <div
                                        className="h-2 rounded-full bg-emerald-500"
                                        style={{ width: getBarWidth(score.value, scoreMax) }}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card className="py-3">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-slate-500 dark:text-slate-100">
                            <TrendingUp className="h-4 w-4 text-emerald-600" />
                            Tren penerimaan
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {stats.acceptanceTrend.map((trend) => (
                            <div key={trend.period} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/40">
                                <div className="flex items-center justify-between gap-3 text-sm text-slate-800 dark:text-slate-200">
                                    <span className="font-medium">{formatPeriodLabel(trend.period)}</span>
                                    <span>{trend.acceptanceRate}% diterima</span>
                                </div>
                                <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-400">
                                    <span>Diterima: {trend.acceptedCount}</span>
                                    <span>Ditolak: {trend.rejectedCount}</span>
                                    <span>Pending: {trend.pendingCount}</span>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
export default DashboardStats