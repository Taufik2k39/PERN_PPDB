"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table"
import { studentApi, getAuthRole } from "@/services/api"
import { downloadBlobFile, getFilenameFromDisposition } from "@/utils/fileDownload"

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

const formatDate = (value) => {
  if (!value) {
    return "-"
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString("id-ID")
}

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "-"
  }

  return value
}

export default function Index() {
  const navigate = useNavigate()
  const location = useLocation()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  // Check role authorization
  useEffect(() => {
    const role = getAuthRole()
    const isAdmin = role === "admin" || role === "administrator"
    const isStudent = role === "siswa"

    if (!isAdmin && !isStudent) {
      navigate("/students/login")
    }
  }, [navigate])

  const searchKeyword = useMemo(
    () => new URLSearchParams(location.search).get("search")?.trim() || "",
    [location.search]
  )

  const fetchStudents = useCallback(async (keyword = "") => {
    setLoading(true)
    setError("")

    try {
      const data = await studentApi.list(keyword)
      setStudents(Array.isArray(data) ? data : [])
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat data siswa"
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchStudents(searchKeyword)
    }, 0)

    return () => clearTimeout(timeoutId)
  }, [fetchStudents, searchKeyword])

  const handleShowStudent = async (id) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setSelectedStudent(null)

    try {
      const data = await studentApi.show(id)
      setSelectedStudent(data)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memuat detail siswa"
      setError(message)
      setDetailOpen(false)
    } finally {
      setDetailLoading(false)
    }
  }

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const response = await studentApi.exportExcel(searchKeyword)
      const fileName = getFilenameFromDisposition(
        response.headers?.["content-disposition"],
        "data-siswa.xlsx"
      )
      downloadBlobFile(response.data, fileName)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal export data siswa"
      setError(message)
    } finally {
      setExporting(false)
    }
  }

  const stats = useMemo(() => {
    const total = students.length
    const totalAverage = students.reduce((acc, item) => acc + Number(item.nilai_rata_rata || 0), 0)
    const avgScore = total > 0 ? Number((totalAverage / total).toFixed(2)) : 0

    const completeDocuments = students.filter(
      (item) => Boolean(item.sertifikat) && Boolean(item.file_ijazah)
    ).length

    return {
      total,
      avgScore,
      completeDocuments,
      incompleteDocuments: total - completeDocuments,
    }
  }, [students])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat data siswa...</p>
      </div>
    )
  }

  return (
    <div className="bg-gray-100 rounded-xl p-6 min-h-screen dark:bg-slate-950">
      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-2 xl:grid-cols-4">
        <Card className="bg-blue-500 text-white">
          <CardHeader>
            <CardTitle>Total Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.total}</p>
          </CardContent>
        </Card>

        <Card className="bg-green-500 text-white">
          <CardHeader>
            <CardTitle>Nilai Rata-rata</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.avgScore}</p>
          </CardContent>
        </Card>

        <Card className="bg-indigo-500 text-white">
          <CardHeader>
            <CardTitle>Dokumen Lengkap</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.completeDocuments}</p>
          </CardContent>
        </Card>

        <Card className="bg-rose-500 text-white">
          <CardHeader>
            <CardTitle>Belum Lengkap</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold">{stats.incompleteDocuments}</p>
          </CardContent>
        </Card>
      </div>

      <h1 className="text-2xl font-bold mb-6">Index Siswa</h1>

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

      <Card className="bg-white shadow rounded-lg overflow-x-auto dark:bg-slate-800">
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-200 dark:bg-slate-700">
                <TableHead>Foto Siswa</TableHead>
                <TableHead>Id Siswa</TableHead>
                <TableHead>NISN</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Tempat Lahir</TableHead>
                <TableHead>Tanggal Lahir</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>No HP</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Asal Sekolah</TableHead>
                <TableHead>Tahun Lulus</TableHead>
                <TableHead>Nomor Ijazah</TableHead>
                <TableHead>Nilai Rata-rata</TableHead>
                <TableHead>Ortu</TableHead>
                <TableHead>Pekerjaan Ortu</TableHead>
                <TableHead>Sertifikat</TableHead>
                <TableHead>Ijazah</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {students.length === 0 && (
                <TableRow>
                  <TableCell colSpan={18} className="text-center text-gray-500">
                    {searchKeyword ? "Data siswa tidak ditemukan" : "Tidak ada data siswa"}
                  </TableCell>
                </TableRow>
              )}

              {students.map((student) => {
                const photoUrl = getAssetUrl(student.foto_siswa)
                const sertifikatUrl = getAssetUrl(student.sertifikat)
                const ijazahUrl = getAssetUrl(student.file_ijazah)

                return (
                  <TableRow key={student.id_siswa}>
                    <TableCell>
                      <div className="h-12 w-12 overflow-hidden rounded bg-slate-200 flex items-center justify-center">
                        {photoUrl ? (
                          <img src={photoUrl} alt={`Foto ${student.nama || "siswa"}`} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs text-slate-500">Foto</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{displayValue(student.id_siswa)}</TableCell>
                    <TableCell>{displayValue(student.nisn)}</TableCell>
                    <TableCell>{displayValue(student.nama)}</TableCell>
                    <TableCell>{displayValue(student.tempat_lahir)}</TableCell>
                    <TableCell>{formatDate(student.tanggal_lahir)}</TableCell>
                    <TableCell>{displayValue(student.alamat)}</TableCell>
                    <TableCell>{displayValue(student.nomor_hp)}</TableCell>
                    <TableCell>{displayValue(student.email)}</TableCell>
                    <TableCell>{displayValue(student.asal_sekolah)}</TableCell>
                    <TableCell>{displayValue(student.tahun_lulus)}</TableCell>
                    <TableCell>{displayValue(student.no_ijazah)}</TableCell>
                    <TableCell>{displayValue(student.nilai_rata_rata)}</TableCell>
                    <TableCell>{displayValue(student.ortu)}</TableCell>
                    <TableCell>{displayValue(student.pekerjaan_ortu)}</TableCell>
                    <TableCell>
                      {sertifikatUrl ? (
                        <a href={sertifikatUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                          Lihat
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {ijazahUrl ? (
                        <a href={ijazahUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                          Lihat
                        </a>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" onClick={() => handleShowStudent(student.id_siswa)}>
                        Lihat
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Siswa</DialogTitle>
            <DialogDescription>
              Data ini diambil dari endpoint detail siswa admin.
            </DialogDescription>
          </DialogHeader>

          {detailLoading && <p className="text-sm text-slate-600">Memuat detail siswa...</p>}

          {!detailLoading && selectedStudent && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <p><span className="font-semibold">ID:</span> {displayValue(selectedStudent.id_siswa)}</p>
              <p><span className="font-semibold">NISN:</span> {displayValue(selectedStudent.nisn)}</p>
              <p><span className="font-semibold">Nama:</span> {displayValue(selectedStudent.nama)}</p>
              <p><span className="font-semibold">Email:</span> {displayValue(selectedStudent.email)}</p>
              <p><span className="font-semibold">No HP:</span> {displayValue(selectedStudent.nomor_hp)}</p>
              <p><span className="font-semibold">Tempat/Tanggal Lahir:</span> {displayValue(selectedStudent.tempat_lahir)} / {formatDate(selectedStudent.tanggal_lahir)}</p>
              <p><span className="font-semibold">Alamat:</span> {displayValue(selectedStudent.alamat)}</p>
              <p><span className="font-semibold">Asal Sekolah:</span> {displayValue(selectedStudent.asal_sekolah)}</p>
              <p><span className="font-semibold">Tahun Lulus:</span> {displayValue(selectedStudent.tahun_lulus)}</p>
              <p><span className="font-semibold">Nomor Ijazah:</span> {displayValue(selectedStudent.no_ijazah)}</p>
              <p><span className="font-semibold">Nilai Rata-rata:</span> {displayValue(selectedStudent.nilai_rata_rata)}</p>
              <p><span className="font-semibold">Ortu:</span> {displayValue(selectedStudent.ortu)}</p>
              <p><span className="font-semibold">Pekerjaan Ortu:</span> {displayValue(selectedStudent.pekerjaan_ortu)}</p>
              <p className="md:col-span-2"><span className="font-semibold">Nilai Ujian:</span> {selectedStudent.nilai_ujian ? displayValue(selectedStudent.nilai_ujian.rata_rata) : "Belum ada"}</p>
            </div>
          )}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </div>
  )
}
