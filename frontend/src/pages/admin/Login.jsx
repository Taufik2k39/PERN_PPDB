import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { adminApi } from "@/services/api"

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: "",
    password: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage("")
    setIsSubmitting(true)

    try {
      await adminApi.login(form)
      navigate("/admin/me")
    } catch (error) {
      const backendMessage = error?.response?.data?.message
      setErrorMessage(backendMessage || "Login gagal. Coba lagi.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-linear-to-br from-indigo-400 via-blue-400 to-sky-400 flex items-center justify-center min-h-screen dark:dark:from-cyan-600 dark:via-sky-600 dark:to-blue-600">
      {/* Container utama form login */}
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            Login Admin
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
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

            {errorMessage && (
              <p className="text-sm font-medium text-red-600">{errorMessage}</p>
            )}

            {/* Tombol Login */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold"
            >
              {isSubmitting ? "Memproses..." : "Login"}
            </Button>
          </form>

          {/* Link tambahan */}
          <p className="text-sm text-center mt-4 text-slate-600">
            Belum punya akun?{" "}
            <Link to="/admin/register" className="text-blue-500 hover:underline">
              Daftar di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
