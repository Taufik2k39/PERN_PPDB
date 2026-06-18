"use client"

import { studentApi } from "@/services/api"
import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
import { Input } from "@/components/ui/input"

function Verify() {
  const navigate = useNavigate()
  const location = useLocation()
  const initialNisn = location?.state?.nisn || ""
  const initialOtpDev = location?.state?.otpDev || ""

  const [nisn, setNisn] = useState(initialNisn)
  const [otp, setOtp] = useState("")
  const [otpDevHint, setOtpDevHint] = useState(initialOtpDev)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)

  const showOtpNotification = async (code) => {
    if (typeof window === "undefined" || !("Notification" in window) || !code) {
      return
    }

    let permission = Notification.permission
    if (permission === "default") {
      permission = await Notification.requestPermission()
    }

    if (permission === "granted") {
      new Notification("Kode OTP PPDB", {
        body: `Kode OTP Anda: ${code}. Berlaku 5 menit.`,
      })
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const normalizedNisn = nisn.trim()
    const normalizedOtp = otp.trim()

    if (!normalizedNisn || !normalizedOtp) {
      toast({
        title: "Data belum lengkap",
        description: "Isi NISN dan kode OTP terlebih dahulu",
        variant: "destructive",
      })
      return
    }

    if (!/^\d{6}$/.test(normalizedOtp)) {
      toast({
        title: "Format OTP tidak valid",
        description: "OTP harus terdiri dari 6 digit angka",
        variant: "destructive",
      })
      return
    }

    setIsVerifying(true)
    try {
      await studentApi.verifyOtp({ nisn: normalizedNisn, otp: normalizedOtp })
      toast({
        title: "✅ Verifikasi berhasil",
        description: "Data siswa anda sudah terverifikasi, silahkan lengkapi data diri anda.",
      })
      navigate("/students/me")
    } catch (error) {
      toast({
        title: "❌ Verifikasi gagal",
        description: error?.response?.data?.message || "Terjadi kesalahan saat memverifikasi OTP",
        variant: "destructive",
      })
    } finally {
      setIsVerifying(false)
    }
  }

  const handleResendOtp = async () => {
    const normalizedNisn = nisn.trim()

    if (!normalizedNisn) {
      toast({
        title: "NISN wajib diisi",
        description: "Masukkan NISN untuk meminta kode OTP baru",
        variant: "destructive",
      })
      return
    }

    setIsResending(true)
    try {
      const result = await studentApi.requestOtp({ nisn: normalizedNisn })
      const nextDevOtp = result?.otp_dev || ""
      setOtpDevHint(nextDevOtp)
      await showOtpNotification(nextDevOtp)

      toast({
        title: "OTP dikirim ulang",
        description: "Silakan cek notifikasi browser anda",
      })
    } catch (error) {
      const retryAfter = Number(error?.response?.data?.retry_after_seconds)
      const retryMessage = Number.isFinite(retryAfter) && retryAfter > 0
        ? ` Coba lagi dalam ${retryAfter} detik.`
        : ""

      toast({
        title: "Gagal kirim ulang OTP",
        description:
          (error?.response?.data?.message || "Terjadi kesalahan saat mengirim ulang OTP") + retryMessage,
        variant: "destructive",
      })
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600">
      <Card className="w-full max-w-md shadow-lg border border-slate-200 dark:border-slate-700 rounded-xl backdrop-blur-md">
        <CardHeader className="p-6 text-center">
          <CardTitle className="text-2xl font-bold text-slate-800 dark:text-white">
            Verifikasi OTP
          </CardTitle>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Masukkan kode OTP yang telah dikirim ke email/nomor HP anda untuk melanjutkan.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Input
                value={nisn}
                onChange={(event) => setNisn(event.target.value)}
                placeholder="Masukkan NISN"
              />
            </div>

            {/* Input OTP */}
            <div>
              <Input
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                maxLength={6}
                placeholder="Masukkan 6 digit OTP"
                className="text-center text-lg tracking-widest"
              />
            </div>

            {otpDevHint && (
              <p className="text-xs text-center text-red-400">
                Kode OTP lokal (dev): <strong>{otpDevHint}</strong>
              </p>
            )}

            {/* Tombol Verifikasi */}
            <Button
              type="submit"
              disabled={isVerifying}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-transform duration-200 hover:scale-[1.02]"
            >
              {isVerifying ? "Memverifikasi..." : "Verifikasi"}
            </Button>

            {/* Info tambahan */}
            <div className="text-xs text-center text-slate-500 dark:text-slate-400">
              Belum menerima kode?{" "}
              <button
                type="button"
                className="text-blue-600 hover:underline cursor-pointer"
                onClick={handleResendOtp}
                disabled={isResending}
              >
                {isResending ? "Mengirim..." : "Kirim ulang"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Verify
