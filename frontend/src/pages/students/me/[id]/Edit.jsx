"use client"

import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { studentApi } from "@/services/api"

const EMPTY_FORM = {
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
  no_ijazah: "",
  nilai_rata_rata: "",
  ortu: "",
  pekerjaan_ortu: "",
}

const apiOrigin = (() => {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
  return baseUrl.replace(/\/api\/?$/, "")
})()

const getAssetUrl = (path) => {
  if (!path) {
    return ""
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path
  }

  return `${apiOrigin}${path.startsWith("/") ? "" : "/"}${path}`
}

const dateToInputValue = (value) => {
  if (!value) {
    return ""
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ""
  }

  return date.toISOString().split("T")[0]
}

export default function Edit() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [student, setStudent] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [files, setFiles] = useState({
    foto_siswa: null,
    sertifikat: null,
    file_ijazah: null,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const fetchStudent = useCallback(async ({ showLoader = true } = {}) => {
    if (showLoader) {
      setLoading(true)
    }

    setError("")

    try {
      const response = await studentApi.me()
      setStudent(response)

      if (id && Number(id) !== Number(response.id_siswa)) {
        setError("Akses edit profil tidak sesuai akun yang login")
      }

      setFormData({
        nisn: response.nisn || "",
        nama: response.nama || "",
        tempat_lahir: response.tempat_lahir || "",
        tanggal_lahir: dateToInputValue(response.tanggal_lahir),
        alamat: response.alamat || "",
        nomor_hp: response.nomor_hp || "",
        email: response.email || "",
        password: "",
        asal_sekolah: response.asal_sekolah || "",
        tahun_lulus: response.tahun_lulus || "",
        no_ijazah: response.no_ijazah || "",
        nilai_rata_rata: response.nilai_rata_rata || "",
        ortu: response.ortu || "",
        pekerjaan_ortu: response.pekerjaan_ortu || "",
      })
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat data siswa"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchStudent({ showLoader: false })
    }, 0)

    return () => clearTimeout(timeoutId)
  }, [fetchStudent])

  const handleInputChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleFileChange = (event) => {
    const { name, files: inputFiles } = event.target
    setFiles((prev) => ({
      ...prev,
      [name]: inputFiles?.[0] || null,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const payload = new FormData()
      payload.append("nisn", formData.nisn)
      payload.append("nama", formData.nama)
      payload.append("tempat_lahir", formData.tempat_lahir)
      payload.append("tanggal_lahir", formData.tanggal_lahir)
      payload.append("alamat", formData.alamat)
      payload.append("nomor_hp", formData.nomor_hp)
      payload.append("email", formData.email)
      payload.append("asal_sekolah", formData.asal_sekolah)
      payload.append("tahun_lulus", formData.tahun_lulus)
      payload.append("no_ijazah", formData.no_ijazah)
      payload.append("nilai_rata_rata", formData.nilai_rata_rata)
      payload.append("ortu", formData.ortu)
      payload.append("pekerjaan_ortu", formData.pekerjaan_ortu)

      if (formData.password) {
        payload.append("password", formData.password)
      }

      if (files.foto_siswa) {
        payload.append("foto_siswa", files.foto_siswa)
      }

      if (files.sertifikat) {
        payload.append("sertifikat", files.sertifikat)
      }

      if (files.file_ijazah) {
        payload.append("file_ijazah", files.file_ijazah)
      }

      await studentApi.updateMe(payload)
      setSuccess("Data siswa berhasil diperbarui")
      setTimeout(() => {
        navigate("/students/me")
      }, 600)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memperbarui data siswa"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat data edit siswa...</p>
      </div>
    )
  }

  return (
    <div className="bg-slate-100 rounded-xl font-sans min-h-screen p-8 dark:bg-slate-950">
      {(error || success) && (
        <div className="container mx-auto mb-4 space-y-2">
          {error && <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          {success && <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</div>}
        </div>
      )}
      <div className="container mx-auto flex gap-8">
        
        {/* Bagian kiri: Foto Siswa */}
        <Card className="w-1/3 flex flex-col items-center shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">Foto Siswa</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-2">
              <div className="w-32 h-32 bg-gray-200 rounded-full flex items-center justify-center mb-4 overflow-hidden">
                {student?.foto_siswa ? (
                  <img src={getAssetUrl(student.foto_siswa)} alt="Foto siswa" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-slate-500">Foto</span>
                )}
            </div>
              <div className="w-full">
                <Label htmlFor="foto_siswa">Ganti Foto</Label>
                <Input id="foto_siswa" name="foto_siswa" type="file" accept="image/*" onChange={handleFileChange} />
              </div>
              <Button
                className="bg-slate-200 text-slate-700 hover:bg-slate-300 w-full"
                type="button"
                onClick={() => navigate("/students/me")}
              >
                Kembali
              </Button>
          </CardContent>
        </Card>

        {/* Bagian kanan: Formulir Edit Profil */}
        <Card className="w-2/3 shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">Edit Profil Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid grid-cols-2 gap-4" onSubmit={handleSubmit}>
              <div>
                <Label htmlFor="nisn">NISN</Label>
                <Input id="nisn" name="nisn" value={formData.nisn} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="nama">Nama</Label>
                <Input id="nama" name="nama" value={formData.nama} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="tempatLahir">Tempat Lahir</Label>
                <Input id="tempatLahir" name="tempat_lahir" value={formData.tempat_lahir} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="tanggalLahir">Tanggal Lahir</Label>
                <Input id="tanggalLahir" name="tanggal_lahir" type="date" value={formData.tanggal_lahir} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="alamat">Alamat</Label>
                <Textarea id="alamat" name="alamat" value={formData.alamat} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="noHp">Nomor HP</Label>
                <Input id="noHp" name="nomor_hp" type="tel" value={formData.nomor_hp} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" value={formData.password} onChange={handleInputChange} placeholder="Kosongkan jika tidak diubah" />
              </div>
              <div>
                <Label htmlFor="asalSekolah">Asal Sekolah</Label>
                <Input id="asalSekolah" name="asal_sekolah" value={formData.asal_sekolah} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="tahunLulus">Tahun Lulus</Label>
                <Input id="tahunLulus" name="tahun_lulus" type="number" value={formData.tahun_lulus} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="noIjazah">Nomor Ijazah</Label>
                <Input id="noIjazah" name="no_ijazah" value={formData.no_ijazah} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="nilaiRata">Nilai Rata-rata</Label>
                <Input id="nilaiRata" name="nilai_rata_rata" type="number" step="0.01" value={formData.nilai_rata_rata} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="ortu">Ortu/Wali</Label>
                <Input id="ortu" name="ortu" value={formData.ortu} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="pekerjaanOrtu">Pekerjaan Ortu/Wali</Label>
                <Input id="pekerjaanOrtu" name="pekerjaan_ortu" value={formData.pekerjaan_ortu} onChange={handleInputChange} />
              </div>
              <div>
                <Label htmlFor="sertifikat">Sertifikat</Label>
                <Input id="sertifikat" name="sertifikat" type="file" accept=".pdf,image/*" onChange={handleFileChange} />
                {student?.sertifikat && (
                  <a className="text-sm text-blue-600 underline" href={getAssetUrl(student.sertifikat)} target="_blank" rel="noreferrer">
                    Lihat file saat ini
                  </a>
                )}
              </div>
              <div>
                <Label htmlFor="ijazah">File Ijazah</Label>
                <Input id="ijazah" name="file_ijazah" type="file" accept=".pdf,image/*" onChange={handleFileChange} />
                {student?.file_ijazah && (
                  <a className="text-sm text-blue-600 underline" href={getAssetUrl(student.file_ijazah)} target="_blank" rel="noreferrer">
                    Lihat file saat ini
                  </a>
                )}
              </div>
              <div className="col-span-2">
                <Button type="submit" className="bg-green-500 hover:bg-green-600 text-white w-full" disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
