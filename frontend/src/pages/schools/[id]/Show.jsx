"use client"

import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { pathwayApi, schoolApi } from "@/services/api"

export default function Show() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [school, setSchool] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [isDeletingSchool, setIsDeletingSchool] = useState(false)
  const [deletingJurusanId, setDeletingJurusanId] = useState(null)

  const fetchSchoolDetail = useCallback(async () => {
    if (!id) {
      setError("ID sekolah tidak ditemukan pada URL")
      setLoading(false)
      return
    }

    setLoading(true)
    setError("")

    try {
      const data = await schoolApi.show(id)
      setSchool(data)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat detail sekolah"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [id])

  const handleDeleteJurusan = useCallback(async (id_jurusan) => {
    const confirmed = window.confirm("Yakin ingin menghapus jurusan ini?")
    if (!confirmed) {
      return
    }

    try {
      setDeletingJurusanId(id_jurusan)
      await pathwayApi.remove(id_jurusan)
      await fetchSchoolDetail()
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal menghapus jurusan"
      window.alert(message)
    } finally {
      setDeletingJurusanId(null)
    }
  }, [fetchSchoolDetail])

  const handleDeleteSchool = useCallback(async (id_sekolah) => {
    if (!id_sekolah) {
      window.alert("ID sekolah tidak valid")
      return
    }

    const confirmed = window.confirm("Yakin ingin menghapus sekolah ini?")
    if (!confirmed) {
      return
    }

    try {
      setIsDeletingSchool(true)
      await schoolApi.remove(id_sekolah)
      navigate("/schools")
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal menghapus sekolah"
      window.alert(message)
    } finally {
      setIsDeletingSchool(false)
    }
  }, [navigate])

  useEffect(() => {
    const timerId = setTimeout(() => {
      fetchSchoolDetail()
    }, 0)

    return () => clearTimeout(timerId)
  }, [fetchSchoolDetail])

  if (loading) {
    return (
      <div className="bg-slate-100 min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat profile sekolah...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-slate-100 min-h-screen p-8">
        <Card className="max-w-2xl mx-auto shadow-md">
          <CardHeader>
            <CardTitle className="text-red-600">Gagal memuat data sekolah</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-700">{error}</p>
            <div className="flex gap-3">
              <Button className="bg-blue-500 hover:bg-blue-600 text-white" onClick={fetchSchoolDetail}>
                Coba Lagi
              </Button>
              <Button variant="outline" onClick={() => navigate(-1)}>
                Kembali
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const jurusanList = school?.jurusan || []

  return (
    <div className="font-sans min-h-screen">
      <div className="container mx-auto p-8 space-y-8">

        {/* Card Profile Sekolah */}
        <Card className="w-full max-w-5xl mx-auto shadow-md">
          <CardHeader className="flex items-center">
            <CardTitle className="text-blue-700 text-lg font-semibold">Profile Sekolah</CardTitle>
            {/*Tombol Edit sekolah diposisi kanan*/}
            <Button className="bg-blue-500 hover:bg-blue-600 text-white ml-auto" 
            onClick={() => navigate(`/schools/${school?.id_sekolah}/edit`)}>
              Edit Sekolah
            </Button>
            {/*Tombol Hapus sekolah diposisi kanan*/}
            <Button className="bg-red-500 hover:bg-red-600 text-white ml-2" 
            disabled={isDeletingSchool}
            onClick={() => handleDeleteSchool(school?.id_sekolah)}>
              {isDeletingSchool ? "Menghapus..." : "Hapus Sekolah"}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Label htmlFor="idSekolah">Id Sekolah</Label>
              <Input id="idSekolah" value={school?.id_sekolah || ""} readOnly />
            </div>

            <div className="mb-4">
              <Label htmlFor="NPSN">NPSN</Label>
              <Input id="NPSN" value={school?.NPSN || ""} readOnly/>
            </div>
            
            <div className="mb-4">
              <Label htmlFor="namaSekolah">Nama Sekolah</Label>
              <Input id="namaSekolah" value={school?.nama_sekolah || ""} readOnly />
            </div>

            <div className="mb-4">
              <Label htmlFor="alamat">Alamat</Label>
              <Input id="alamat" value={school?.alamat || ""} readOnly />
            </div>

            <div className="mb-6">
              <Label htmlFor="kepalaSekolah">Kepala Sekolah</Label>
              <Input id="kepalaSekolah" value={school?.kepala_sekolah || ""} readOnly />
            </div>
          </CardContent>
        </Card>

        {/* Card Jurusan Tersedia */}
        <Card className="w-full max-w-5xl mx-auto shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-700">Jurusan Tersedia dari Sekolah</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Tombol Aksi */}
            <div className="flex gap-4 mb-6">
              {/* Tombol Tambah Jurusan */}
              <Button
              className="mb-6 bg-green-500 hover:bg-green-600 text-white"
              onClick={() => navigate("/pathways/create")}
              >
              Tambah Jurusan
              </Button>
              
            </div>

            {/* Input ID Sekolah */}
            <div className="flex items-center gap-4 mb-6">
              <Label htmlFor="idSekolahJurusan">Id Sekolah Anda:</Label>
              <Input id="idSekolahJurusan" value={school?.id_sekolah || ""} readOnly />
            </div>

            {/* Tabel Jurusan */}
            <Table>
              <TableHeader>
                <TableRow className="bg-blue-500">
                  <TableHead>ID Jurusan</TableHead>
                  <TableHead>Nama Jurusan</TableHead>
                  <TableHead>Kuota</TableHead>
                  <TableHead>Aksi (HAPUS/UBAH)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jurusanList.length > 0 ? (
                  jurusanList.map((jurusan) => (
                    <TableRow key={jurusan.id_jurusan}>
                      <TableCell>{jurusan.id_jurusan}</TableCell>
                      <TableCell>{jurusan.nama_jurusan}</TableCell>
                      <TableCell>{jurusan.kuota ?? 0}</TableCell>
                      <TableCell>
                        <Button 
                          className="bg-red-500 hover:bg-red-600 text-white"
                          disabled={deletingJurusanId === jurusan.id_jurusan}
                          onClick={() => handleDeleteJurusan(jurusan.id_jurusan)}
                        >
                          {deletingJurusanId === jurusan.id_jurusan ? "Menghapus..." : "Hapus"}
                        </Button>
                        <Button className="bg-blue-500 hover:bg-blue-600 text-white" 
                        onClick={() => {
                        if (!jurusan?.id_jurusan) {
                        window.alert("Belum ada jurusan untuk diubah")
                        return
                        }
                        navigate(`/pathways/${jurusan.id_jurusan}/edit`)
                        }}
                      >
                       Ubah Jurusan
                      </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-slate-500">
                      Belum ada jurusan aktif untuk sekolah ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
