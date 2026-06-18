import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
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

const DEFAULT_ADMIN_PHOTO = "https://via.placeholder.com/150"

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    nama_admin: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    foto_admin: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [localPhotoPreview, setLocalPhotoPreview] = useState("")

  const photoPreview =
    localPhotoPreview || resolveAssetUrl(form.foto_admin) || DEFAULT_ADMIN_PHOTO

  const handleChange = (event) => {
    const { name, value, files } = event.target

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

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")

    if (form.password !== form.confirmPassword) {
      setErrorMessage("Konfirmasi password tidak sesuai")
      return
    }

    setIsSubmitting(true)

    try {
      const payload = new FormData()
      payload.append("nama_admin", form.nama_admin)
      payload.append("username", form.username)
      payload.append("email", form.email)
      payload.append("password", form.password)

      const manualPhotoPath = form.foto_admin.trim()
      if (manualPhotoPath) {
        payload.append("foto_admin", manualPhotoPath)
      }

      if (selectedPhotoFile) {
        payload.append("foto_admin_file", selectedPhotoFile)
      }

      await adminApi.register(payload)

      setSuccessMessage("Registrasi admin berhasil. Silakan login.")
      setForm({
        nama_admin: "",
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
        foto_admin: "",
      })
      setSelectedPhotoFile(null)
      if (localPhotoPreview) {
        URL.revokeObjectURL(localPhotoPreview)
      }
      setLocalPhotoPreview("")

      setTimeout(() => {
        navigate("/admin/login")
      }, 1200)
    } catch (error) {
      const backendMessage = error?.response?.data?.message
      setErrorMessage(backendMessage || "Registrasi gagal. Coba lagi.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 flex items-center justify-center min-h-screen dark:dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600">
      {/* Container utama form */}
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            Register Admin
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex justify-center">
            <img
              src={photoPreview}
              alt="Preview Foto Admin"
              className="w-24 h-24 rounded-full border-4 border-blue-500 object-cover"
              onError={(event) => {
                event.currentTarget.onerror = null
                event.currentTarget.src = DEFAULT_ADMIN_PHOTO
              }}
            />
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Input Nama Admin */}
            <div className="space-y-2">
              <Label htmlFor="nama">Nama Admin:</Label>
              <Input
                id="nama"
                name="nama_admin"
                placeholder="Masukkan nama admin"
                value={form.nama_admin}
                onChange={handleChange}
                required
              />
            </div>

            {/* Input Username */}
            <div className="space-y-2">
              <Label htmlFor="username">Username:</Label>
              <Input
                id="username"
                name="username"
                placeholder="Masukkan username"
                value={form.username}
                onChange={handleChange}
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
                placeholder="Masukkan email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            {/* Input Password */}
            <div className="space-y-2">
              <Label htmlFor="password">Password:</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Masukkan password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            {/* Input Confirm Password */}
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password:</Label>
              <Input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                placeholder="Konfirmasi password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            {/* Input Foto Admin (URL/path manual) */}
            <div className="space-y-2">
              <Label htmlFor="foto_admin">Foto Admin (URL/path):</Label>
              <Input
                id="foto_admin"
                name="foto_admin"
                type="text"
                value={form.foto_admin}
                placeholder="https://.../foto.jpg, /uploads/foto/nama.jpg, atau uploads/foto/nama.jpg"
                onChange={handleChange}
              />
            </div>

            {/* Input Foto Admin file upload */}
            <div className="space-y-2">
              <Label htmlFor="foto_admin_file">Upload Foto Admin (File):</Label>
              <Input
                id="foto_admin_file"
                name="foto_admin_file"
                type="file"
                accept="image/*"
                onChange={handleChange}
              />
            </div>

            {errorMessage && (
              <p className="text-sm font-medium text-red-600">{errorMessage}</p>
            )}

            {successMessage && (
              <p className="text-sm font-medium text-green-600">{successMessage}</p>
            )}

            {/* Tombol Daftar */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold"
            >
              {isSubmitting ? "Mendaftarkan..." : "Daftar"}
            </Button>
          </form>

          <p className="text-sm text-center mt-4 text-slate-600">
            Sudah punya akun?{" "}
            <Link to="/admin/login" className="text-blue-500 hover:underline">
              Login di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
