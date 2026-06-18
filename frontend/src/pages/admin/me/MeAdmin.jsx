import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { adminApi, clearAuthToken, resolveAssetUrl } from "@/services/api"

const normalizeAdminPayload = (payload) => payload?.data ?? payload?.admin ?? payload
const DEFAULT_ADMIN_PHOTO = "https://via.placeholder.com/150"

export default function MeAdmin() {
  const [admin, setAdmin] = useState(null)
  const [formData, setFormData] = useState({
    nama_admin: "",
    username: "",
    email: "",
    password: "",
    role: "",
    foto_admin: "",
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const navigate = useNavigate()
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [localPhotoPreview, setLocalPhotoPreview] = useState("")

  const displayPhotoUrl =
    localPhotoPreview ||
    resolveAssetUrl(formData.foto_admin || admin?.foto_admin) ||
    DEFAULT_ADMIN_PHOTO

  useEffect(() => {
    return () => {
      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }
    }
  }, [localPhotoPreview])

  useEffect(() => {
    let isMounted = true

    const fetchAdminData = async () => {
      try {
        setLoading(true)
        setError(null)
        setSuccess(null)

        const response = await adminApi.me()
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
  }, [])

  const handleInputChange = (e) => {
    const { name, value, files } = e.target

    if (name === "foto_admin_file") {
      const file = files?.[0] || null
      setSelectedPhotoFile(file)

      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }

      if (file) {
        setLocalPhotoPreview(URL.createObjectURL(file))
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

  const handleUpdate = async (e) => {
    e.preventDefault()
    try {
      setError(null)
      setSuccess(null)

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

      const updatedAdmin = normalizeAdminPayload(await adminApi.updateMe(updatePayload))
      setAdmin(updatedAdmin)
      setSelectedPhotoFile(null)
      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }
      setLocalPhotoPreview("")
      setFormData((prev) => ({
        ...prev,
        password: "",
        foto_admin: updatedAdmin?.foto_admin || prev.foto_admin,
      }))
      setIsEditing(false)
      setSuccess("Data admin berhasil diubah")
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengubah data admin")
      console.error("Error updating admin:", err)
    }
  }

  const handleDeleteAccount = async () => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus akun admin ini? Tindakan ini tidak dapat dibatalkan.")) {
      return
    }

    try {
      setError(null)
      await adminApi.removeMe()
      setSuccess("Akun admin berhasil dihapus")
      clearAuthToken()
      setTimeout(() => {
        navigate("/admin/login")
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus akun admin")
      console.error("Error deleting admin account:", err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl font-semibold text-gray-700">Memuat data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className=" min-h-screen flex items-center justify-center p-4">
      {/* Container utama */}
      <Card className="w-full max-w-5xl shadow-lg">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            Profile Admin
          </CardTitle>
        </CardHeader>
        <CardContent>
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

          {/* Layout dua kolom */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Kolom kiri: Foto Admin  */}
            <div className="flex flex-col items-center">
              <img
                src={displayPhotoUrl}
                alt="Foto Admin"
                className="w-32 h-32 rounded-full border-4 border-blue-500 shadow-md"
                onError={(event) => {
                  event.currentTarget.onerror = null
                  event.currentTarget.src = DEFAULT_ADMIN_PHOTO
                }}
              />
            </div>

            {/* Kolom kanan: Form data admin */}
            <div className="md:col-span-2 space-y-4">
              {/* ID Admin */}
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

              {/* Nama Admin */}
              <div className="space-y-2">
                <Label htmlFor="nama">Nama Admin:</Label>
                <Input
                  id="nama"
                  name="nama_admin"
                  value={formData.nama_admin}
                  onChange={handleInputChange}
                  placeholder="Masukkan nama admin"
                  disabled={!isEditing}
                  className={!isEditing ? "bg-gray-100" : ""}
                />
              </div>

              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username">Username:</Label>
                <Input
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Masukkan username"
                  disabled={!isEditing}
                  className={!isEditing ? "bg-gray-100" : ""}
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email:</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Masukkan email"
                  disabled={!isEditing}
                  className={!isEditing ? "bg-gray-100" : ""}
                />
              </div>

              {/* Role */}
              <div className="space-y-2">
                <Label htmlFor="role">Role:</Label>
                <Input
                  id="role"
                  name="role"
                  value={formData.role}
                  disabled
                  className="bg-gray-100"
                />
              </div>

              {/* URL Foto */}
              <div className="space-y-2">
                <Label htmlFor="foto_admin">Foto Admin (URL/path):</Label>
                <Input
                  id="foto_admin"
                  name="foto_admin"
                  value={formData.foto_admin}
                  onChange={handleInputChange}
                  placeholder="https://.../foto.jpg, /uploads/foto/nama.jpg, atau uploads/foto/nama.jpg"
                  disabled={!isEditing}
                  className={!isEditing ? "bg-gray-100" : ""}
                />
              </div>

              {/* Upload Foto Admin dari file (hanya saat editing) */}
              {isEditing && (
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
              )}

              {/* Password (only when editing) */}
              {isEditing && (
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
              )}

              {/* Tombol Aksi */}
              <div className="space-y-2">
                {!isEditing ? (
                  <Button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold"
                  >
                    Edit Data
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="submit"
                      onClick={handleUpdate}
                      className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold"
                    >
                      Simpan Perubahan
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsEditing(false)
                        setFormData({
                          nama_admin: admin.nama_admin,
                          username: admin.username,
                          email: admin.email,
                          password: "",
                          role: admin.role,
                          foto_admin: admin.foto_admin || "",
                        })
                      }}
                      className="w-full"
                    >
                      Batal
                    </Button>
                  </div>
                )}
              </div>

              {/* Tombol Hapus Akun */}
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteAccount}
                className="w-full font-semibold"
              >
                Hapus Akun
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
