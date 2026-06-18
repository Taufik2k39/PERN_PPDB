"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { studentApi } from "@/services/api"

export default function Signup() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    nisn: "",
    nama: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    alamat: "",
    nomor_hp: "",
    email: "",
    password: "",
    asal_sekolah: "",
    tahun_lulus: "",
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    
    // Validasi field wajib
    const normalizedNisn = formData.nisn.trim()

    if (!normalizedNisn || !formData.nama || !formData.password) {
      setError("NISN, Nama, dan Password wajib diisi")
      return
    }

    if (!formData.email) {
      setError("Email wajib diisi")
      return
    }

    setLoading(true)
    try {
      const payload = {
        nisn: normalizedNisn,
        nama: formData.nama,
        tempat_lahir: formData.tempat_lahir || undefined,
        tanggal_lahir: formData.tanggal_lahir || undefined,
        alamat: formData.alamat || undefined,
        nomor_hp: formData.nomor_hp || undefined,
        email: formData.email,
        password: formData.password,
        asal_sekolah: formData.asal_sekolah || undefined,
        tahun_lulus: formData.tahun_lulus ? parseInt(formData.tahun_lulus) : undefined,
      }

      const signupResult = await studentApi.signup(payload)
      const devOtp = signupResult?.otp_dev

      if (typeof window !== "undefined" && "Notification" in window && devOtp) {
        let permission = Notification.permission
        if (permission === "default") {
          permission = await Notification.requestPermission()
        }

        if (permission === "granted") {
          new Notification("Kode OTP PPDB", {
            body: `Kode OTP Anda: ${devOtp}. Berlaku 5 menit.`,
          })
        }
      }

      navigate("/students/verify", {
        state: {
          nisn: normalizedNisn,
          otpDev: devOtp || "",
        },
      })
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal mendaftar"
      setError(message)
      console.error("Signup error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className=" bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 font-sans min-h-screen dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600 flex items-center justify-center">
      <div className="container mx-auto p-8 flex gap-8">
        
        {/* Bagian kiri: Instruksi */}
        <Card className="w-1/3 shadow-md dark:bg-slate-800">
          <CardHeader>
            <CardTitle>Instruksi</CardTitle>
          </CardHeader>
          <CardContent className="text-slate-700 dark:text-white">
            <p className="font-semibold">Buat Akun Siswa</p>
            <p>Calon siswa membuat akun menggunakan NISN dan Email yang valid.</p>
            <div className="mt-4 text-sm space-y-2">
              <p className="font-semibold">Field Wajib Diisi:</p>
              <ul className="list-disc list-inside">
                <li>NISN</li>
                <li>Nama</li>
                <li>Email</li>
                <li>Password</li>
              </ul>
              <p className="text-red-600">Pastikan data yang dimasukkan benar untuk memudahkan proses pendaftaran.</p>
              <p>Isi biodata diri Anda dengan lengkap dan akurat. sesuai dengan informasi yang sebenarnya.</p>
              <p>Setelah berhasil membuat akun, Anda dapat melanjutkan ke tahap pengisian nilai untuk proses seleksi.</p>
              <p>Pastikan semua informasi yang Anda masukkan benar dan sesuai dengan dokumen resmi.</p>
            </div>
          </CardContent>
        </Card>

        {/* Bagian kanan: Formulir */}
        <Card className="w-2/3 shadow-md">
          <CardHeader>
            <CardTitle className="text-2xl">Formulir Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Input NISN */}
              <div>
                <Label htmlFor="nisn">NISN *</Label>
                <Input 
                  id="nisn" 
                  name="nisn"
                  placeholder="Masukkan NISN" 
                  value={formData.nisn}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Input Nama */}
              <div>
                <Label htmlFor="nama">Nama *</Label>
                <Input 
                  id="nama" 
                  name="nama"
                  placeholder="Masukkan Nama" 
                  value={formData.nama}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Tempat & Tanggal Lahir */}
              <div className="flex gap-4">
                <div className="w-1/2">
                  <Label htmlFor="tempat_lahir">Tempat Lahir</Label>
                  <Input 
                    id="tempat_lahir" 
                    name="tempat_lahir"
                    placeholder="Masukkan Tempat Lahir" 
                    value={formData.tempat_lahir}
                    onChange={handleChange}
                  />
                </div>
                <div className="w-1/2">
                  <Label htmlFor="tanggal_lahir">Tanggal Lahir</Label>
                  <Input 
                    id="tanggal_lahir" 
                    name="tanggal_lahir"
                    type="date" 
                    value={formData.tanggal_lahir}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Alamat */}
              <div>
                <Label htmlFor="alamat">Alamat</Label>
                <Textarea 
                  id="alamat" 
                  name="alamat"
                  placeholder="Masukkan Alamat" 
                  value={formData.alamat}
                  onChange={handleChange}
                />
              </div>

              {/* Nomor HP */}
              <div>
                <Label htmlFor="nomor_hp">Nomor HP</Label>
                <Input 
                  id="nomor_hp" 
                  name="nomor_hp"
                  type="tel" 
                  placeholder="Masukkan Nomor HP" 
                  value={formData.nomor_hp}
                  onChange={handleChange}
                />
              </div>

              {/* Email */}
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input 
                  id="email" 
                  name="email"
                  type="email" 
                  placeholder="Masukkan Email" 
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Password */}
              <div>
                <Label htmlFor="password">Password *</Label>
                <Input 
                  id="password" 
                  name="password"
                  type="password" 
                  placeholder="Masukkan Password" 
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Asal Sekolah */}
              <div>
                <Label htmlFor="asal_sekolah">Asal Sekolah</Label>
                <Input 
                  id="asal_sekolah" 
                  name="asal_sekolah"
                  placeholder="Masukkan Asal Sekolah" 
                  value={formData.asal_sekolah}
                  onChange={handleChange}
                />
              </div>

              {/* Tahun Lulus */}
              <div>
                <Label htmlFor="tahun_lulus">Tahun Lulus</Label>
                <Input 
                  id="tahun_lulus" 
                  name="tahun_lulus"
                  type="number" 
                  placeholder="Masukkan Tahun Lulus" 
                  value={formData.tahun_lulus}
                  onChange={handleChange}
                />
              </div>

              {/* Tombol Sign Up */}
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={loading}
              >
                {loading ? "Loading..." : "Sign Up"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
