"use client"
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { schoolApi } from "@/services/api"

export default function Edit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    NPSN: "",
    nama_sekolah: "",
    alamat: "",
    kepala_sekolah: "",
  })

  useEffect(() => {
    const fetchSchool = async () => {
      try {
        const data = await schoolApi.edit(id)
        setFormData({
          NPSN: data.NPSN ?? "",
          nama_sekolah: data.nama_sekolah || "",
          alamat: data.alamat || "",
          kepala_sekolah: data.kepala_sekolah || "",
        })
      } catch (err) {
        setError(err.response?.data?.message || "Gagal memuat data sekolah")
      } finally {
        setLoading(false)
      }
    }

    fetchSchool()
  }, [id])

  const handleChange = (e) => {
    const { id, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)

    try {
      if (!formData.nama_sekolah.trim()) {
        setError("Nama sekolah wajib diisi")
        setSubmitting(false)
        return
      }

      if (formData.NPSN.toString().trim() === "" || Number.isNaN(Number(formData.NPSN))) {
        setError("NPSN wajib diisi dengan angka yang valid")
        setSubmitting(false)
        return
      }

      await schoolApi.update(id, {
        ...formData,
        NPSN: Number(formData.NPSN),
      })
      navigate(`/schools/${id}`)
    } catch (err) {
      setError(err.response?.data?.message || "Terjadi kesalahan saat mengubah data")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-slate-100 font-sans min-h-screen flex items-center justify-center">
        <div className="text-gray-600">Memuat data...</div>
      </div>
    )
  }

  return (
    // tampilan form edit sekolah dengan dua kolom, kiri untuk form input dan kanan untuk informasi & ilustrasi
    <div className="bg-slate-100 rounded-xl font-sans min-h-screen col-end-1 flex items-center justify-center p-10 dark:bg-slate-950">
      <div className="container mx-auto p-10 grid grid-cols-2 gap-7">
        
        {/* Bagian Kiri: Form Input */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">Ubah Data Sekolah</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <Label htmlFor="NPSN">NPSN</Label>
                <Input 
                  id="NPSN" 
                  type="number"
                  step="1"
                  min="0"
                  placeholder="Masukkan NPSN sekolah"
                  value={formData.NPSN}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-4">
                <Label htmlFor="nama_sekolah">Nama Sekolah</Label>
                <Input 
                  id="nama_sekolah" 
                  placeholder="Masukkan nama sekolah"
                  value={formData.nama_sekolah}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-4">
                <Label htmlFor="alamat">Alamat</Label>
                <Input 
                  id="alamat" 
                  placeholder="Masukkan alamat sekolah"
                  value={formData.alamat}
                  onChange={handleChange}
                />
              </div>

              <div className="mb-4">
                <Label htmlFor="kepala_sekolah">Kepala Sekolah</Label>
                <Input 
                  id="kepala_sekolah" 
                  placeholder="Masukkan nama kepala sekolah"
                  value={formData.kepala_sekolah}
                  onChange={handleChange}
                />
              </div>

              <Button 
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-white"
                disabled={submitting}
              >
                {submitting ? "Mengubah..." : "Ubah"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Bagian Kanan: Informasi & Ilustrasi */}
        <Card className="bg-blue-400 text-white flex flex-col items-center justify-center">
          <CardContent className="flex flex-col items-center">
            <p className="text-lg font-semibold mb-4">
              Silahkan Ubah profile sekolah Anda!
            </p>
            <p>
              Pastikan data yang Anda masukkan benar dan sesuai dengan informasi sekolah Anda. Data yang akurat akan membantu calon siswa dan orang tua dalam memilih sekolah yang tepat sesuai kebutuhan mereka.
            </p>
            
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
