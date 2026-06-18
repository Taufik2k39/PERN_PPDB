import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import { getAuthRole, registrationApi } from "@/services/api"
import { downloadBlobFile, getFilenameFromDisposition } from "@/utils/fileDownload"

const STATUS = {
  MENUNGGU_KONFIRMASI: "menunggu konfirmasi",
  DITERIMA: "diterima",
  DITOLAK: "ditolak",
  KONFIRMASI: "konfirmasi",
  PENDING: "pending",
}

const normalizeStatus = (status) => String(status || "").trim().toLowerCase()

const isKonfirmasiStatus = (status) => {
  const normalized = normalizeStatus(status)
  return (
    normalized === STATUS.MENUNGGU_KONFIRMASI ||
    normalized === STATUS.KONFIRMASI ||
    normalized === STATUS.PENDING
  )
}

const formatDate = (value) => {
  if (!value) {
    return "-"
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

const statusBadgeClass = (status) => {
  const normalized = normalizeStatus(status)

  if (normalized === STATUS.DITERIMA) {
    return "bg-green-100 text-green-700"
  }

  if (normalized === STATUS.DITOLAK) {
    return "bg-red-100 text-red-700"
  }

  if (isKonfirmasiStatus(normalized)) {
    return "bg-purple-100 text-purple-700"
  }

  return "bg-blue-100 text-blue-700"
}

export default function Index() {
  const navigate = useNavigate()
  const location = useLocation()
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [exporting, setExporting] = useState(false)
  const role = getAuthRole()
  const isAdmin = role === "admin" || role === "administrator"
  const searchKeyword = useMemo(
    () => new URLSearchParams(location.search).get("search")?.trim() || "",
    [location.search]
  )

  useEffect(() => {
    const fetchRegistrations = async () => {
      setLoading(true)
      setError("")

      try {
        const data = await registrationApi.index(searchKeyword)
        setRegistrations(Array.isArray(data) ? data : [])
      } catch (err) {
        const message = err.response?.data?.message || err.message || "Gagal memuat data pendaftaran"
        setError(message)
        setRegistrations([])
      } finally {
        setLoading(false)
      }
    }

    fetchRegistrations()
  }, [searchKeyword])

  const stats = useMemo(() => {
    const total = registrations.length
    const konfirmasi = registrations.filter((item) => isKonfirmasiStatus(item.status)).length
    const diterima = registrations.filter(
      (item) => normalizeStatus(item.status) === STATUS.DITERIMA
    ).length
    const ditolak = registrations.filter(
      (item) => normalizeStatus(item.status) === STATUS.DITOLAK
    ).length

    return {
      setuju: total,
      konfirmasi,
      diterima,
      ditolak,
    }
  }, [registrations])

  const handleExportToExcel = async () => {
    try {
      setExporting(true)
      const response = await registrationApi.exportExcel(searchKeyword)
      const fileName = getFilenameFromDisposition(
        response.headers?.["content-disposition"],
        "data-pendaftaran.xlsx"
      )
      downloadBlobFile(response.data, fileName)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal export data pendaftaran"
      setError(message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card className="bg-gray-100 max-w-6xl min-h-screen flex flex-col gap-6 p-10 font-sans dark:bg-slate-950">
      {error && (
        <div className="rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-blue-500 text-white hover:bg-blue-600 transition">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Setuju
              <Badge className="bg-white text-blue-600 font-bold">{stats.setuju}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="bg-purple-500 text-white hover:bg-purple-600 transition">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Konfirmasi
              <Badge className="bg-white text-purple-600 font-bold">{stats.konfirmasi}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="bg-green-500 text-white hover:bg-green-600 transition">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Diterima
              <Badge className="bg-white text-green-600 font-bold">{stats.diterima}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="bg-red-500 text-white hover:bg-red-600 transition">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Ditolak
              <Badge className="bg-white text-red-600 font-bold">{stats.ditolak}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

       {/*judul tabel PPDB*/}
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Data Pendaftaran PPDB</h2>
        </div>

      {/*Tombol export data ke Excel*/}
      <div className="flex items-center justify-end mb-4">
        <Button
          size="sm"
          className="bg-green-500 hover:bg-green-600 text-white"
          onClick={handleExportToExcel}
          disabled={exporting}
        >
          {exporting ? "Mengexport..." : "Export to Excel"}
        </Button>
      </div>
      
      <Card className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Id Pendaftaran</TableHead>
              <TableHead>Id Siswa</TableHead>
              <TableHead>Id Jurusan</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Asal Sekolah</TableHead>
              <TableHead>Nama Sekolah</TableHead>
              <TableHead>Nama Jurusan</TableHead>
              <TableHead>Tanggal Daftar</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-gray-500">
                  Memuat data pendaftaran...
                </TableCell>
              </TableRow>
            )}

            {!loading && registrations.length > 0 &&
              registrations.map((registration) => (
                <TableRow key={registration.id_pendaftaran}>
                  <TableCell>{registration.id_pendaftaran}</TableCell>
                  <TableCell>{registration.id_siswa}</TableCell>
                  <TableCell>{registration.id_jurusan}</TableCell>
                  <TableCell>{registration.nama_siswa || "-"}</TableCell>
                  <TableCell>{registration.asal_sekolah || "-"}</TableCell>
                  <TableCell>{registration.nama_sekolah || "-"}</TableCell>
                  <TableCell>{registration.nama_jurusan || "-"}</TableCell>
                  <TableCell>{formatDate(registration.tanggal_daftar)}</TableCell>
                  <TableCell>
                    <Badge className={statusBadgeClass(registration.status)}>
                      {registration.status || "-"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {isAdmin ? (
                      <Button
                        size="sm"
                        className="bg-blue-500 hover:bg-blue-600 text-white"
                        onClick={() => navigate(`/registrations/${registration.id_pendaftaran}`)}
                      >
                        Lihat
                      </Button>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                </TableRow>
              ))}

            {!loading && registrations.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-gray-400">
                  Tidak ada data
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </Card>
  )
}

