"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { clearAuthToken } from "@/services/api"
import { registrationApi, scoreApi, studentApi } from "@/services/api"

const EMPTY_SCORE_FORM = {
  matematika: "",
  bahasa_indonesia: "",
  bahasa_inggris: "",
  kejuruan: "",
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

const formatDateInputValue = (value) => {
  if (!value) {
    return ""
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return value
  }

  return parsed.toISOString().split("T")[0]
}

const toNumber = (value) => Number(value || 0)

const calculateAverage = (values) => {
  const total =
    toNumber(values.matematika) +
    toNumber(values.bahasa_indonesia) +
    toNumber(values.bahasa_inggris) +
    toNumber(values.kejuruan)

  return Number((total / 4).toFixed(2))
}

export default function Me() {
  const navigate = useNavigate()
  const [student, setStudent] = useState(null)
  const [scoreForm, setScoreForm] = useState(EMPTY_SCORE_FORM)
  const [loading, setLoading] = useState(true)
  const [savingScore, setSavingScore] = useState(false)
  const [submittingRegistration, setSubmittingRegistration] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)
  const [registrationForm, setRegistrationForm] = useState({
    agreed: false,
    bukti_pembayaran_file: null,
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const scoreData = student?.nilai_ujian || null
  const hasScore = Boolean(scoreData?.id_nilai)

  const scoreAveragePreview = useMemo(() => {
    if (hasScore) {
      return scoreData?.rata_rata ?? ""
    }

    const requiredValues = [
      scoreForm.matematika,
      scoreForm.bahasa_indonesia,
      scoreForm.bahasa_inggris,
      scoreForm.kejuruan,
    ]

    if (requiredValues.some((value) => value === "")) {
      return ""
    }

    return calculateAverage(scoreForm)
  }, [hasScore, scoreData, scoreForm])

  const fetchStudentProfile = useCallback(async () => {
    setLoading(true)
    setError("")

    try {
      const data = await studentApi.me()
      setStudent(data)

      if (data?.nilai_ujian) {
        setScoreForm({
          matematika: data.nilai_ujian.matematika ?? "",
          bahasa_indonesia: data.nilai_ujian.bahasa_indonesia ?? "",
          bahasa_inggris: data.nilai_ujian.bahasa_inggris ?? "",
          kejuruan: data.nilai_ujian.kejuruan ?? "",
        })
      } else {
        setScoreForm(EMPTY_SCORE_FORM)
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat profil siswa"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadProfile = async () => {
      await fetchStudentProfile()
    }

    loadProfile()
  }, [fetchStudentProfile])

  const handleScoreInputChange = (event) => {
    const { name, value } = event.target
    setScoreForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleCreateScore = async () => {
    const requiredValues = [
      scoreForm.matematika,
      scoreForm.bahasa_indonesia,
      scoreForm.bahasa_inggris,
      scoreForm.kejuruan,
    ]

    if (requiredValues.some((value) => value === "")) {
      setError("Semua nilai mata pelajaran wajib diisi")
      return
    }

    setSavingScore(true)
    setError("")
    setSuccess("")

    try {
      await scoreApi.create({
        matematika: Number(scoreForm.matematika),
        bahasa_indonesia: Number(scoreForm.bahasa_indonesia),
        bahasa_inggris: Number(scoreForm.bahasa_inggris),
        kejuruan: Number(scoreForm.kejuruan),
        rata_rata: calculateAverage(scoreForm),
      })

      setSuccess("Data nilai berhasil ditambahkan")
      await fetchStudentProfile()
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal menambah nilai"
      setError(message)
    } finally {
      setSavingScore(false)
    }
  }

  const handleDeleteAccount = async () => {
    const isConfirmed = window.confirm(
      "Apakah Anda yakin ingin menghapus akun? Biodata pribadi dan skor ujian Anda akan ikut dihapus permanen. Tindakan ini tidak dapat dibatalkan."
    )

    if (!isConfirmed) {
      return
    }

    setDeletingAccount(true)
    setError("")
    setSuccess("")

    try {
      await studentApi.removeMe()
      clearAuthToken()
      navigate("/students/login")
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal menghapus akun"
      setError(message)
    } finally {
      setDeletingAccount(false)
    }
  }

  const handleRegistrationInputChange = (event) => {
    const { name, value, type, checked, files } = event.target
    setRegistrationForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "file" ? files?.[0] || null : value,
    }))
  }

  const handleSubmitRegistration = async () => {
    if (!registrationForm.agreed) {
      setError("Anda harus menyetujui syarat dan ketentuan pendaftaran")
      return
    }

    if (!hasScore) {
      setError("Isi data nilai siswa terlebih dahulu sebelum submit pendaftaran")
      return
    }

    setSubmittingRegistration(true)
    setError("")
    setSuccess("")

    try {
      const result = await registrationApi.create({
        biaya_pendaftaran: 150000,
        bukti_pembayaran: registrationForm.bukti_pembayaran_file?.name || null,
      })

      const registrationId = result?.data?.id_pendaftaran || result?.data?.id || null
      setSuccess(result?.message || "Pendaftaran berhasil disubmit")
      setRegistrationForm({
        agreed: false,
        bukti_pembayaran_file: null,
      })

      if (registrationId) {
        navigate(`/registrations/${registrationId}`)
        return
      }
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal submit pendaftaran"
      setError(message)
    } finally {
      setSubmittingRegistration(false)
    }
  }

  const studentPhoto = getAssetUrl(student?.foto_siswa)

  if (loading) {
    return (
      <div className=" min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat data siswa...</p>
      </div>
    )
  }

  return (
    <div className="bg-slate-100 rounded-xl font-sans min-h-screen p-8 grid grid-cols-3 gap-6 dark:bg-slate-950">
      {(error || success) && (
        <div className="col-span-3 space-y-2">
          {error && <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          {success && <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</div>}
        </div>
      )}
      
      {/* Bagian kiri: Foto Siswa */}
      <Card className="col-span-1 text-center shadow-md">
        <CardHeader>
          <CardTitle className="text-blue-600">Foto Siswa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-32 h-32 bg-gray-200 mx-auto mb-4 flex items-center justify-center rounded overflow-hidden">
            {studentPhoto ? (
              <img src={studentPhoto} alt="Foto siswa" className="w-full h-full object-cover" />
            ) : (
              <span className="text-slate-500">Foto</span>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Button
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => navigate(`/students/me/${student?.id_siswa}/edit`)}
            >
              Ganti Foto
            </Button>
            <Button
              className="bg-green-500 hover:bg-green-600 text-white"
              onClick={() => navigate(`/students/me/${student?.id_siswa}/edit`)}
            >
              Edit Data Diri
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bagian kanan: Profil + Nilai */}
      <div className="col-span-2 space-y-8">
        
        {/* Card Profil Siswa */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">Profil Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid grid-cols-2 gap-4" onSubmit={(event) => event.preventDefault()}>
              <div>
                <Label htmlFor="nisn">NISN</Label>
                <Input id="nisn" value={student?.nisn || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="nama">Nama</Label>
                <Input id="nama" value={student?.nama || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="tempatLahir">Tempat Lahir</Label>
                <Input id="tempatLahir" value={student?.tempat_lahir || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="tanggalLahir">Tanggal Lahir</Label>
                <Input id="tanggalLahir" type="date" value={formatDateInputValue(student?.tanggal_lahir)} readOnly />
              </div>
              <div className="col-span-2">
                <Label htmlFor="alamat">Alamat</Label>
                <Textarea id="alamat" value={student?.alamat || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={student?.email || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="nomorHp">Nomor HP</Label>
                <Input id="nomorHp" value={student?.nomor_hp || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="asalSekolah">Asal Sekolah</Label>
                <Input id="asalSekolah" value={student?.asal_sekolah || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="tahunLulus">Tahun Lulus</Label>
                <Input id="tahunLulus" type="number" value={student?.tahun_lulus || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="noIjazah">Nomor Ijazah</Label>
                <Input id="noIjazah" value={student?.no_ijazah || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="nilaiRata">Nilai Rata-rata</Label>
                <Input id="nilaiRata" value={student?.nilai_rata_rata || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="ortu">Ortu/Wali</Label>
                <Input id="ortu" value={student?.ortu || ""} readOnly />
              </div>
              <div>
                <Label htmlFor="pekerjaanOrtu">Pekerjaan Ortu/Wali</Label>
                <Input id="pekerjaanOrtu" value={student?.pekerjaan_ortu || ""} readOnly />
              </div>
              <div>
                <Label>Sertifikat</Label>
                {student?.sertifikat ? (
                  <a
                    className="text-sm text-blue-600 underline"
                    href={getAssetUrl(student.sertifikat)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Lihat file sertifikat
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">Belum ada file</p>
                )}
              </div>
              <div>
                <Label>File Ijazah</Label>
                {student?.file_ijazah ? (
                  <a
                    className="text-sm text-blue-600 underline"
                    href={getAssetUrl(student.file_ijazah)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Lihat file ijazah
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">Belum ada file</p>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Card Nilai Ujian */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600 text-center">Data Nilai Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid grid-cols-2 gap-6" onSubmit={(event) => event.preventDefault()}>
              <div>
                <Label htmlFor="matematika">Matematika</Label>
                <Input
                  id="matematika"
                  name="matematika"
                  type="number"
                  value={scoreForm.matematika}
                  onChange={handleScoreInputChange}
                  readOnly={hasScore}
                />
              </div>
              <div>
                <Label htmlFor="bahasa_indonesia">Bahasa Indonesia</Label>
                <Input
                  id="bahasa_indonesia"
                  name="bahasa_indonesia"
                  type="number"
                  value={scoreForm.bahasa_indonesia}
                  onChange={handleScoreInputChange}
                  readOnly={hasScore}
                />
              </div>
              <div>
                <Label htmlFor="bahasa_inggris">Bahasa Inggris</Label>
                <Input
                  id="bahasa_inggris"
                  name="bahasa_inggris"
                  type="number"
                  value={scoreForm.bahasa_inggris}
                  onChange={handleScoreInputChange}
                  readOnly={hasScore}
                />
              </div>
              <div>
                <Label htmlFor="kejuruan">Kejuruan</Label>
                <Input
                  id="kejuruan"
                  name="kejuruan"
                  type="number"
                  value={scoreForm.kejuruan}
                  onChange={handleScoreInputChange}
                  readOnly={hasScore}
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="rataNilai">Rata-rata</Label>
                <Input id="rataNilai" type="number" value={scoreAveragePreview} readOnly />
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Tombol aksi untuk nilai */}
        <div className="flex justify-center gap-4">
          {!hasScore && (
            <Button
              className="bg-green-500 hover:bg-green-600 text-white"
              onClick={handleCreateScore}
              disabled={savingScore}
            >
              {savingScore ? "Menyimpan..." : "Tambah Nilai"}
            </Button>
          )}
          {hasScore && (
            <Button
              className="bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => navigate(`/scores/${scoreData.id_nilai}/edit`)}
            >
              Edit Nilai
            </Button>
          )}
          <Button
            className="bg-red-500 hover:bg-red-600 text-white"
            onClick={handleDeleteAccount}
            disabled={deletingAccount}
          >
            {deletingAccount ? "Menghapus akun..." : "Hapus Akun"}
          </Button>
        </div>

        {/* Pendaftaran */}
        <Card className="shadow-md mt-6">
          <CardContent className="space-y-4">
            <Label className="inline-flex items-center">
              <Input
                type="checkbox"
                className="mr-2"
                name="agreed"
                checked={registrationForm.agreed}
                onChange={handleRegistrationInputChange}
              />
              Saya menyetujui syarat dan ketentuan untuk melanjutkan pendaftaran bahwa, saya akan membayar biaya pendaftaran sebesar Rp 150.000 sebagai bagian dari proses pendaftaran.
            </Label>
            <p className="text-slate-700">
              Biaya Pendaftaran: <span className="font-bold">Rp 150.000</span>
              <Input type="hidden" name="biaya_pendaftaran" value="150000" />
            </p>
            {/* Input Bukti Pembayaran (pake file) */}
            <div>
              <Label htmlFor="bukti_pembayaran_file">Upload Bukti Pembayaran (File)</Label>
              <Input
                id="bukti_pembayaran_file"
                name="bukti_pembayaran_file"
                type="file"
                accept="image/*"
                onChange={handleRegistrationInputChange}
              />
            </div>
            {/*ketika siswa dapat menekanan tombol submit pendaftaran, maka akan diarakan ke halaman pendaftaran (registrations/[id]/Show.jsx). gimana caranya?*/}
            <Button
              type="button"
              className="bg-blue-500 hover:bg-blue-600 text-white w-full"
              onClick={handleSubmitRegistration}
              disabled={submittingRegistration}
            >
              {submittingRegistration ? "Menyubmit pendaftaran..." : "Submit Pendaftaran"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
