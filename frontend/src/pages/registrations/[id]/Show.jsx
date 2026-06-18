"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { getAuthRole, registrationApi, schoolApi } from "@/services/api"

const EMPTY_FORM = {
  nama_sekolah: "",
  nama_jurusan: "",
}

const toInputDate = (value) => {
  if (!value) {
    return ""
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return ""
  }

  return parsed.toISOString().split("T")[0]
}

export default function Show() {
  const { id } = useParams()
  const navigate = useNavigate()
  const role = getAuthRole()
  const isAdmin = role === "admin" || role === "administrator"
  const isStudent = role === "siswa"

  const [registration, setRegistration] = useState(null)
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [schools, setSchools] = useState([])
  const [jurusanOptions, setJurusanOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [schoolLoading, setSchoolLoading] = useState(true)
  const [jurusanLoading, setJurusanLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const fetchRegistrationDetail = useCallback(async () => {
    if (!id) {
      setError("ID pendaftaran tidak ditemukan pada URL")
      setLoading(false)
      return
    }

    setLoading(true)
    setError("")

    try {
      const data = await registrationApi.show(id)
      setRegistration(data)
      setFormData({
        nama_sekolah: data?.nama_sekolah || "",
        nama_jurusan: data?.nama_jurusan || "",
      })
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat detail pendaftaran"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [id])

  const fetchSchools = useCallback(async () => {
    setSchoolLoading(true)
    try {
      const data = await schoolApi.index()
      setSchools(Array.isArray(data) ? data : [])
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat daftar sekolah"
      setError(message)
    } finally {
      setSchoolLoading(false)
    }
  }, [])

  const fetchJurusanBySchoolId = useCallback(
    async (schoolId) => {
      if (!schoolId) {
        setJurusanOptions([])
        return
      }

      setJurusanLoading(true)
      try {
        const data = await schoolApi.show(schoolId)
        const jurusanList = Array.isArray(data?.jurusan) ? data.jurusan : []
        setJurusanOptions(jurusanList)

        if (jurusanList.length > 0) {
          const normalizedCurrentJurusan = String(formData.nama_jurusan || "").trim().toLowerCase()
          const matched = jurusanList.find(
            (item) => String(item.nama_jurusan || "").trim().toLowerCase() === normalizedCurrentJurusan
          )
          if (!matched) {
            setFormData((prev) => ({
              ...prev,
              nama_jurusan: jurusanList[0].nama_jurusan,
            }))
          }
        }
      } catch (err) {
        const message = err.response?.data?.message || err.message || "Gagal memuat daftar jurusan"
        setError(message)
      } finally {
        setJurusanLoading(false)
      }
    },
    [formData.nama_jurusan]
  )

  useEffect(() => {
    const timerId = setTimeout(() => {
      fetchRegistrationDetail()
    }, 0)

    return () => clearTimeout(timerId)
  }, [fetchRegistrationDetail])

  const selectedSchoolId = useMemo(() => {
    const normalizedFormName = String(formData.nama_sekolah || "").trim().toLowerCase()
    const selectedSchool = schools.find(
      (school) => String(school.nama_sekolah || "").trim().toLowerCase() === normalizedFormName
    )
    return selectedSchool ? String(selectedSchool.id_sekolah) : ""
  }, [formData.nama_sekolah, schools])

  useEffect(() => {
    const loadSchools = async () => {
      await fetchSchools()
    }

    void loadSchools()
  }, [fetchSchools])

  useEffect(() => {
    if (!selectedSchoolId) {
      return
    }

    const loadJurusan = async () => {
      await fetchJurusanBySchoolId(selectedSchoolId)
    }

    void loadJurusan()
  }, [selectedSchoolId, fetchJurusanBySchoolId])

  const handleInputChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSchoolChange = (event) => {
    const schoolId = event.target.value
    const selectedSchool = schools.find((school) => String(school.id_sekolah) === schoolId)
    setFormData((prev) => ({
      ...prev,
      nama_sekolah: selectedSchool?.nama_sekolah || "",
      nama_jurusan: "",
    }))

    if (!schoolId) {
      setJurusanOptions([])
    }
  }

  const runAction = async (request, successMessage, options = {}) => {
    const { redirectTo = null, requiresConfirm = false, confirmMessage = "" } = options

    if (requiresConfirm && !window.confirm(confirmMessage)) {
      return
    }

    setSaving(true)
    setError("")
    setSuccess("")

    try {
      await request()
      setSuccess(successMessage)

      if (redirectTo) {
        navigate(redirectTo)
        return
      }

      await fetchRegistrationDetail()
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Aksi pendaftaran gagal diproses"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (event) => {
    event.preventDefault()

    if (!formData.nama_sekolah.trim() || !formData.nama_jurusan.trim()) {
      setError("Nama sekolah dan nama jurusan wajib diisi")
      return
    }

    await runAction(
      () => registrationApi.update(id, formData),
      "Data pendaftaran berhasil diubah"
    )
  }

  const handleAccept = async () => {
    await runAction(() => registrationApi.accept(id), "Pendaftaran berhasil diterima")
  }

  const handleReject = async () => {
    await runAction(() => registrationApi.reject(id), "Pendaftaran berhasil ditolak")
  }

  const handleConfirm = async () => {
    await runAction(() => registrationApi.confirm(id), "Pendaftaran berhasil dikonfirmasi")
  }

  const handleDelete = async () => {
    await runAction(
      () => registrationApi.remove(id),
      "Pendaftaran berhasil dihapus",
      {
        redirectTo: "/",
        requiresConfirm: true,
        confirmMessage: "Yakin ingin menghapus data pendaftaran ini?",
      }
    )
  }

  const handleDownloadLetter = async () => {
    setSaving(true)
    setError("")
    setSuccess("")

    try {
      const response = await registrationApi.downloadLetter(id)
      const blob = response.data
      
      if (!blob) {
        throw new Error("Gagal membuat surat")
      }

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url

      const status = registration?.status?.toLowerCase() || ""
      const letterType = status === "diterima" ? "penerimaan" : "penolakan"
      link.setAttribute("download", `Surat_${letterType}_${id}.pdf`)

      document.body.appendChild(link)
      link.click()
      link.parentNode.removeChild(link)
      window.URL.revokeObjectURL(url)

      setSuccess("Surat berhasil diunduh")
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal mengunduh surat"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-slate-100 min-h-screen flex items-center justify-center rounded-xl dark:bg-slate-900">
        <p className="text-slate-600">Memuat detail pendaftaran...</p>
      </div>
    )
  }

  if (error && !registration) {
    return (
      <div className="bg-slate-100 rounded-xl  min-h-screen p-8 dark:bg-slate-900">
        <Card className="max-w-2xl mx-auto shadow-md p-6 space-y-4">
          <p className="text-red-600 font-semibold">Gagal memuat data pendaftaran</p>
          <p className="text-sm text-slate-700">{error}</p>
          <div className="flex gap-3">
            <Button className="bg-blue-500 hover:bg-blue-600 text-white" onClick={fetchRegistrationDetail}>
              Coba Lagi
            </Button>
            <Button variant="outline" onClick={() => navigate(-1)}>
              Kembali
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="bg-slate-100 rounded-xl min-h-screen p-6 md:p-8 font-sans dark:bg-slate-900">
      <Card className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 p-6 md:p-10 shadow-2xl rounded-xl dark:bg-slate-800">
        <div className="flex flex-col gap-5">
          <Button
            className="bg-green-500 hover:bg-green-600 text-white font-semibold shadow-md rounded-lg"
            onClick={handleAccept}
            disabled={!isAdmin || saving}
          >
            Terima
          </Button>
          <Button
            className="bg-red-500 hover:bg-red-600 text-white font-semibold shadow-md rounded-lg"
            onClick={handleReject}
            disabled={!isAdmin || saving}
          >
            Tolak
          </Button>
          <Button
            className="bg-purple-500 hover:bg-purple-600 text-white font-semibold shadow-md rounded-lg"
            onClick={handleDownloadLetter}
            disabled={saving || !["diterima", "ditolak"].includes((registration?.status || "").toLowerCase())}
          >
            Unduh Surat
          </Button>
          <Button
            className="bg-blue-500 hover:bg-blue-600 text-white font-semibold shadow-md rounded-lg"
            onClick={handleConfirm}
            disabled={!isStudent || saving}
          >
            Konfirmasi
          </Button>
          <Button
            type="submit"
            form="registration-update-form"
            className="bg-fuchsia-500 hover:bg-fuchsia-600 text-white font-semibold shadow-md rounded-lg"
            disabled={!isStudent || saving}
          >
            Ubah
          </Button>
          <Button
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold shadow-md rounded-lg"
            onClick={handleDelete}
            disabled={!isAdmin || saving}
          >
            Hapus
          </Button>

          {(error || success) && (
            <div className="space-y-2">
              {error && <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
              {success && <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</div>}
            </div>
          )}
        </div>

        <form id="registration-update-form" className="space-y-6" onSubmit={handleUpdate}>
          <div>
            <Label htmlFor="id_pendaftaran" className="text-slate-700 font-medium">Id Pendaftaran</Label>
            <Input id="id_pendaftaran" type="text" value={registration?.id_pendaftaran || ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="id_siswa" className="text-slate-700 font-medium">Id Siswa</Label>
            <Input id="id_siswa" type="text" value={registration?.id_siswa || ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="id_jurusan" className="text-slate-700 font-medium">Id Jurusan</Label>
            <Input id="id_jurusan" type="text" value={registration?.id_jurusan || ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nama" className="text-slate-700 font-medium">Nama</Label>
            <Input id="nama" type="text" value={registration?.nama_siswa || ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="asal_sekolah" className="text-slate-700 font-medium">Asal Sekolah</Label>
            <Input id="asal_sekolah" type="text" value={registration?.asal_sekolah || ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nilai_rata" className="text-slate-700 font-medium">Nilai rata-rata</Label>
            <Input id="nilai_rata" type="number" value={registration?.nilai_rata_rata ?? ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nilai_mtk" className="text-slate-700 font-medium">Nilai Matematika</Label>
            <Input id="nilai_mtk" type="number" value={registration?.matematika ?? ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nilai_bindo" className="text-slate-700 font-medium">Nilai Bahasa Indonesia</Label>
            <Input id="nilai_bindo" type="number" value={registration?.bahasa_indonesia ?? ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nilai_bing" className="text-slate-700 font-medium">Nilai Bahasa Inggris</Label>
            <Input id="nilai_bing" type="number" value={registration?.bahasa_inggris ?? ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="nilai_ipa_ips" className="text-slate-700 font-medium">Nilai IPA/IPS</Label>
            <Input id="nilai_ipa_ips" type="number" value={registration?.kejuruan ?? ""} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="pilihan" className="text-slate-700 font-medium">Pilihlah Sekolah dan Jurusan Anda</Label>
            <Textarea
              id="pilihan"
              value={`Sekolah: ${formData.nama_sekolah || "-"}\nJurusan: ${formData.nama_jurusan || "-"}`}
              readOnly
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="nama_sekolah" className="text-slate-700 font-medium">Nama Sekolah</Label>
            <select
              id="nama_sekolah"
              name="nama_sekolah"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:bg-slate-900"
              value={selectedSchoolId}
              onChange={handleSchoolChange}
              disabled={!isStudent || saving || schoolLoading}
              required
            >
              <option value="">Pilih sekolah</option>
              {schools.map((school) => (
                <option key={school.id_sekolah} value={school.id_sekolah}>
                  {school.nama_sekolah}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="nama_jurusan" className="text-slate-700 font-medium">Nama Jurusan</Label>
            <select
              id="nama_jurusan"
              name="nama_jurusan"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:bg-slate-900"
              value={formData.nama_jurusan}
              onChange={handleInputChange}
              disabled={!isStudent || saving || jurusanLoading || !selectedSchoolId}
              required
            >
              <option value="">{selectedSchoolId ? "Pilih jurusan" : "Pilih sekolah terlebih dahulu"}</option>
              {jurusanOptions.map((jurusan) => (
                <option key={jurusan.id_jurusan} value={jurusan.nama_jurusan}>
                  {jurusan.nama_jurusan}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="tanggal_daftar" className="text-slate-700 font-medium">Tanggal Daftar</Label>
            <Input id="tanggal_daftar" type="date" value={toInputDate(registration?.tanggal_daftar)} readOnly className="mt-1" />
          </div>

          <div>
            <Label htmlFor="status" className="text-slate-700 font-medium">Status</Label>
            <Input id="status" type="text" value={registration?.status || ""} readOnly className="mt-1" />
          </div>
        </form>
      </Card>
    </div>
  )
}
