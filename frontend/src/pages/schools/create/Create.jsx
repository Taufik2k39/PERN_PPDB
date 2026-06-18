"use client"

import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { schoolApi } from "@/services/api"

export default function Create() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    NPSN: "",
    nama_sekolah: "",
    alamat: "",
    kepala_sekolah: "",
  })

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
    setLoading(true)

    try {
      if (!formData.nama_sekolah.trim()) {
        setError("Nama sekolah wajib diisi")
        setLoading(false)
        return
      }

      if (formData.NPSN.toString().trim() === "" || Number.isNaN(Number(formData.NPSN))) {
        setError("NPSN wajib diisi dengan angka yang valid")
        setLoading(false)
        return
      }

      await schoolApi.create({
        ...formData,
        NPSN: Number(formData.NPSN),
      })
      navigate("/schools")
    } catch (err) {
      setError(err.response?.data?.message || "Terjadi kesalahan saat menyimpan data")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="bg-slate-100 font-sans min-h-screen flex items-center justify-center rounded-2xl dark:bg-slate-900">
      <div className="container mx-auto p-8 grid grid-cols-2 gap-6">
        
        {/* Bagian Kiri: Form Input */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">Pengisian Data Sekolah</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
            {/* Input NPSN */}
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
              {/* Input Nama Sekolah */}
              <div className="mb-4">
                <Label htmlFor="nama_sekolah" className="text-slate-700">Nama Sekolah</Label>
                <Input 
                  id="nama_sekolah" 
                  placeholder="Masukkan nama sekolah"
                  value={formData.nama_sekolah}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Input Alamat */}
              <div className="mb-4">
                <Label htmlFor="alamat" className="text-slate-700">Alamat</Label>
                <Input 
                  id="alamat" 
                  placeholder="Masukkan alamat sekolah"
                  value={formData.alamat}
                  onChange={handleChange}
                />
              </div>

              {/* Input Kepala Sekolah */}
              <div className="mb-4">
                <Label htmlFor="kepala_sekolah" className="text-slate-700">Kepala Sekolah</Label>
                <Input 
                  id="kepala_sekolah" 
                  placeholder="Masukkan nama kepala sekolah"
                  value={formData.kepala_sekolah}
                  onChange={handleChange}
                />
              </div>

              {/* Tombol Simpan */}
              <Button 
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-white"
                disabled={loading}
              >
                {loading ? "Menyimpan..." : "Simpan"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Bagian Kanan: Informasi & Ilustrasi */}
        <Card className="bg-blue-500 text-white flex flex-col items-center justify-center">
          <CardContent className="flex flex-col items-center">
            <p className="text-lg font-semibold mb-4">Silahkan Isi profile sekolah Anda!</p>
            <p className="text-sm">Pastikan data yang Anda masukkan sudah benar sebelum disimpan.</p>
            <p className="text-sm mt-2">Anda dapat mengubah data ini kapan saja setelah disimpan.</p>
            <p className="text-sm mt-2">Semangat mengelola sekolah Anda!</p>
          </CardContent>
        </Card>  
      </div>
    </Card>
  )
}
