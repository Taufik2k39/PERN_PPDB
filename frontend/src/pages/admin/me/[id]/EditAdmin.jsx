import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { adminApi, resolveAssetUrl } from "@/services/api"

const normalizeAdminPayload = (payload) => payload?.data ?? payload?.admin ?? payload
const DEFAULT_ADMIN_PHOTO = "https://via.placeholder.com/150"

export default function EditAdmin() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [admin, setAdmin] = useState(null)
  const [formData, setFormData] = useState({
    nama_admin: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "",
    foto_admin: "",
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [localPhotoPreview, setLocalPhotoPreview] = useState("")

  const previewSrc =
    localPhotoPreview ||
    resolveAssetUrl(formData.foto_admin || admin?.foto_admin) ||
    DEFAULT_ADMIN_PHOTO

  useEffect(() => {
    let isMounted = true

    const fetchAdminData = async () => {
      if (!id) {
        setError("ID admin tidak valid")
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)
        setSuccess(null)

        const response = await adminApi.show(id)
        if (!isMounted) {
          return
        }

        const data = normalizeAdminPayload(response)
        if (!data || !data.id_admin) {
          throw new Error("Data admin tidak valid")
        }

        setAdmin(data)
        setFormData({
          nama_admin: data.nama_admin || "",
          username: data.username || "",
          email: data.email || "",
          password: "",
          confirmPassword: "",
          role: data.role || "",
          foto_admin: data.foto_admin || "",
        })
      } catch (err) {
        if (!isMounted) {
          return
        }
        setError(err.response?.data?.message || err.message || "Gagal mengambil data admin")
        console.error("Error fetching admin data:", err)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchAdminData()

    return () => {
      isMounted = false
    }
  }, [id])

  const handleInputChange = (e) => {
    const { name, value, files } = e.target

    if (name === "foto_admin_file") {
      const file = files?.[0] || null
      setSelectedPhotoFile(file)

      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }

      if (file) {
        const objectUrl = URL.createObjectURL(file)
        setLocalPhotoPreview(objectUrl)
      } else {
        setLocalPhotoPreview("")
      }

      return
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  useEffect(() => {
    return () => {
      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }
    }
  }, [localPhotoPreview])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (formData.password && formData.password !== formData.confirmPassword) {
      setError("Konfirmasi password tidak sesuai")
      return
    }

    setIsSubmitting(true)

    try {
      const updatePayload = new FormData()
      updatePayload.append("nama_admin", formData.nama_admin)
      updatePayload.append("username", formData.username)
      updatePayload.append("email", formData.email)
      updatePayload.append("role", formData.role)

      const manualPhotoPath = formData.foto_admin.trim()
      if (manualPhotoPath) {
        updatePayload.append("foto_admin", manualPhotoPath)
      }

      if (selectedPhotoFile) {
        updatePayload.append("foto_admin_file", selectedPhotoFile)
      }

      if (formData.password) {
        updatePayload.append("password", formData.password)
      }

      const updatedAdmin = normalizeAdminPayload(await adminApi.update(id, updatePayload))
      setAdmin(updatedAdmin)
      setSelectedPhotoFile(null)
      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }
      setLocalPhotoPreview("")
      setFormData((prev) => ({
        ...prev,
        foto_admin: updatedAdmin?.foto_admin || prev.foto_admin,
      }))
      setSuccess("Data admin berhasil diubah")
      
      setTimeout(() => {
        navigate("/admin/me")
      }, 1500)
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengubah data admin")
      console.error("Error updating admin:", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-slate-100 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl font-semibold text-gray-700">Memuat data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center rounded-xl min-h-screen p-4">
      {/* Container utama form */}
      <Card className="w-full max-w-xl shadow-lg">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            Update Admin
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex justify-center">
            <img
              src={previewSrc}
              alt="Preview Foto Admin"
              className="w-28 h-28 rounded-full border-4 border-blue-500 object-cover"
              onError={(event) => {
                event.currentTarget.onerror = null
                event.currentTarget.src = DEFAULT_ADMIN_PHOTO
              }}
            />
          </div>

          {/* Alert Messages */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}

          {/* Form update admin */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* ID Admin - Read only */}
            <div className="space-y-2">
              <Label htmlFor="id">ID Admin:</Label>
              <Input
                id="id"
                name="id"
                value={admin?.id_admin || ""}
                disabled
                className="bg-gray-100"
              />
            </div>

            {/* Input Nama Admin */}
            <div className="space-y-2">
              <Label htmlFor="nama">Nama Admin:</Label>
              <Input
                id="nama"
                name="nama_admin"
                value={formData.nama_admin}
                onChange={handleInputChange}
                placeholder="Perbarui nama admin"
                required
              />
            </div>

            {/* Input Username */}
            <div className="space-y-2">
              <Label htmlFor="username">Username:</Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                placeholder="Perbarui username"
                required
              />
            </div>

            {/* Input Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email:</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Perbarui email"
                required
              />
            </div>

            {/* Input Role */}
            <div className="space-y-2">
              <Label htmlFor="role">Role:</Label>
              <Input
                id="role"
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                placeholder="Masukkan role"
              />
            </div>

            {/* Input Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Password Baru (Opsional):</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Biarkan kosong jika tidak ingin mengubah"
              />
            </div>

            {/* Input Foto Admin (URL/path manual) */}
            <div className="space-y-2">
              <Label htmlFor="foto_admin">Foto Admin (URL/path):</Label>
              <Input
                id="foto_admin"
                name="foto_admin"
                type="text"
                value={formData.foto_admin}
                onChange={handleInputChange}
                placeholder="https://.../foto.jpg, /uploads/foto/nama.jpg, atau uploads/foto/nama.jpg"
              />
            </div>

            {/* Upload Foto Admin dari file */}
            <div className="space-y-2">
              <Label htmlFor="foto_admin_file">Upload Foto Admin (File):</Label>
              <Input
                id="foto_admin_file"
                name="foto_admin_file"
                type="file"
                accept="image/*"
                onChange={handleInputChange}
              />
            </div>

            {/* Input Confirm Password */}
            {formData.password && (
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Konfirmasi Password Baru:</Label>
                <Input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Konfirmasi password baru"
                  required
                />
              </div>
            )}

            {/* Tombol Update */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold"
            >
              {isSubmitting ? "Memproses..." : "Update"}
            </Button>

            {/* Tombol Batal */}
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/admin/me")}
              className="w-full"
            >
              Batal
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
