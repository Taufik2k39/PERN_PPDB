"use client"

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { pathwayApi, schoolApi } from "@/services/api"
import { useNavigate } from "react-router-dom"


export default function Create() {
  const [namaJurusan, setNamaJurusan] = useState("")
  const [kuota, setKuota] = useState("")
  const [idSekolah, setIdSekolah] = useState("")
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchingSchools, setFetchingSchools] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const navigate = useNavigate()

  useEffect(() => {
    const fetchSchools = async () => {
      setFetchingSchools(true)
      try {
        const data = await schoolApi.index()
        setSchools(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err?.response?.data?.message || "Gagal memuat daftar sekolah")
      } finally {
        setFetchingSchools(false)
      }
    }

    fetchSchools()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    if (!idSekolah) {
      setError("Sekolah wajib dipilih")
      setLoading(false)
      return
    }

    if (!namaJurusan.trim()) {
      setError("Nama jurusan wajib diisi")
      setLoading(false)
      return
    }

    try {
      await pathwayApi.create({
        id_sekolah: Number(idSekolah),
        nama_jurusan: namaJurusan.trim(),
        kuota: kuota === "" ? null : Number(kuota),
      })
      setSuccess("Jurusan berhasil ditambahkan")
      setTimeout(() => navigate("/pathways"), 1000)
    } catch (err) {
      setError(err?.response?.data?.message || "Gagal menambah jurusan")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-slate-100 font-sans min-h-screen flex items-center justify-center rounded-2xl dark:bg-slate-900">
      <div className="container mx-auto p-8">
        <Card className="bg-white rounded-lg shadow-md max-w-md mx-auto dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-blue-600 text-center">Input Data Jurusan</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <Label htmlFor="idSekolah" className="text-slate-700">Sekolah</Label>
                <select
                  id="idSekolah"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:bg-slate-900"
                  value={idSekolah}
                  onChange={(e) => setIdSekolah(e.target.value)}
                  required
                  disabled={fetchingSchools || loading}
                >
                  <option value="">Pilih sekolah</option>
                  {schools.map((school) => (
                    <option key={school.id_sekolah} value={school.id_sekolah}>
                      {school.nama_sekolah}
                    </option>
                  ))}
                </select>
              </div>

              {/* Input Nama Jurusan */}
              <div className="mb-4">
                <Label htmlFor="namaJurusan" className="text-slate-700">Nama Jurusan</Label>
                <Input
                  id="namaJurusan"
                  placeholder="Masukkan nama jurusan"
                  value={namaJurusan}
                  onChange={(e) => setNamaJurusan(e.target.value)}
                  required
                />
              </div>

              {/* Input Kuota */}
              <div className="mb-4">
                <Label htmlFor="kuota" className="text-slate-700">Kuota</Label>
                <Input
                  id="kuota"
                  type="number"
                  placeholder="Masukkan jumlah kuota"
                  value={kuota}
                  onChange={(e) => setKuota(e.target.value)}
                  min={0}
                />
              </div>

              {error && <div className="text-red-500 mb-2 text-sm">{error}</div>}
              {success && <div className="text-green-600 mb-2 text-sm">{success}</div>}

              {/* Tombol Simpan */}
              <Button
                className="w-full bg-blue-500 hover:bg-blue-600 text-white"
                type="submit"
                disabled={loading || fetchingSchools || schools.length === 0}
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
