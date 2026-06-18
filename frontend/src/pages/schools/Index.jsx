"use client"

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import { schoolApi } from "@/services/api"
import { useNavigate } from "react-router-dom"
import { downloadBlobFile, getFilenameFromDisposition } from "@/utils/fileDownload"

export default function Index() {
  const navigate = useNavigate()

  const [stats, setStats] = useState({
    total_sekolah: 0,
    kepala_sekolah_aktif: 0,
    belum_lengkap: 0
  })
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const data = await schoolApi.indexWithStats()
        setStats(data.stats)
        setSchools(data.sekolah)
        setError(null)
      } catch (err) {
        console.error("Error fetching schools:", err)
        setError(err.message || "Gagal mengambil data sekolah")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <Card className="bg-slate-100 max-w-6xl min-h-screen flex flex-col gap-6 p-10 font-sans">
        <p className="text-center text-gray-600">Loading...</p>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className=" max-w-6xl min-h-screen flex flex-col gap-6 p-10 font-sans">
        <p className="text-center text-red-600">Error: {error}</p>
      </Card>
    )
  }

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const response = await schoolApi.exportExcel()
      const fileName = getFilenameFromDisposition(
        response.headers?.["content-disposition"],
        "data-sekolah.xlsx"
      )
      downloadBlobFile(response.data, fileName)
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Gagal export data sekolah")
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card className="bg-slate-100 rounded-xl max-w-6xl min-h-screen flex flex-col gap-6 p-10 font-sans dark:bg-slate-950">
      
      {/* Statistik ringkas */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="bg-blue-500 text-white">
          <CardHeader>
            <CardTitle>Total Sekolah</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.total_sekolah}</p>
          </CardContent>
        </Card>

        <Card className="bg-green-500 text-white">
          <CardHeader>
            <CardTitle>Kepala Sekolah Aktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.kepala_sekolah_aktif}</p>
          </CardContent>
        </Card>

        <Card className="bg-red-500 text-white">
          <CardHeader>
            <CardTitle>Belum Lengkap Data</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.belum_lengkap}</p>
          </CardContent>
        </Card>
      </div>

      {/* Judul Halaman */}
      <h1 className="text-2xl font-bold mb-6">Index Sekolah</h1>
      {/* Tombol Tambah Sekolah */}
      <Button
        className="mb-4 bg-blue-500 hover:bg-blue-600 text-white"
        onClick={() => navigate("/schools/create")}
      >
        Tambah Sekolah
      </Button>

      {/*Tombol export data ke Excel*/}
      <div className="flex items-center justify-end mb-4">
        <Button
          size="sm"
          className="bg-green-500 hover:bg-green-600 text-white"
          onClick={handleExportToExcel}
          disabled={exporting}
        >
          {exporting ? "Mengexport..." : "Export ke Excel"}
        </Button>
      </div>

      {/* Tabel Data Sekolah */}
      <Card className="bg-white shadow rounded-lg dark:bg-slate-800">
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Id Sekolah</TableHead>
                <TableHead>NPSN</TableHead>
                <TableHead>Nama Sekolah</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Kepala Sekolah</TableHead>
                <TableHead>Aksi (LIHAT)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schools.length > 0 ? (
                schools.map((school) => (
                  <TableRow key={school.id_sekolah}>
                    <TableCell>{school.id_sekolah}</TableCell>
                    <TableCell>{school.NPSN}</TableCell>
                    <TableCell>{school.nama_sekolah}</TableCell>
                    <TableCell>{school.alamat || "-"}</TableCell>
                    <TableCell>{school.kepala_sekolah || "-"}</TableCell>
                    <TableCell>
                      <Button 
                        className="bg-blue-500 hover:bg-blue-600 text-white"
                        onClick={() => navigate(`/schools/${school.id_sekolah}`)}
                      >
                        Lihat
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan="5" className="text-center text-gray-500">
                    Tidak ada data sekolah
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Card>
  )
}
