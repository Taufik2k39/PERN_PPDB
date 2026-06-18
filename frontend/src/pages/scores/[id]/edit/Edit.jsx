import { useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { scoreApi } from "@/services/api"

const EMPTY_FORM = {
  matematika: "",
  bahasa_indonesia: "",
  bahasa_inggris: "",
  kejuruan: "",
  rata_rata: "",
}

const toNumber = (value) => Number(value || 0)

const calculateAverage = (values) => {
  const total =
    toNumber(values.matematika) +
    toNumber(values.bahasa_indonesia) +
    toNumber(values.bahasa_inggris) +
    toNumber(values.kejuruan)

  return Number((total / 4).toFixed(2))
}

export default function Edit() {
  const navigate = useNavigate()
  const { id } = useParams()

  const [formData, setFormData] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    const fetchScoreDetail = async () => {
      setLoading(true)
      setError("")

      try {
        const response = await scoreApi.edit(id)
        setFormData({
          matematika: response?.matematika ?? "",
          bahasa_indonesia: response?.bahasa_indonesia ?? "",
          bahasa_inggris: response?.bahasa_inggris ?? "",
          kejuruan: response?.kejuruan ?? "",
          rata_rata: response?.rata_rata ?? "",
        })
      } catch (err) {
        const message = err.response?.data?.message || err.message || "Gagal memuat data nilai"
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    fetchScoreDetail()
  }, [id])

  const averagePreview = useMemo(() => {
    const requiredValues = [
      formData.matematika,
      formData.bahasa_indonesia,
      formData.bahasa_inggris,
      formData.kejuruan,
    ]

    if (requiredValues.some((value) => value === "")) {
      return ""
    }

    return calculateAverage(formData)
  }, [formData])

  const handleInputChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const requiredValues = [
      formData.matematika,
      formData.bahasa_indonesia,
      formData.bahasa_inggris,
      formData.kejuruan,
    ]

    if (requiredValues.some((value) => value === "")) {
      setError("Semua nilai wajib diisi")
      return
    }

    setSaving(true)
    setError("")
    setSuccess("")

    try {
      await scoreApi.update(id, {
        matematika: Number(formData.matematika),
        bahasa_indonesia: Number(formData.bahasa_indonesia),
        bahasa_inggris: Number(formData.bahasa_inggris),
        kejuruan: Number(formData.kejuruan),
        rata_rata: calculateAverage(formData),
      })

      setSuccess("Data nilai berhasil diperbarui")
      setTimeout(() => {
        navigate("/students/me")
      }, 600)
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Gagal memperbarui nilai"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-600">Memuat nilai siswa...</p>
      </div>
    )
  }

  return (
    <div className="bg-slate-100 rounded-xl font-sans min-h-screen p-8 dark:bg-slate-950">
      <div className="container mx-auto p-8">
        <Card className="w-full max-w-md mx-auto shadow-md">
          <CardHeader>
            <CardTitle className="text-blue-600">
              Masukan nilai mapel anda
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-slate-700">
            {error && <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
            {success && <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700">{success}</div>}
            
            {/* Input Matematika */}
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="matematika">Matematika</Label>
                <Input
                  id="matematika"
                  name="matematika"
                  type="number"
                  placeholder="Nilai Matematika"
                  value={formData.matematika}
                  onChange={handleInputChange}
                />
              </div>

              {/* Input Bahasa Indonesia */}
              <div className="space-y-2">
                <Label htmlFor="bahasa_indonesia">Bahasa Indonesia</Label>
                <Input
                  id="bahasa_indonesia"
                  name="bahasa_indonesia"
                  type="number"
                  placeholder="Nilai Bahasa Indonesia"
                  value={formData.bahasa_indonesia}
                  onChange={handleInputChange}
                />
              </div>

              {/* Input Bahasa Inggris */}
              <div className="space-y-2">
                <Label htmlFor="bahasa_inggris">Bahasa Inggris</Label>
                <Input
                  id="bahasa_inggris"
                  name="bahasa_inggris"
                  type="number"
                  placeholder="Nilai Bahasa Inggris"
                  value={formData.bahasa_inggris}
                  onChange={handleInputChange}
                />
              </div>

              {/* Input Kejuruan */}
              <div className="space-y-2">
                <Label htmlFor="kejuruan">Kejuruan</Label>
                <Input
                  id="kejuruan"
                  name="kejuruan"
                  type="number"
                  placeholder="Nilai Kejuruan"
                  value={formData.kejuruan}
                  onChange={handleInputChange}
                />
              </div>

              {/* Input Rata-rata */}
              <div className="space-y-2">
                <Label htmlFor="rata">Rata-rata</Label>
                <Input id="rata" type="number" placeholder="Nilai Rata-rata" value={averagePreview} readOnly />
              </div>

              {/* Tombol Ubah */}
              <Button type="submit" className="w-full font-semibold" variant="outline" disabled={saving}>
                {saving ? "Menyimpan..." : "Ubah"}
              </Button>
              <Button type="button" className="w-full" onClick={() => navigate("/students/me")}>Kembali</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
