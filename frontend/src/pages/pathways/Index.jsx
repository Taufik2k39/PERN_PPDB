"use client"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { useEffect, useState } from "react"
import { pathwayApi } from "@/services/api"
import { Button } from "@/components/ui/button"
import { downloadBlobFile, getFilenameFromDisposition } from "@/utils/fileDownload"

export default function Index() {
  const [jurusan, setJurusan] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    pathwayApi.index()
      .then((data) => {
        setJurusan(data)
        setLoading(false)
      })
      .catch(() => {
        setError("Gagal memuat data jurusan")
        setLoading(false)
      })
  }, [])

  // Statistik
  const totalJurusan = jurusan.length
  const totalKuota = jurusan.reduce((sum, j) => sum + (j.kuota || 0), 0)
  const kuotaTerisi = 0 
  const kuotaTersedia = totalKuota - kuotaTerisi

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const response = await pathwayApi.exportExcel()
      const fileName = getFilenameFromDisposition(
        response.headers?.["content-disposition"],
        "data-jurusan.xlsx"
      )
      downloadBlobFile(response.data, fileName)
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Gagal export data jurusan")
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="bg-slate-100 rounded-xl p-6 min-h-screen dark:bg-slate-950 font-sans">
      {/* Statistik ringkas */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="bg-blue-500 text-white">
          <CardHeader>
            <CardTitle>Total Jurusan</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{totalJurusan}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-500 text-white">
          <CardHeader>
            <CardTitle>Kuota Terisi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{kuotaTerisi}</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-500 text-white">
          <CardHeader>
            <CardTitle>Kuota Tersedia</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{kuotaTersedia}</p>
          </CardContent>
        </Card>
      </div>

      {/* Judul Halaman */}
      <h1 className="text-2xl font-bold mb-6">Index Jurusan</h1>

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

      {/* Error/Loading */}
      {loading && <div>Memuat data...</div>}
      {error && <div className="text-red-500 mb-4">{error}</div>}

      {/* Tabel Data Jurusan */}
      <Card className="bg-white shadow rounded-lg dark:bg-slate-800">
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-200 dark:bg-slate-700">
                <TableHead>Id Jurusan</TableHead>
                <TableHead>Id Sekolah</TableHead>
                <TableHead>Nama Jurusan</TableHead>
                <TableHead>Kuota</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jurusan.map((j) => (
                <TableRow key={j.id_jurusan}>
                  <TableCell>{j.id_jurusan}</TableCell>
                  <TableCell>{j.id_sekolah}</TableCell>
                  <TableCell>{j.nama_jurusan}</TableCell>
                  <TableCell>{j.kuota}</TableCell>
                </TableRow>
              ))}
              {jurusan.length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">Tidak ada data jurusan</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
