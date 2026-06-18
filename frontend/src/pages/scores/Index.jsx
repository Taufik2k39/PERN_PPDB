import { useState, useEffect } from "react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { scoreApi } from "@/services/api"
import { Button } from "@/components/ui/button"
import { downloadBlobFile, getFilenameFromDisposition } from "@/utils/fileDownload"

export default function Index() {
  const [data, setData] = useState({ statistics: { totalData: 0, rataRataUmum: 0, nilaiTertinggi: 0 }, items: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const fetchScores = async () => {
      try {
        setLoading(true)
        const response = await scoreApi.index()
        setData(response)
        setError(null)
      } catch (err) {
        console.error("Error fetching scores:", err)
        setError(err.response?.data?.message || "Gagal memuat data nilai ujian")
        setData({ statistics: { totalData: 0, rataRataUmum: 0, nilaiTertinggi: 0 }, items: [] })
      } finally {
        setLoading(false)
      }
    }

    fetchScores()
  }, [])

  const formatDate = (dateString) => {
    if (!dateString) return "-"
    const date = new Date(dateString)
    return date.toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" })
  }

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const response = await scoreApi.exportExcel()
      const fileName = getFilenameFromDisposition(
        response.headers?.["content-disposition"],
        "data-nilai.xlsx"
      )
      downloadBlobFile(response.data, fileName)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal export data nilai"
      setError(message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="bg-slate-100 rounded-xl p-6 space-y-6 dark:bg-slate-950 font-sans ">
      {/* Statistik ringkas */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-blue-500 text-white shadow">
          <CardHeader>
            <CardTitle>Total Data Nilai</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{data.statistics.totalData}</p>
          </CardContent>
        </Card>

        <Card className="bg-green-500 text-white shadow">
          <CardHeader>
            <CardTitle>Rata-rata Umum</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{data.statistics.rataRataUmum}</p>
          </CardContent>
        </Card>

        <Card className="bg-purple-500 text-white shadow">
          <CardHeader>
            <CardTitle>Nilai Tertinggi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{data.statistics.nilaiTertinggi}</p>
          </CardContent>
        </Card>
      </div>

      {/* Judul Halaman */}
      <h1 className="text-2xl font-bold">Index Nilai Ujian</h1>
      <Separator />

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

      {/* Error Alert */}
      {error && (
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <p className="text-red-700">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && (
        <Card className="shadow">
          <CardContent className="pt-6">
            <p className="text-center text-gray-500">Memuat data nilai ujian...</p>
          </CardContent>
        </Card>
      )}

      {/* Tabel Data Nilai Ujian */}
      {!loading && (
        <Card className="shadow">
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Id Nilai</TableHead>
                  <TableHead>Id Siswa</TableHead>
                  <TableHead>NISN</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Tempat Lahir</TableHead>
                  <TableHead>Tanggal Lahir</TableHead>
                  <TableHead>Alamat</TableHead>
                  <TableHead>Matematika</TableHead>
                  <TableHead>B. Indonesia</TableHead>
                  <TableHead>B. Inggris</TableHead>
                  <TableHead>Kejuruan</TableHead>
                  <TableHead>Rata-rata</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length > 0 ? (
                  data.items.map((score) => (
                    <TableRow key={score.id_nilai}>
                      <TableCell>{score.id_nilai}</TableCell>
                      <TableCell>{score.id_siswa}</TableCell>
                      <TableCell>{score.nisn}</TableCell>
                      <TableCell>{score.nama}</TableCell>
                      <TableCell>{score.tempat_lahir}</TableCell>
                      <TableCell>{formatDate(score.tanggal_lahir)}</TableCell>
                      <TableCell className="max-w-xs truncate">{score.alamat}</TableCell>
                      <TableCell className="text-center">{score.matematika}</TableCell>
                      <TableCell className="text-center">{score.bahasa_indonesia}</TableCell>
                      <TableCell className="text-center">{score.bahasa_inggris}</TableCell>
                      <TableCell className="text-center">{score.kejuruan}</TableCell>
                      <TableCell className="text-center font-semibold">{score.rata_rata}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center text-gray-500 py-6">
                      Tidak ada data nilai ujian
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
